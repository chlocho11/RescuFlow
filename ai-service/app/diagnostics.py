"""Bounded operational diagnostics. Never log report/provider text or identifiers."""
import logging
from pydantic import ValidationError

logger = logging.getLogger('rescuflow.ai')
STAGES = {'message_validation','saved_validation','input_validation','analysis','result_verification','store_seal','store_finish'}
REASONS = {
    'explanation absent from the original message': 'unsupported_causation',
    'cleaned summary must be English': 'english_cleanup',
    'cleaned output retains untranslated Chinese rescue prose': 'english_cleanup',
    'cleaned message retains untranslated SOS prose': 'english_cleanup',
    'untranslated depth value': 'depth_translation',
    'unsupported excerpt': 'source_excerpt',
    'unknown evidence': 'evidence_reference',
    'cleaned message contains a number absent from the description': 'numeric_grounding',
    'message count needs a supporting excerpt': 'people_grounding',
    'missing message count': 'missing_people_fact',
    'invalid_output': 'result_contract',
    'result_envelope': 'result_envelope',
    'normalized_result_mismatch': 'normalized_result_mismatch',
    'result_provenance': 'result_provenance',
    'result_metadata': 'result_metadata',
    'token_usage': 'token_usage',
}

def log_failure(stage, error):
    safe_stage = stage if stage in STAGES else 'unknown_stage'
    reason = 'schema_validation' if isinstance(error, ValidationError) else REASONS.get(str(error), 'validation_or_worker_error')
    logger.warning('sos_ai_failure stage=%s reason=%s', safe_stage, reason)
