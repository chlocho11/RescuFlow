import asyncio
import json

import httpx
import pytest

from evaluation.heldout_runner import evaluate_case, summarize, apply_review, export_results, run_batch


CASE = {'id': 'DEV-SYNTHETIC', 'language': 'en',
        'report': {'description': 'TEST ONLY - We are 2 people. Water is knee-deep.'},
        'expected': {'total_people': 2, 'children_in_total': None, 'water_depth': 'knee-deep',
                     'source': 'firsthand', 'injury': 'unknown',
                     'required_details': ['SECRET EXPECTED ANSWER'], 'forbidden_claims': ['SECRET LABEL']}}


def upstream(calls, invalid=False):
    def reply(request):
        data = json.loads(request.content)
        calls.append(data)
        assert json.loads(data['input']) == {'message': CASE['report']['description']}
        assert 'SECRET' not in request.content.decode()
        assert data['store'] is False
        text = {'summary': 'Two people need help. Water is knee-deep.',
                'reported_facts': [{'field': 'people', 'value': '2', 'excerpts': ['2 people']},
                                   {'field': 'water_level', 'value': 'knee-deep', 'excerpts': ['knee-deep']}]}
        if invalid:
            text['summary'] = 'There are 99 people because a dam collapsed.'
        return httpx.Response(200, json={
            'id': 'resp_fixture', 'object': 'response', 'created_at': 1, 'status': 'completed',
            'model': data['model'], 'output': [{'id': 'msg_fixture', 'type': 'message',
                'role': 'assistant', 'status': 'completed', 'content': [{'type': 'output_text',
                    'annotations': [], 'text': json.dumps(text)}]}],
            'usage': {'input_tokens': 1000, 'output_tokens': 100, 'total_tokens': 1100,
                      'input_tokens_details': {'cached_tokens': 200},
                      'output_tokens_details': {'reasoning_tokens': 0}}})
    return httpx.MockTransport(reply)


def test_preflight_never_attempts_provider_and_keeps_grades_pending():
    row = asyncio.run(evaluate_case(CASE))
    assert row['provider']['attempts'] == 0
    assert row['status'] == 'offline_preflight_passed'
    assert summarize([row])['provider_calls'] == 0
    assert summarize([row])['field_accuracy'] is None


@pytest.mark.parametrize('invalid', [False, True])
def test_exact_application_pipeline_preserves_usage_and_raw_rejected_output(invalid):
    calls = []
    row = asyncio.run(evaluate_case(CASE, 'fixture', upstream(calls, invalid)))
    assert len(calls) == row['provider']['attempts'] == 1
    assert row['status'] == ('invalid_output' if invalid else 'validated_pending_review')
    assert row['provider']['cost_usd'] == '0.001065'
    assert row['provider']['returned_text']
    assert bool(row['assessment']) is not invalid


def test_failed_validation_counts_as_pipeline_failure_not_a_correct_unknown():
    row = asyncio.run(evaluate_case(CASE, 'fixture', upstream([], True)))
    row['review'] = {key: 1 for key in ['total_people', 'children_in_total', 'water_depth', 'injury', 'source', 'emergency_details']}
    row['review'].update(unsupported_claims=1, notes='fabricated cause', unsupported_claims_evidence='dam collapsed')
    summary = summarize([row])
    assert summary['field_accuracy']['total_people']['correct'] == 0
    assert summary['unsupported_claim_rate']['rate'] == 1


def test_no_second_live_run_or_silent_resume(tmp_path):
    output = tmp_path / 'run'
    asyncio.run(run_batch([CASE], output, live=False))
    with pytest.raises(FileExistsError):
        asyncio.run(run_batch([CASE], output, live=True, key='fixture', approved_max_usd='0.03'))


def test_incremental_export_keeps_every_case_in_the_final_review_template(tmp_path):
    second = {**CASE, 'id': 'DEV-SECOND'}
    output = tmp_path / 'run'
    asyncio.run(run_batch([CASE, second], output, live=False))
    import csv
    with (output / 'review.csv').open(encoding='utf-8-sig', newline='') as f:
        assert len(list(csv.DictReader(f))) == 2


def test_live_budget_is_checked_before_creating_any_run(tmp_path):
    with pytest.raises(ValueError, match='budget'):
        asyncio.run(run_batch([CASE], tmp_path / 'too-small', live=True, key='fixture', approved_max_usd='0.01'))
    assert not (tmp_path / 'too-small').exists()


def test_export_and_review_are_complete_and_bound_to_the_run(tmp_path):
    row = asyncio.run(evaluate_case(CASE, 'fixture', upstream([])))
    output = tmp_path / 'run'
    output.mkdir()
    manifest = {'run_id': 'fixture-run', 'dataset_sha256': 'fixture-dataset'}
    export_results(output, manifest, [row])
    import csv
    with (output / 'review.csv').open(encoding='utf-8-sig', newline='') as f:
        reviews = list(csv.DictReader(f))
    assert reviews[0]['run_id'] == 'fixture-run'
    assert reviews[0]['emergency_details_correct'] == ''
    with pytest.raises(ValueError, match='incomplete'):
        apply_review(manifest, [row], reviews)
    for field in ['total_people', 'children_in_total', 'water_depth', 'injury', 'source', 'emergency_details']:
        reviews[0][field + '_correct'] = '1'
    reviews[0].update(unsupported_claims='0', notes='Reviewed all returned claims against source and labels.',
                      reviewer='controlled-test-fixture', review_kind='assistant_provisional')
    graded = apply_review(manifest, [row], reviews)
    assert summarize(graded)['field_accuracy']['total_people']['rate'] == 1
    reviews[0]['run_id'] = 'wrong-run'
    with pytest.raises(ValueError, match='identity'):
        apply_review(manifest, [row], reviews)


def test_lost_reply_is_one_attempt_with_unknown_cost_not_zero():
    calls = []
    def fail(request):
        calls.append(1)
        raise httpx.ReadError('controlled loss', request=request)
    row = asyncio.run(evaluate_case(CASE, 'fixture', httpx.MockTransport(fail)))
    assert len(calls) == 1 and row['provider']['cost_usd'] is None
    summary = summarize([row])
    assert summary['unknown_cost_requests'] == 1
    assert summary['accounted_max_usd'] == '0.03'
