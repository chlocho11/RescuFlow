"""Isolated SOS evaluation. Default is offline. No database/notification access.

Live requests use the unchanged application pipeline and one-attempt transport.
Semantic grades require a separately recorded review, never an extra model call.
"""
import argparse
import asyncio
import copy
import csv
from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import json
import os
from pathlib import Path
import sys
import time
import uuid

import httpx
from openai import AsyncOpenAI

SERVICE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SERVICE))
from app.assessment import AssessmentError, redact
from app.message_extraction import assess_message, INSTRUCTIONS
from app.openai_provider import OpenAIProvider
from evaluation.multilingual import load_datasets
from evaluation.run_first01 import MODEL, MAX_COST, SingleRequest

FIELDS = ('total_people', 'children_in_total', 'water_depth', 'injury', 'source', 'emergency_details')
REVIEW_TEXT = ('incorrect_extractions', 'missing_information', 'unsupported_claims_evidence', 'notes',
               'reviewer', 'review_kind', *(f'observed_{f}' for f in FIELDS))
PRICING = {'input_per_million_usd': '0.75', 'cached_input_per_million_usd': '0.075',
           'output_per_million_usd': '4.50', 'source': 'https://developers.openai.com/api/docs/models/gpt-5.4-mini'}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprints():
    paths = [SERVICE / 'app' / name for name in
             ('message_extraction.py', 'assessment.py', 'contracts.py', 'openai_provider.py', 'diagnostics.py')]
    paths += [Path(__file__), SERVICE / 'evaluation/run_first01.py', SERVICE / 'evaluation/multilingual.py']
    return {str(p.relative_to(SERVICE)).replace('\\', '/'): digest(p.read_bytes()) for p in paths}


async def evaluate_case(case, key=None, upstream=None):
    # Expected answers are not passed to any application/model function.
    message = case['report']['description']
    guard = SingleRequest(redact(message), upstream, case['id'])
    started = time.monotonic()
    row = {'id': case['id'], 'language': case['language'], 'message': message,
           'expected': copy.deepcopy(case['expected']), 'assessment': None, 'review': None}
    async with httpx.AsyncClient(transport=guard, follow_redirects=False, trust_env=False) as client:
        provider = OpenAIProvider(key or 'offline-placeholder', MODEL)
        await provider.client.close()
        provider.client = AsyncOpenAI(api_key=key or 'offline-placeholder',
                                      base_url='https://api.openai.com/v1', http_client=client,
                                      timeout=30, max_retries=0)
        try:
            result = await assess_message(message, provider)
            row.update(status='validated_pending_review', assessment=result['assessment'],
                       provenance=result['provenance'])
        except AssessmentError as e:
            transport_status = guard.report.get('status')
            row['status'] = transport_status if transport_status in {
                'offline_preflight_passed', 'preflight_blocked'} or (
                    transport_status == 'outcome_unknown' and 'http_status' not in guard.report) else e.code
        except Exception:
            row['status'] = 'outcome_unknown' if guard.report['attempts'] else 'preflight_blocked'
        finally:
            row['duration_ms'] = round((time.monotonic() - started) * 1000, 3)
            row['provider'] = copy.deepcopy(guard.report)
    return row


def summarize(rows):
    attempted = [r for r in rows if r['provider']['attempts']]
    successful = [r for r in attempted if r['assessment'] is not None]
    reviewed = [r for r in attempted if r.get('review') is not None]
    known_cost = sum((Decimal(r['provider']['cost_usd']) for r in attempted
                      if r['provider'].get('cost_usd') is not None), Decimal('0'))
    unknown = sum(r['provider'].get('cost_usd') is None for r in attempted)
    complete = len(reviewed) == len(attempted) and bool(attempted)
    field_scores = None
    languages = {}
    if complete:
        field_scores = {field: {'correct': sum(bool(r['assessment']) and r['review'][field] == 1 for r in attempted),
                                'total': len(attempted)} for field in FIELDS}
        for score in field_scores.values():
            score['rate'] = score['correct'] / score['total']
        for language in sorted({r['language'] for r in attempted}):
            subset = [r for r in attempted if r['language'] == language]
            correct = sum(bool(r['assessment']) and all(r['review'][f] == 1 for f in FIELDS)
                          and r['review']['unsupported_claims'] == 0 for r in subset)
            cells = sum(bool(r['assessment']) and r['review'][f] == 1 for r in subset for f in FIELDS)
            languages[language] = {'cases': len(subset), 'strict_correct_cases': correct,
                                  'strict_case_accuracy': correct / len(subset),
                                  'field_accuracy': cells / (len(subset) * len(FIELDS))}
    returned = [r for r in attempted if r['provider'].get('returned_text')]
    reviewed_returned = [r for r in returned if r.get('review') is not None]
    unsupported = None
    if returned and len(returned) == len(reviewed_returned):
        count = sum(r['review']['unsupported_claims'] == 1 for r in returned)
        unsupported = {'responses_with_unsupported_claims': count, 'reviewed_responses': len(returned),
                       'rate': count / len(returned)}
    token_rows = [r['provider'] for r in attempted if r['provider'].get('input_tokens') is not None]
    return {'cases_prepared': len(rows), 'provider_calls': len(attempted),
            'validated_cases': len(successful),
            'validation_failures': sum(r['status'] == 'invalid_output' for r in attempted),
            'other_failures': sum(r['assessment'] is None and r['status'] != 'invalid_output' for r in attempted),
            'reviewed_cases': len(reviewed),
            'grading_status': ('complete' if all(r['review'].get('review_kind') == 'researcher' for r in reviewed)
                               else 'provisional') if complete else 'pending',
            'field_accuracy': field_scores, 'accuracy_by_language': languages,
            'unsupported_claim_rate': unsupported,
            'average_processing_ms_all_attempts': sum(r['duration_ms'] for r in attempted) / len(attempted) if attempted else None,
            'average_processing_ms_validated': sum(r['duration_ms'] for r in successful) / len(successful) if successful else None,
            'input_tokens': sum(r['input_tokens'] for r in token_rows),
            'cached_tokens': sum(r.get('cached_tokens', 0) for r in token_rows),
            'output_tokens': sum(r['output_tokens'] for r in token_rows),
            'requests_with_usage': len(token_rows), 'unknown_cost_requests': unknown,
            'known_cost_usd': str(known_cost), 'accounted_max_usd': str(known_cost + unknown * MAX_COST)}


def write_json(path, value):
    # Replace checkpoint only after the new complete document has been written.
    temporary = path.with_suffix(path.suffix + '.tmp')
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(path)


def write_csv(path, fields, rows):
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def export_results(output, manifest, rows, *, write_review=True):
    summary = summarize(rows)
    write_json(output / 'results.json', {'manifest': manifest, 'summary': summary, 'cases': rows})
    write_json(output / 'summary.json', summary)
    csv_rows = []
    reviews = []
    for row in rows:
        provider, review = row['provider'], row.get('review') or {}
        csv_rows.append({'id': row['id'], 'language': row['language'], 'status': row['status'],
            'message': row['message'], 'expected_json': json.dumps(row['expected'], ensure_ascii=False),
            'assessment_json': json.dumps(row['assessment'], ensure_ascii=False),
            'raw_returned_text': provider.get('returned_text', ''), 'duration_ms': row['duration_ms'],
            'attempts': provider['attempts'], 'input_tokens': provider.get('input_tokens', ''),
            'output_tokens': provider.get('output_tokens', ''), 'cached_tokens': provider.get('cached_tokens', ''),
            'cost_usd': provider.get('cost_usd'), 'request_sha256': provider.get('request_sha256', ''),
            **{f + '_correct': review.get(f, '') for f in FIELDS},
            **{f: review.get(f, '') for f in ('unsupported_claims', *REVIEW_TEXT)}})
        reviews.append({'run_id': manifest['run_id'], 'dataset_sha256': manifest['dataset_sha256'],
                        'id': row['id'], **{f + '_correct': review.get(f, '') for f in FIELDS},
                        **{f: review.get(f, '') for f in ('unsupported_claims', *REVIEW_TEXT)}})
    if csv_rows:
        write_csv(output / 'individual_results.csv', list(csv_rows[0]), csv_rows)
        # Never overwrite a review already being edited.
        if write_review and not (output / 'review.csv').exists():
            write_csv(output / 'review.csv', list(reviews[0]), reviews)
    flat = {key: value for key, value in summary.items() if not isinstance(value, dict)}
    write_csv(output / 'overall_summary.csv', ['metric', 'value'],
              [{'metric': key, 'value': value} for key, value in flat.items()])
    write_csv(output / 'field_accuracy.csv', ['field', 'correct', 'total', 'rate'],
              [{'field': field, **score} for field, score in (summary['field_accuracy'] or {}).items()])
    write_csv(output / 'language_accuracy.csv', ['language', 'cases', 'strict_correct_cases', 'strict_case_accuracy', 'field_accuracy'],
              [{'language': language, **score} for language, score in summary['accuracy_by_language'].items()])
    text = terminal_summary(summary)
    (output / 'terminal_summary.txt').write_text(text + '\n', encoding='utf-8')
    (output / 'report_tables.md').write_text(report_tables(summary), encoding='utf-8')


def apply_review(manifest, rows, reviews):
    if len(reviews) != len(rows) or len({r['id'] for r in reviews}) != len(rows):
        raise ValueError('Review must cover every case exactly once')
    lookup = {r['id']: r for r in reviews}
    result = copy.deepcopy(rows)
    for row in result:
        r = lookup.get(row['id'])
        if not r or r['run_id'] != manifest['run_id'] or r['dataset_sha256'] != manifest['dataset_sha256']:
            raise ValueError('Review identity mismatch')
        names = [f + '_correct' for f in FIELDS] + ['unsupported_claims']
        if any(r.get(name) not in ('0', '1') for name in names) or not r.get('notes', '').strip():
            raise ValueError('Review incomplete: use 0/1 and retain reviewer notes for every case')
        if not r.get('reviewer', '').strip() or r.get('review_kind') not in ('researcher', 'assistant_provisional'):
            raise ValueError('Review incomplete: identify reviewer and researcher/assistant_provisional review_kind')
        if r['unsupported_claims'] == '1' and not r.get('unsupported_claims_evidence', '').strip():
            raise ValueError('Unsupported-claim decision requires quoted evidence')
        if any(r[f + '_correct'] == '0' for f in FIELDS) and not (r.get('incorrect_extractions', '').strip() or r.get('missing_information', '').strip()):
            raise ValueError('Failed fields require incorrect/missing information notes')
        row['review'] = {f: int(r[f + '_correct']) for f in FIELDS}
        row['review'].update({key: r.get(key, '') for key in REVIEW_TEXT})
        row['review']['unsupported_claims'] = int(r['unsupported_claims'])
    return result


def terminal_summary(summary):
    pct = lambda value: 'PENDING' if value is None else f'{value * 100:.2f}%'
    lines = ['RESCUFLOW MULTILINGUAL HELD-OUT EVALUATION', '=' * 54,
             f'Model: {MODEL}', f'Cases prepared: {summary["cases_prepared"]} | API attempts: {summary["provider_calls"]}',
             f'Validated: {summary["validated_cases"]} | Validation failures: {summary["validation_failures"]} | Other failures: {summary["other_failures"]}',
             f'Content grading: {summary["grading_status"].upper()} ({summary["reviewed_cases"]} reviewed)',
             f'Known cost: US${summary["known_cost_usd"]} | Unknown-cost attempts: {summary["unknown_cost_requests"]}',
             f'Accounted cost ceiling: US${summary["accounted_max_usd"]}',
             f'Input/output tokens: {summary["input_tokens"]}/{summary["output_tokens"]}',
             f'Average pipeline time (all attempts): {summary["average_processing_ms_all_attempts"]} ms', '',
             'FIELD                         CORRECT / TOTAL    ACCURACY']
    for field in FIELDS:
        score = (summary['field_accuracy'] or {}).get(field)
        count = f'{score["correct"]}/{score["total"]}' if score else 'PENDING'
        lines.append(f'{field:<30}{count:<19}{pct(score["rate"] if score else None)}')
    lines += ['', 'LANGUAGE       CASES    STRICT CASE ACCURACY    FIELD ACCURACY']
    for language, score in summary['accuracy_by_language'].items():
        lines.append(f'{language:<15}{score["cases"]:<9}{pct(score["strict_case_accuracy"]):<24}{pct(score["field_accuracy"])}')
    rate = summary['unsupported_claim_rate']
    lines.append('Responses with unsupported claims: ' + pct(rate['rate'] if rate else None))
    lines.append('No production records, notification sends, or automatic request retries.')
    return '\n'.join(lines)


def report_tables(summary):
    text = '| Field | Correct | Total | Accuracy |\n|---|---:|---:|---:|\n'
    for field in FIELDS:
        score = (summary['field_accuracy'] or {}).get(field)
        text += f'| {field} | {score["correct"] if score else "Pending"} | {score["total"] if score else "Pending"} | {format(score["rate"], ".2%") if score else "Pending"} |\n'
    text += '\n| Language | Cases | Strict case accuracy | Field accuracy |\n|---|---:|---:|---:|\n'
    for language, score in summary['accuracy_by_language'].items():
        text += f'| {language} | {score["cases"]} | {score["strict_case_accuracy"]:.2%} | {score["field_accuracy"]:.2%} |\n'
    return text


async def run_batch(cases, output, *, live=False, key=None, approved_max_usd=None, manifest=None):
    output = Path(output).resolve()
    if output.exists():
        raise FileExistsError('Use a new output directory. No silent resume or repeated live evaluation.')
    if live:
        approved = Decimal(approved_max_usd or '0')
        if not key or not approved.is_finite() or not 0 < approved <= Decimal('5') or len(cases) * MAX_COST > approved:
            raise ValueError('Explicit API key and approved capped evaluation budget required')
    output.mkdir(parents=True)
    manifest = {'run_id': str(uuid.uuid4()), 'created_at': datetime.now(timezone.utc).isoformat(),
                'model': MODEL, 'prompt_sha256': digest(INSTRUCTIONS.encode()), 'code_sha256': fingerprints(),
                'dataset_sha256': 'synthetic-test', 'pricing': PRICING,
                'mode': 'live' if live else 'offline', 'per_request_cap_usd': str(MAX_COST),
                'approved_max_usd': approved_max_usd, **(manifest or {})}
    write_json(output / 'manifest.json', manifest)
    rows = []
    for case in cases:
        if live:
            # Durable marker before dispatch; if the process dies the same run
            # cannot be resumed and billed again without a deliberate new run.
            write_json(output / 'dispatch_checkpoint.json', {'case': case['id'], 'stage': 'reserved_before_dispatch',
                       'reserved_max_usd': str((len(rows) + 1) * MAX_COST), 'run_id': manifest['run_id']})
        row = await evaluate_case(case, key, httpx.AsyncHTTPTransport(retries=0) if live else None)
        rows.append(row)
        export_results(output, manifest, rows, write_review=False)
        if live and row['provider']['attempts'] == 0:
            break
    export_results(output, manifest, rows)
    summary = summarize(rows)
    ceilings = [Decimal(r['provider']['estimated_max_usd']) for r in rows if 'estimated_max_usd' in r['provider']]
    if not live:
        preflight = {'provider_calls': 0, 'cases_checked': len(rows),
                     'all_passed': len(rows) == len(cases) and all(r['status'] == 'offline_preflight_passed' for r in rows),
                     'serialized_request_cost_ceiling_usd': str(sum(ceilings, Decimal('0'))),
                     'batch_hard_cap_usd': str(len(cases) * MAX_COST)}
        write_json(output / 'preflight.json', preflight)
        print(json.dumps(preflight, indent=2))
    print(terminal_summary(summary))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--approved-max-usd', choices=['0.60', '5.00'])
    parser.add_argument('--key-env-file', type=Path, help='Optional server-side .env file; only OPENAI_API_KEY is read')
    parser.add_argument('--preflight', type=Path, help='Required for live use: successful matching offline preflight directory')
    parser.add_argument('--review', type=Path, help='Offline grading of an existing completed run')
    args = parser.parse_args()
    try:
        if args.output.resolve().is_relative_to(SERVICE.parent.resolve()):
            raise ValueError('Evaluation outputs must stay outside the Git repository')
        if args.review:
            if args.live or args.approved_max_usd:
                raise ValueError('Review cannot make live calls')
            original = json.loads((args.output / 'results.json').read_text(encoding='utf-8'))
            if original['manifest']['mode'] != 'live':
                raise ValueError('Cannot grade preflight as live model results')
            dataset = SERVICE / 'evaluation/multilingual-heldout.json'
            if digest(dataset.read_bytes()) != original['manifest']['dataset_sha256']:
                raise ValueError('Dataset changed since inference')
            with args.review.open(encoding='utf-8-sig', newline='') as f:
                reviews = list(csv.DictReader(f))
            rows = apply_review(original['manifest'], original['cases'], reviews)
            review_hash = digest(args.review.read_bytes())
            write_json(args.output / f'review-{review_hash}.json', {'review_sha256': review_hash, 'rows': reviews})
            export_results(args.output, original['manifest'], rows)
            print(terminal_summary(summarize(rows)))
            return 0
        cases = [case.model_dump() for case in load_datasets()['heldout']]
        dataset = SERVICE / 'evaluation/multilingual-heldout.json'
        key = None
        if args.live:
            if not args.preflight:
                raise ValueError('Live execution requires the previously approved --preflight directory')
            prepared = json.loads((args.preflight / 'manifest.json').read_text(encoding='utf-8'))
            checks = json.loads((args.preflight / 'preflight.json').read_text(encoding='utf-8'))
            if (not checks.get('all_passed') or checks.get('cases_checked') != len(cases)
                    or prepared.get('mode') != 'offline' or prepared.get('model') != MODEL
                    or prepared.get('dataset_sha256') != digest(dataset.read_bytes())
                    or prepared.get('prompt_sha256') != digest(INSTRUCTIONS.encode())
                    or prepared.get('code_sha256') != fingerprints()):
                raise ValueError('Preflight mismatch: freeze the approved dataset, prompts, code and model')
            key = os.environ.get('OPENAI_API_KEY')
            if not key and args.key_env_file:
                for line in args.key_env_file.read_text(encoding='utf-8-sig').splitlines():
                    if line.strip().startswith('OPENAI_API_KEY='):
                        key = line.strip().split('=', 1)[1].strip().strip('\"\'')
            if not key:
                raise ValueError('Server-side OPENAI_API_KEY required; it is never printed')
        elif args.approved_max_usd or args.key_env_file:
            raise ValueError('Offline preflight needs no credential or spending flag')
        manifest = {'dataset_sha256': digest(dataset.read_bytes()), 'heldout_cases': len(cases),
                    'grading_protocol': 'Six binary content fields; invalid pipeline results count incorrect. '
                    'Unsupported-claim rate uses reviewed returned responses, including rejected raw outputs. '
                    'Unknown labels require preserving uncertainty, not invented facts. '
                    'Emergency/details means source-faithful required details, negation and uncertainty. '
                    'Semantic grading is separate from inference, uses no additional model requests.'}
        asyncio.run(run_batch(cases, args.output, live=args.live, key=key,
                              approved_max_usd=args.approved_max_usd, manifest=manifest))
        return 0
    except (ValueError, OSError) as e:
        parser.exit(1, f'{e}\n')


if __name__ == '__main__':
    main()
