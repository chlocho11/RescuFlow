begin;

-- Rename only. Existing values, keys, types and JSON member names are preserved.

do $rename$ begin if to_regclass('public.citizen_profiles') is not null then alter table public.citizen_profiles rename column uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_profiles') is not null then alter table public.citizen_profiles rename column profile to profile_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_applications') is not null then alter table public.volunteer_applications rename column uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_applications') is not null then alter table public.volunteer_applications rename column profile to profile_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_applications') is not null then alter table public.volunteer_applications rename column status to application_status; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_applications') is not null then alter table public.volunteer_applications rename column attempt_id to submission_attempt_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.registration_locks') is not null then alter table public.registration_locks rename column uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.registration_locks') is not null then alter table public.registration_locks rename column attempt_id to submission_attempt_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_reviewers') is not null then alter table public.volunteer_reviewers rename column uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_approval_audit') is not null then alter table public.volunteer_approval_audit rename column applicant_uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_approval_audit') is not null then alter table public.volunteer_approval_audit rename column reviewer_uid to reviewer_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.volunteer_approval_audit') is not null then alter table public.volunteer_approval_audit rename column volunteer_id to volunteer_operational_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_reviewers') is not null then alter table public.sos_reviewers rename column uid to firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_requests') is not null then alter table public.citizen_sos_requests rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_requests') is not null then alter table public.citizen_sos_requests rename column uid to citizen_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_requests') is not null then alter table public.citizen_sos_requests rename column original to original_report_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_requests') is not null then alter table public.citizen_sos_requests rename column status to sos_status; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_photos') is not null then alter table public.citizen_sos_photos rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_photos') is not null then alter table public.citizen_sos_photos rename column ordinal to photo_sequence; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_photos') is not null then alter table public.citizen_sos_photos rename column name to file_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_photos') is not null then alter table public.citizen_sos_photos rename column mime to mime_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_sos_photos') is not null then alter table public.citizen_sos_photos rename column base64 to image_base64; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_review_decisions') is not null then alter table public.sos_review_decisions rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_review_decisions') is not null then alter table public.sos_review_decisions rename column reviewer_uid to reviewer_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_review_decisions') is not null then alter table public.sos_review_decisions rename column status to decision_status; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_mission_assignments') is not null then alter table public.sos_mission_assignments rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_mission_assignments') is not null then alter table public.sos_mission_assignments rename column volunteer_uid to volunteer_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_messages') is not null then alter table public.sos_messages rename column id to message_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_messages') is not null then alter table public.sos_messages rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_messages') is not null then alter table public.sos_messages rename column sender_uid to sender_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_messages') is not null then alter table public.sos_messages rename column client_id to client_message_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_messages') is not null then alter table public.sos_messages rename column body to message_text; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_live_locations') is not null then alter table public.sos_live_locations rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_live_locations') is not null then alter table public.sos_live_locations rename column participant to participant_role; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_live_locations') is not null then alter table public.sos_live_locations rename column session_id to location_session_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_live_locations') is not null then alter table public.sos_live_locations rename column accuracy to accuracy_meters; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_budget') is not null then alter table public.rescue_route_budget rename column requests to request_count; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column audience to audience_role; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column origin_lat to origin_latitude; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column origin_lng to origin_longitude; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column destination_lat to destination_latitude; end if; end $rename$;

do $rename$ begin if to_regclass('public.rescue_route_cooldown') is not null then alter table public.rescue_route_cooldown rename column destination_lng to destination_longitude; end if; end $rename$;

do $rename$ begin if to_regclass('public.weather_forecasts') is not null then alter table public.weather_forecasts rename column forecast to forecast_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.weather_forecasts') is not null then alter table public.weather_forecasts rename column fetched_at to forecast_fetched_at; end if; end $rename$;

do $rename$ begin if to_regclass('public.weather_forecasts') is not null then alter table public.weather_forecasts rename column warnings to warning_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.weather_forecasts') is not null then alter table public.weather_forecasts rename column selangor_warnings to selangor_warning_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.weather_forecasts') is not null then alter table public.weather_forecasts rename column previous_selangor_warnings to previous_selangor_warning_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.location_forecast_cache') is not null then alter table public.location_forecast_cache rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.location_forecast_cache') is not null then alter table public.location_forecast_cache rename column forecast to forecast_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.location_forecast_cache') is not null then alter table public.location_forecast_cache rename column refresh_token to refresh_lease_token; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_towns') is not null then alter table public.monitoring_towns rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_station_catalogue') is not null then alter table public.monitoring_station_catalogue rename column kind to observation_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_station_observations') is not null then alter table public.monitoring_station_observations rename column value to observation_value; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_station_observations') is not null then alter table public.monitoring_station_observations rename column source_snapshot to source_snapshot_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_ingestions') is not null then alter table public.monitoring_snapshot_ingestions rename column result to ingestion_result_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_published_snapshots') is not null then alter table public.monitoring_published_snapshots rename column kind to source_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_published_snapshots') is not null then alter table public.monitoring_published_snapshots rename column payload to snapshot_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_published_snapshots') is not null then alter table public.monitoring_published_snapshots rename column revision to snapshot_revision; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column id to snapshot_draft_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column owner_uid to owner_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column kind to source_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column payload to snapshot_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column readings to observation_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column report to validation_report_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_snapshot_drafts') is not null then alter table public.monitoring_snapshot_drafts rename column complete to is_complete_snapshot; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_publish_audit') is not null then alter table public.monitoring_publish_audit rename column command_id to publication_command_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_publish_audit') is not null then alter table public.monitoring_publish_audit rename column draft_id to snapshot_draft_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_publish_audit') is not null then alter table public.monitoring_publish_audit rename column actor_uid to publisher_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_publish_audit') is not null then alter table public.monitoring_publish_audit rename column result to publication_result_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_capture_claims') is not null then alter table public.monitoring_capture_claims rename column uid to reviewer_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column station_id to shelter_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column shelter to shelter_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column active to is_active; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column band to occupancy_band; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column change to change_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_pps_observations') is not null then alter table public.monitoring_pps_observations rename column event_band to event_occupancy_band; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_group_push_state') is not null then alter table public.monitoring_group_push_state rename column recipient_uid to recipient_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_group_push_state') is not null then alter table public.monitoring_group_push_state rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.monitoring_group_push_state') is not null then alter table public.monitoring_group_push_state rename column kind to source_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_devices') is not null then alter table public.citizen_push_devices rename column id to push_device_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_devices') is not null then alter table public.citizen_push_devices rename column uid to subscriber_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_devices') is not null then alter table public.citizen_push_devices rename column endpoint to push_endpoint; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_devices') is not null then alter table public.citizen_push_devices rename column p256dh to push_public_key; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_devices') is not null then alter table public.citizen_push_devices rename column auth_key to push_auth_secret; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_queue') is not null then alter table public.citizen_push_queue rename column id to push_delivery_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_queue') is not null then alter table public.citizen_push_queue rename column device_id to push_device_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_queue') is not null then alter table public.citizen_push_queue rename column status to sos_status; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_queue') is not null then alter table public.citizen_push_queue rename column attempts to delivery_attempt_count; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_push_queue') is not null then alter table public.citizen_push_queue rename column next_attempt to next_attempt_at; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_preferences') is not null then alter table public.citizen_weather_push_preferences rename column device_id to push_device_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_preferences') is not null then alter table public.citizen_weather_push_preferences rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_preferences') is not null then alter table public.citizen_weather_push_preferences rename column district to district_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column id to weather_delivery_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column device_id to push_device_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column title to warning_title; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column valid_to to warning_valid_until; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column attempts to delivery_attempt_count; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column next_attempt to next_attempt_at; end if; end $rename$;

do $rename$ begin if to_regclass('public.citizen_weather_push_deliveries') is not null then alter table public.citizen_weather_push_deliveries rename column cancelled to is_cancelled; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column id to notification_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column recipient_uid to recipient_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column kind to notification_type; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column area to area_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column title to notification_title; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column body to notification_text; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_events') is not null then alter table public.app_notification_events rename column details to notification_details; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_deliveries') is not null then alter table public.app_notification_deliveries rename column id to notification_delivery_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_deliveries') is not null then alter table public.app_notification_deliveries rename column device_id to push_device_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_deliveries') is not null then alter table public.app_notification_deliveries rename column attempts to delivery_attempt_count; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_deliveries') is not null then alter table public.app_notification_deliveries rename column next_attempt to next_attempt_at; end if; end $rename$;

do $rename$ begin if to_regclass('public.app_notification_deliveries') is not null then alter table public.app_notification_deliveries rename column cancelled to is_cancelled; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_input_versions') is not null then alter table public.sos_ai_input_versions rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_input_versions') is not null then alter table public.sos_ai_input_versions rename column original_hash to original_report_hash; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column id to job_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column original_hash to original_report_hash; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column report to report_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column state to job_status; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column attempts to processing_attempt_count; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column lease_until to lease_expires_at; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_jobs') is not null then alter table public.sos_ai_jobs rename column origin to job_origin; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_assessments') is not null then alter table public.sos_ai_assessments rename column id to assessment_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_assessments') is not null then alter table public.sos_ai_assessments rename column reference to sos_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_assessments') is not null then alter table public.sos_ai_assessments rename column result to assessment_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_resource_reviews') is not null then alter table public.sos_ai_resource_reviews rename column reviewer_uid to reviewer_firebase_uid; end if; end $rename$;

do $rename$ begin if to_regclass('public.area_ai_briefings') is not null then alter table public.area_ai_briefings rename column id to briefing_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.area_ai_briefings') is not null then alter table public.area_ai_briefings rename column audience to audience_role; end if; end $rename$;

do $rename$ begin if to_regclass('public.area_ai_briefings') is not null then alter table public.area_ai_briefings rename column payload to briefing_data; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_submission_settings') is not null then alter table public.sos_ai_submission_settings rename column singleton to singleton_key; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_submission_settings') is not null then alter table public.sos_ai_submission_settings rename column enabled to is_enabled; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_budgets') is not null then alter table public.sos_ai_runtime_budgets rename column id to budget_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_budgets') is not null then alter table public.sos_ai_runtime_budgets rename column usd to budget_usd; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_budgets') is not null then alter table public.sos_ai_runtime_budgets rename column enabled to is_enabled; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_reservations') is not null then alter table public.sos_ai_runtime_reservations rename column id to reservation_id; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_reservations') is not null then alter table public.sos_ai_runtime_reservations rename column amount to accounted_amount_usd; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_runtime_reservations') is not null then alter table public.sos_ai_runtime_reservations rename column settled to is_settled; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_cloud_wake_settings') is not null then alter table public.sos_ai_cloud_wake_settings rename column singleton to singleton_key; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_cloud_wake_settings') is not null then alter table public.sos_ai_cloud_wake_settings rename column enabled to is_enabled; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_ai_cloud_wake_settings') is not null then alter table public.sos_ai_cloud_wake_settings rename column dispatch_token_secret_name to public_anon_jwt_secret_name; end if; end $rename$;

do $rename$ begin if to_regclass('public.sos_landmark_snapshots') is not null then alter table public.sos_landmark_snapshots rename column places to landmark_data; end if; end $rename$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.accept_sos_mission(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6f8acd83b6486f74133ccc90fe2ff501' then execute $definition$CREATE OR REPLACE FUNCTION public.accept_sos_mission(p_reference uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  claimed_at timestamptz;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  select sos_status into current_status from public.citizen_sos_requests where sos_id = p_reference for update;
  if current_status = 'assigned' and exists (
    select 1 from public.sos_mission_assignments where sos_id = p_reference and volunteer_firebase_uid = actor
  ) then
    return;
  end if;
  if current_status is distinct from 'approved' then
    raise exception 'This mission is no longer available.' using errcode = 'PT409';
  end if;
  claimed_at := clock_timestamp();
  insert into public.sos_mission_assignments(sos_id, volunteer_firebase_uid, assigned_at)
    values (p_reference, actor, claimed_at);
  update public.citizen_sos_requests set sos_status = 'assigned', assigned_at = claimed_at where sos_id = p_reference;
end;
$function$
$definition$; elsif source_hash='60c43a1d69845099a580735788f6f49c' then execute $definition$CREATE OR REPLACE FUNCTION public.accept_sos_mission(p_reference uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  claimed_at timestamptz;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  select sos_status into current_status from public.citizen_sos_requests where sos_id = p_reference for update;
  if current_status = 'assigned' and exists (
    select 1 from public.sos_mission_assignments where sos_id = p_reference and volunteer_firebase_uid = actor
  ) then
    return;
  end if;
  if current_status is distinct from 'approved' then
    raise exception 'This mission is no longer available.' using errcode = 'PT409';
  end if;
  claimed_at := clock_timestamp();
  insert into public.sos_mission_assignments(sos_id, volunteer_firebase_uid, assigned_at)
    values (p_reference, actor, claimed_at);
  update public.citizen_sos_requests set sos_status = 'assigned', assigned_at = claimed_at where sos_id = p_reference;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.acknowledge_volunteer_approval(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='da80182262cd66e839aa46b649590d71' then execute $definition$CREATE OR REPLACE FUNCTION public.acknowledge_volunteer_approval(p_expected_uid text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
begin
  if actor is distinct from p_expected_uid or not public.firebase_owner(actor) then
    raise exception 'Verified Volunteer sign-in required' using errcode = '42501';
  end if;

  update public.volunteer_applications
  set approval_acknowledged_at = coalesce(approval_acknowledged_at, now())
  where firebase_uid = actor and application_status = 'approved';

  if not found then
    raise exception 'Volunteer approval required' using errcode = '42501';
  end if;
end;
$function$
$definition$; elsif source_hash='b9a915706fe99df8515e89a005433cd6' then execute $definition$CREATE OR REPLACE FUNCTION public.acknowledge_volunteer_approval(p_expected_uid text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
begin
  if actor is distinct from p_expected_uid or not public.firebase_owner(actor) then
    raise exception 'Verified Volunteer sign-in required' using errcode = '42501';
  end if;

  update public.volunteer_applications
  set approval_acknowledged_at = coalesce(approval_acknowledged_at, now())
  where firebase_uid = actor and application_status = 'approved';

  if not found then
    raise exception 'Volunteer approval required' using errcode = '42501';
  end if;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.admin_sos_live_locations()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='61a9a47c8f80ea7cbd129bea2dafe3da' then execute $definition$CREATE OR REPLACE FUNCTION public.admin_sos_live_locations()
 RETURNS TABLE(reference uuid, participant text, latitude double precision, longitude double precision, accuracy double precision, observed_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  return query
    select l.sos_id, l.participant_role, l.latitude, l.longitude, l.accuracy_meters, l.observed_at
    from public.sos_live_locations l
    join public.citizen_sos_requests r on r.sos_id = l.sos_id
    where l.observed_at > now() - interval '90 seconds'
      and r.sos_status in ('under_review', 'approved', 'assigned', 'en_route', 'assistance_in_progress')
      and (l.participant_role = 'citizen' or (
        r.sos_status in ('assigned', 'en_route', 'assistance_in_progress') and exists (
          select 1 from public.sos_mission_assignments a
          join public.volunteer_applications v on v.firebase_uid = a.volunteer_firebase_uid and v.application_status = 'approved'
          where a.sos_id = r.sos_id)
      ))
    order by l.observed_at desc limit 200;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_device_role_matches(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='49b515f1d53b4d9b5653d78600e807b6' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_device_role_matches(p_notification_id uuid, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select case when e.notification_type in ('flood_risk','rain_forecast') then p_role in ('citizen','volunteer','admin') else public.app_notification_device_role_matches_before_local_risk(p_notification_id,p_role) end from public.app_notification_events e where e.notification_id=p_notification_id $function$
$definition$; elsif source_hash='d0695277e16b76a24b2d1bf0505046d3' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_device_role_matches(p_notification_id uuid, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select case when e.notification_type in ('flood_risk','rain_forecast') then p_role in ('citizen','volunteer','admin') else public.app_notification_device_role_matches_before_local_risk(p_notification_id,p_role) end from public.app_notification_events e where e.notification_id=p_notification_id $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_device_role_matches_before_local_risk(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6a7d128c61f759a6eb99dfa8456dd06f' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_device_role_matches_before_local_risk(p_notification_id uuid, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then p_role in ('citizen','volunteer','admin')
    when n.notification_type='admin_review' or n.notification_details->>'audience'='admin' then p_role='admin'
    when n.notification_type='mission' then p_role='volunteer'
    when n.notification_type='chat' then p_role=case when r.citizen_firebase_uid=n.recipient_firebase_uid then 'citizen' else 'volunteer' end
    else false end
  from public.app_notification_events n left join public.citizen_sos_requests r on r.sos_id=n.sos_id
  where n.notification_id=p_notification_id
$function$
$definition$; elsif source_hash='7019c86c26bb6103c2a4def8e76e9fa4' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_device_role_matches_before_local_risk(p_notification_id uuid, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then p_role in ('citizen','volunteer','admin')
    when n.notification_type='admin_review' or n.notification_details->>'audience'='admin' then p_role='admin'
    when n.notification_type='mission' then p_role='volunteer'
    when n.notification_type='chat' then p_role=case when r.citizen_firebase_uid=n.recipient_firebase_uid then 'citizen' else 'volunteer' end
    else false end
  from public.app_notification_events n left join public.citizen_sos_requests r on r.sos_id=n.sos_id
  where n.notification_id=p_notification_id
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_push_is_current(bigint)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4c4b123ab7c288009160fb6f029559a5' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_is_current(p_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;q public.app_notification_deliveries%rowtype;begin
 select * into q from public.app_notification_deliveries where notification_delivery_id=p_id;
 select * into e from public.app_notification_events where notification_id=q.notification_id;
 if e.notification_type not in ('flood_risk','rain_forecast') then return public.app_notification_push_is_current_before_local_risk(p_id);end if;
 select * into d from public.citizen_push_devices where push_device_id=q.push_device_id;
 return q.delivered_at is null and not q.is_cancelled and e.notification_details->>'pushEligible'='true' and public.app_notification_recipient_allowed(e.notification_id,d.subscriber_firebase_uid)
 and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=e.area_name);
end $function$
$definition$; elsif source_hash='bbd10fe34d8149e9cb552584d92d026a' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_is_current(p_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;q public.app_notification_deliveries%rowtype;begin
 select * into q from public.app_notification_deliveries where notification_delivery_id=p_id;
 select * into e from public.app_notification_events where notification_id=q.notification_id;
 if e.notification_type not in ('flood_risk','rain_forecast') then return public.app_notification_push_is_current_before_local_risk(p_id);end if;
 select * into d from public.citizen_push_devices where push_device_id=q.push_device_id;
 return q.delivered_at is null and not q.is_cancelled and e.notification_details->>'pushEligible'='true' and public.app_notification_recipient_allowed(e.notification_id,d.subscriber_firebase_uid)
 and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=e.area_name);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_push_is_current_before_local_risk(bigint)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='bc660441eda67819d68aa4967e91c7c6' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_is_current_before_local_risk(p_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.app_notification_events%rowtype; d public.citizen_push_devices%rowtype; actual_status text;
begin
  select e.* into n from public.app_notification_deliveries q join public.app_notification_events e on e.notification_id=q.notification_id
    where q.notification_delivery_id=p_id and q.delivered_at is null and not q.is_cancelled;
  select p.* into d from public.app_notification_deliveries q join public.citizen_push_devices p on p.push_device_id=q.push_device_id where q.notification_delivery_id=p_id;
  if coalesce(n.notification_details->>'pushEligible','true')='false' then return false; end if;
  if n.notification_id is null or d.push_device_id is null or n.expires_at<=now() or n.recipient_firebase_uid<>d.subscriber_firebase_uid
    or not public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) or not public.app_notification_recipient_allowed(n.notification_id,d.subscriber_firebase_uid)
    or not coalesce(public.app_notification_device_role_matches(n.notification_id,d.app_role),false) then return false; end if;
  if n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then
    return exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=n.area_name);
  end if;
  if n.notification_type in ('mission','admin_review') and n.notification_details ? 'status' then
    select sos_status into actual_status from public.citizen_sos_requests where sos_id=n.sos_id;
    if actual_status is distinct from n.notification_details->>'status' then return false; end if;
  end if;
  return true;
end $function$
$definition$; elsif source_hash='768a1e65a9fdbf64134f1c3b8bd0f833' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_is_current_before_local_risk(p_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.app_notification_events%rowtype; d public.citizen_push_devices%rowtype; actual_status text;
begin
  select e.* into n from public.app_notification_deliveries q join public.app_notification_events e on e.notification_id=q.notification_id
    where q.notification_delivery_id=p_id and q.delivered_at is null and not q.is_cancelled;
  select p.* into d from public.app_notification_deliveries q join public.citizen_push_devices p on p.push_device_id=q.push_device_id where q.notification_delivery_id=p_id;
  if coalesce(n.notification_details->>'pushEligible','true')='false' then return false; end if;
  if n.notification_id is null or d.push_device_id is null or n.expires_at<=now() or n.recipient_firebase_uid<>d.subscriber_firebase_uid
    or not public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) or not public.app_notification_recipient_allowed(n.notification_id,d.subscriber_firebase_uid)
    or not coalesce(public.app_notification_device_role_matches(n.notification_id,d.app_role),false) then return false; end if;
  if n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then
    return exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=n.area_name);
  end if;
  if n.notification_type in ('mission','admin_review') and n.notification_details ? 'status' then
    select sos_status into actual_status from public.citizen_sos_requests where sos_id=n.sos_id;
    if actual_status is distinct from n.notification_details->>'status' then return false; end if;
  end if;
  return true;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_push_payload_is_current(bigint,jsonb,timestamp with time zone)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='576fa0ad2aa493209c9846b97f41bd3a' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_payload_is_current(p_id bigint, p_details jsonb, p_expires_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(public.app_notification_push_is_current(p_id) and e.notification_type in ('flood_risk','rain_forecast') and e.notification_details=p_details and e.expires_at=p_expires_at,false)
 from public.app_notification_deliveries q join public.app_notification_events e on e.notification_id=q.notification_id where q.notification_delivery_id=p_id
 $function$
$definition$; elsif source_hash='64c82ca7509adf04b916013190663181' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_push_payload_is_current(p_id bigint, p_details jsonb, p_expires_at timestamp with time zone)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(public.app_notification_push_is_current(p_id) and e.notification_type in ('flood_risk','rain_forecast') and e.notification_details=p_details and e.expires_at=p_expires_at,false)
 from public.app_notification_deliveries q join public.app_notification_events e on e.notification_id=q.notification_id where q.notification_delivery_id=p_id
 $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_recipient_allowed(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='cad4161883140767788f9a2ce2fc7657' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_recipient_allowed(p_notification_id uuid, p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;begin
 select * into e from public.app_notification_events where notification_id=p_notification_id and recipient_firebase_uid=p_uid;
 if e.notification_type in ('flood_risk','rain_forecast') then return public.local_weather_event_current(e.notification_id) and exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.push_device_id=p.push_device_id where d.subscriber_firebase_uid=p_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role));end if;
 return public.app_notification_recipient_allowed_before_local_risk(p_notification_id,p_uid);end $function$
$definition$; elsif source_hash='e2227577f652a801a27bbde8d1c141e8' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_recipient_allowed(p_notification_id uuid, p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;begin
 select * into e from public.app_notification_events where notification_id=p_notification_id and recipient_firebase_uid=p_uid;
 if e.notification_type in ('flood_risk','rain_forecast') then return public.local_weather_event_current(e.notification_id) and exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.push_device_id=p.push_device_id where d.subscriber_firebase_uid=p_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role));end if;
 return public.app_notification_recipient_allowed_before_local_risk(p_notification_id,p_uid);end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_notification_recipient_allowed_before_local_risk(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='8bacbb2333f353526e252d37b9bb74d1' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_recipient_allowed_before_local_risk(p_notification_id uuid, p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.app_notification_events%rowtype; r public.citizen_sos_requests%rowtype; assignee text;
begin
  select * into n from public.app_notification_events where notification_id=p_notification_id and recipient_firebase_uid=p_uid;
  if n.notification_id is null then return false; end if;
  if n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then
    return public.monitoring_app_notification_is_current(n.notification_id);
  end if;
  select * into r from public.citizen_sos_requests where sos_id=n.sos_id;
  if r.sos_id is null then return false; end if;
  if n.notification_type='admin_review' or (n.notification_type='mission' and n.notification_details->>'audience'='admin') then
    return exists(select 1 from public.sos_reviewers where firebase_uid=p_uid);
  end if;
  select volunteer_firebase_uid into assignee from public.sos_mission_assignments where sos_id=n.sos_id;
  if n.notification_type='chat' then
    return r.sos_status in ('assigned','en_route','assistance_in_progress','completed') and
      (r.citizen_firebase_uid=p_uid or (assignee=p_uid and public.app_push_role_allowed(p_uid,'volunteer')));
  end if;
  if n.notification_type='mission' then
    return public.app_push_role_allowed(p_uid,'volunteer') and
      (r.sos_status='approved' or assignee=p_uid);
  end if;
  return false;
end $function$
$definition$; elsif source_hash='8c7d15f227a3525ee9db6cc6c06f7964' then execute $definition$CREATE OR REPLACE FUNCTION public.app_notification_recipient_allowed_before_local_risk(p_notification_id uuid, p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n public.app_notification_events%rowtype; r public.citizen_sos_requests%rowtype; assignee text;
begin
  select * into n from public.app_notification_events where notification_id=p_notification_id and recipient_firebase_uid=p_uid;
  if n.notification_id is null then return false; end if;
  if n.notification_type in ('monitoring_water','monitoring_rainfall','pps') then
    return public.monitoring_app_notification_is_current(n.notification_id);
  end if;
  select * into r from public.citizen_sos_requests where sos_id=n.sos_id;
  if r.sos_id is null then return false; end if;
  if n.notification_type='admin_review' or (n.notification_type='mission' and n.notification_details->>'audience'='admin') then
    return exists(select 1 from public.sos_reviewers where firebase_uid=p_uid);
  end if;
  select volunteer_firebase_uid into assignee from public.sos_mission_assignments where sos_id=n.sos_id;
  if n.notification_type='chat' then
    return r.sos_status in ('assigned','en_route','assistance_in_progress','completed') and
      (r.citizen_firebase_uid=p_uid or (assignee=p_uid and public.app_push_role_allowed(p_uid,'volunteer')));
  end if;
  if n.notification_type='mission' then
    return public.app_push_role_allowed(p_uid,'volunteer') and
      (r.sos_status='approved' or assignee=p_uid);
  end if;
  return false;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.app_push_role_allowed(text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='5144733274245ff06202a201a7d3a459' then execute $definition$CREATE OR REPLACE FUNCTION public.app_push_role_allowed(p_uid text, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case p_role
    when 'citizen' then exists(select 1 from public.citizen_profiles where firebase_uid=p_uid)
    when 'volunteer' then exists(select 1 from public.volunteer_applications where firebase_uid=p_uid and application_status='approved')
    when 'admin' then exists(select 1 from public.sos_reviewers where firebase_uid=p_uid)
      or exists(select 1 from public.volunteer_reviewers where firebase_uid=p_uid)
    else false end
$function$
$definition$; elsif source_hash='1c7629a0c98609c6abdff53a35c2e465' then execute $definition$CREATE OR REPLACE FUNCTION public.app_push_role_allowed(p_uid text, p_role text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case p_role
    when 'citizen' then exists(select 1 from public.citizen_profiles where firebase_uid=p_uid)
    when 'volunteer' then exists(select 1 from public.volunteer_applications where firebase_uid=p_uid and application_status='approved')
    when 'admin' then exists(select 1 from public.sos_reviewers where firebase_uid=p_uid)
      or exists(select 1 from public.volunteer_reviewers where firebase_uid=p_uid)
    else false end
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.apply_citizen_sos_review(uuid,text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='3c05d7e0ef2bf5bbaafca7f497ff6d77' then execute $definition$CREATE OR REPLACE FUNCTION public.apply_citizen_sos_review(p_reference uuid, p_decision text, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  decision_time timestamptz := clock_timestamp();
  note text := btrim(coalesce(p_note, ''));
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  if p_reference is null or p_decision is null or p_decision not in ('approved', 'rejected')
    or length(note) > 1000 or (p_decision = 'rejected' and note = '') then
    raise exception 'Choose a decision and include a reason for rejection.' using errcode = '22023';
  end if;
  update public.citizen_sos_requests
    set sos_status = p_decision, reviewed_at = decision_time, review_note = nullif(note, '')
    where sos_id = p_reference and sos_status = 'under_review';
  if not found then
    raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode = '40001';
  end if;
  insert into public.sos_review_decisions(sos_id, reviewer_firebase_uid, decision_status, reviewed_at)
    values (p_reference, auth.jwt()->>'sub', p_decision, decision_time);
end;
$function$
$definition$; elsif source_hash='23b945022086f1ef80baeb5fcf22f965' then execute $definition$CREATE OR REPLACE FUNCTION public.apply_citizen_sos_review(p_reference uuid, p_decision text, p_note text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  decision_time timestamptz := clock_timestamp();
  note text := btrim(coalesce(p_note, ''));
begin
  if not public.can_review_citizen_sos() then
    raise exception 'SOS reviewer access required.' using errcode = '42501';
  end if;
  if p_reference is null or p_decision is null or p_decision not in ('approved', 'rejected')
    or length(note) > 1000 or (p_decision = 'rejected' and note = '') then
    raise exception 'Choose a decision and include a reason for rejection.' using errcode = '22023';
  end if;
  update public.citizen_sos_requests
    set sos_status = p_decision, reviewed_at = decision_time, review_note = nullif(note, '')
    where sos_id = p_reference and sos_status = 'under_review';
  if not found then
    raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode = '40001';
  end if;
  insert into public.sos_review_decisions(sos_id, reviewer_firebase_uid, decision_status, reviewed_at)
    values (p_reference, auth.jwt()->>'sub', p_decision, decision_time);
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.approve_volunteer_application(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='7a31deaa893fbe3c5765c3d6dbf2ae97' then execute $definition$CREATE OR REPLACE FUNCTION public.approve_volunteer_application(p_uid text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  application public.volunteer_applications%rowtype;
  issued_id text;
  approved_time timestamptz;
  prefix text;
begin
  if not public.can_review_volunteer_applications() then
    raise exception 'Volunteer reviewer access required.' using errcode = '42501';
  end if;

  select * into application from public.volunteer_applications where firebase_uid = p_uid for update;
  if application.application_status = 'approved' then
    select volunteer_operational_id into issued_id from public.volunteer_approval_audit where firebase_uid = p_uid;
    if issued_id is not null then return issued_id; end if;
  end if;
  if application.application_status is distinct from 'pending' then
    raise exception 'Only pending applications can be approved.' using errcode = 'PT409';
  end if;

  prefix := application.firebase_uid || '/' || application.submission_attempt_id::text || '/';
  if application.document_paths->>'identity' is distinct from (prefix || 'identity')
    or application.document_paths->>'certificate' is distinct from (prefix || 'certificate')
    or (select count(*) from storage.objects where bucket_id='registration-submitted'
      and name in (prefix || 'identity', prefix || 'certificate')) <> 2 then
    raise exception 'Both submitted documents must be available before approval.' using errcode = '22023';
  end if;

  issued_id := 'V-' || gen_random_uuid()::text;
  approved_time := clock_timestamp();
  insert into public.volunteer_approval_audit(firebase_uid, reviewer_firebase_uid, volunteer_operational_id, approved_at)
    values (p_uid, auth.jwt()->>'sub', issued_id, approved_time);
  update public.volunteer_applications set application_status = 'approved',
    profile_data = jsonb_set(application.profile_data, '{volunteerId}', to_jsonb(issued_id)),
    updated_at = approved_time where firebase_uid = p_uid;
  return issued_id;
end;
$function$
$definition$; elsif source_hash='1368b2355ed4cea1da03f479c12b0b1c' then execute $definition$CREATE OR REPLACE FUNCTION public.approve_volunteer_application(p_uid text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  application public.volunteer_applications%rowtype;
  issued_id text;
  approved_time timestamptz;
  prefix text;
begin
  if not public.can_review_volunteer_applications() then
    raise exception 'Volunteer reviewer access required.' using errcode = '42501';
  end if;

  select * into application from public.volunteer_applications where firebase_uid = p_uid for update;
  if application.application_status = 'approved' then
    select volunteer_operational_id into issued_id from public.volunteer_approval_audit where firebase_uid = p_uid;
    if issued_id is not null then return issued_id; end if;
  end if;
  if application.application_status is distinct from 'pending' then
    raise exception 'Only pending applications can be approved.' using errcode = 'PT409';
  end if;

  prefix := application.firebase_uid || '/' || application.submission_attempt_id::text || '/';
  if application.document_paths->>'identity' is distinct from (prefix || 'identity')
    or application.document_paths->>'certificate' is distinct from (prefix || 'certificate')
    or (select count(*) from storage.objects where bucket_id='registration-submitted'
      and name in (prefix || 'identity', prefix || 'certificate')) <> 2 then
    raise exception 'Both submitted documents must be available before approval.' using errcode = '22023';
  end if;

  issued_id := 'V-' || gen_random_uuid()::text;
  approved_time := clock_timestamp();
  insert into public.volunteer_approval_audit(firebase_uid, reviewer_firebase_uid, volunteer_operational_id, approved_at)
    values (p_uid, auth.jwt()->>'sub', issued_id, approved_time);
  update public.volunteer_applications set application_status = 'approved',
    profile_data = jsonb_set(application.profile_data, '{volunteerId}', to_jsonb(issued_id)),
    updated_at = approved_time where firebase_uid = p_uid;
  return issued_id;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.can_review_citizen_sos()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6ef46e6748bae3db544804ca3921ab32' then execute $definition$CREATE OR REPLACE FUNCTION public.can_review_citizen_sos()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.sos_reviewers where firebase_uid = auth.jwt()->>'sub');
$function$
$definition$; elsif source_hash='2d6375d579c02da8a983d83e1a3f6bf1' then execute $definition$CREATE OR REPLACE FUNCTION public.can_review_citizen_sos()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.sos_reviewers where firebase_uid = auth.jwt()->>'sub');
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.can_review_volunteer_applications()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f3e0289f058774edfab9e46da16e72ac' then execute $definition$CREATE OR REPLACE FUNCTION public.can_review_volunteer_applications()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.volunteer_reviewers where firebase_uid = auth.jwt()->>'sub');
$function$
$definition$; elsif source_hash='ddf4ec802fd86bd3ba183a20477271a8' then execute $definition$CREATE OR REPLACE FUNCTION public.can_review_volunteer_applications()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select public.firebase_owner(auth.jwt()->>'sub')
    and exists (select 1 from public.volunteer_reviewers where firebase_uid = auth.jwt()->>'sub');
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.citizen_weather_push_is_current(bigint,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='bc495114e65fb95e1c196c7803ea357a' then execute $definition$CREATE OR REPLACE FUNCTION public.citizen_weather_push_is_current(p_id bigint, p_area text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id and p.area_name=d.area_name
    join public.weather_forecasts c on c.district_id='Ds057'
    cross join jsonb_array_elements(c.selangor_warning_data) w
    where d.weather_delivery_id=p_id and d.area_name=p_area and d.delivered_at is null and not d.is_cancelled and d.warning_valid_until>now()
      and c.warnings_fetched_at<=now() and c.warnings_fetched_at>now()-interval '30 minutes'
      and public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district_name)
$function$
$definition$; elsif source_hash='911b52a9b5da1faccae4fb6978819b66' then execute $definition$CREATE OR REPLACE FUNCTION public.citizen_weather_push_is_current(p_id bigint, p_area text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id and p.area_name=d.area_name
    join public.weather_forecasts c on c.district_id='Ds057'
    cross join jsonb_array_elements(c.selangor_warning_data) w
    where d.weather_delivery_id=p_id and d.area_name=p_area and d.delivered_at is null and not d.is_cancelled and d.warning_valid_until>now()
      and c.warnings_fetched_at<=now() and c.warnings_fetched_at>now()-interval '30 minutes'
      and public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district_name)
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_app_notification_push_batch()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='94820e64ec4d5b5c09ef1f36f26b0bb2' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_app_notification_push_batch()
 RETURNS TABLE(id bigint, notification_id uuid, device_id uuid, kind text, title text, body text, reference uuid, area text, severity text, details jsonb, expires_at timestamp with time zone, role text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  return query with due as (
    select q.notification_delivery_id as id from public.app_notification_deliveries q
    where q.delivered_at is null and not q.is_cancelled and q.delivery_attempt_count<5 and q.next_attempt_at<=now()
      and public.app_notification_push_is_current(q.notification_delivery_id)
    order by q.next_attempt_at,q.notification_delivery_id limit 20 for update of q skip locked
  ), claimed as (
    update public.app_notification_deliveries q set delivery_attempt_count=q.delivery_attempt_count+1,next_attempt_at=now()+interval '2 minutes'
    from due where q.notification_delivery_id=due.id returning q.notification_delivery_id,q.notification_id,q.push_device_id
  ) select q.notification_delivery_id,n.notification_id,q.push_device_id,n.notification_type,n.notification_title,n.notification_text,n.sos_id,n.area_name,n.severity,n.notification_details,n.expires_at,d.app_role
    from claimed q join public.app_notification_events n on n.notification_id=q.notification_id
    join public.citizen_push_devices d on d.push_device_id=q.push_device_id;
end $function$
$definition$; elsif source_hash='48a0c259e1b29d55315d6eac5063f0f6' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_app_notification_push_batch()
 RETURNS TABLE(id bigint, notification_id uuid, device_id uuid, kind text, title text, body text, reference uuid, area text, severity text, details jsonb, expires_at timestamp with time zone, role text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  return query with due as (
    select q.notification_delivery_id as id from public.app_notification_deliveries q
    where q.delivered_at is null and not q.is_cancelled and q.delivery_attempt_count<5 and q.next_attempt_at<=now()
      and public.app_notification_push_is_current(q.notification_delivery_id)
    order by q.next_attempt_at,q.notification_delivery_id limit 20 for update of q skip locked
  ), claimed as (
    update public.app_notification_deliveries q set delivery_attempt_count=q.delivery_attempt_count+1,next_attempt_at=now()+interval '2 minutes'
    from due where q.notification_delivery_id=due.id returning q.notification_delivery_id,q.notification_id,q.push_device_id
  ) select q.notification_delivery_id,n.notification_id,q.push_device_id,n.notification_type,n.notification_title,n.notification_text,n.sos_id,n.area_name,n.severity,n.notification_details,n.expires_at,d.app_role
    from claimed q join public.app_notification_events n on n.notification_id=q.notification_id
    join public.citizen_push_devices d on d.push_device_id=q.push_device_id;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_citizen_push_batch()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='e829e0112fd91e313e632e4c02aca51f' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_citizen_push_batch()
 RETURNS TABLE(id bigint, device_id uuid, status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.citizen_push_queue q where q.expires_at <= now()
    or (q.delivery_attempt_count >= 5 and q.next_attempt_at <= now());
  return query
    with due as (
      select q.push_delivery_id as id from public.citizen_push_queue q
      where q.next_attempt_at <= now() and q.delivery_attempt_count < 5
      order by q.next_attempt_at, q.push_delivery_id limit 20 for update skip locked
    )
    update public.citizen_push_queue q
      set delivery_attempt_count = q.delivery_attempt_count + 1, next_attempt_at = now() + interval '2 minutes'
      from due where q.push_delivery_id = due.id
      returning q.push_delivery_id, q.push_device_id, q.sos_status;
end;
$function$
$definition$; elsif source_hash='db7221ea23e1e0f3168cec189135fad9' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_citizen_push_batch()
 RETURNS TABLE(id bigint, device_id uuid, status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.citizen_push_queue q where q.expires_at <= now()
    or (q.delivery_attempt_count >= 5 and q.next_attempt_at <= now());
  return query
    with due as (
      select q.push_delivery_id as id from public.citizen_push_queue q
      where q.next_attempt_at <= now() and q.delivery_attempt_count < 5
      order by q.next_attempt_at, q.push_delivery_id limit 20 for update skip locked
    )
    update public.citizen_push_queue q
      set delivery_attempt_count = q.delivery_attempt_count + 1, next_attempt_at = now() + interval '2 minutes'
      from due where q.push_delivery_id = due.id
      returning q.push_delivery_id, q.push_device_id, q.sos_status;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_citizen_weather_push_batch()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='2ecd64d940808240dc209344fc6f62ff' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_citizen_weather_push_batch()
 RETURNS TABLE(id bigint, device_id uuid, area text, title text, valid_to timestamp with time zone, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cache public.weather_forecasts%rowtype;
begin
  select * into cache from public.weather_forecasts where district_id='Ds057';
  -- Delete only expired historical receipts; never re-notify an active bulletin.
  delete from public.citizen_weather_push_deliveries d where d.warning_valid_until<now()-interval '30 days';
  if cache.warnings_fetched_at is null or cache.warnings_fetched_at>now()
    or cache.warnings_fetched_at<=now()-interval '30 minutes'
    or jsonb_typeof(cache.selangor_warning_data)<>'array' then return; end if;

  insert into public.citizen_weather_push_deliveries as existing(push_device_id, warning_key, area_name, warning_title, warning_valid_until)
  select distinct on (p.push_device_id, public.citizen_weather_warning_key(w))
    p.push_device_id, public.citizen_weather_warning_key(w), p.area_name, w->>'title', (w->>'validTo')::timestamptz
  from public.citizen_weather_push_preferences p
  cross join jsonb_array_elements(cache.selangor_warning_data) w
  where (w->'districts') ? p.district_name
    and (w->>'title') ~* '^(Thunderstorms? Warning|Continuous Rain Warning)'
    and (w->>'issuedAt')::timestamptz<=cache.warnings_fetched_at
    and (w->>'validFrom')::timestamptz<=now()
    and (w->>'validTo')::timestamptz>now()
    and (w->>'validFrom')::timestamptz<(w->>'validTo')::timestamptz
  on conflict on constraint citizen_weather_delivery_once do update
    set area_name=excluded.area_name, warning_title=excluded.warning_title, warning_valid_until=excluded.warning_valid_until,
      is_cancelled=false, next_attempt_at=now(), delivery_attempt_count=0
    where existing.delivered_at is null and (existing.is_cancelled or existing.area_name is distinct from excluded.area_name);

  return query with due as (
    select d.weather_delivery_id from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id and p.area_name=d.area_name
    where d.delivered_at is null and not d.is_cancelled and d.delivery_attempt_count<5
      and d.next_attempt_at<=now() and d.warning_valid_until>now()
      and exists(select 1 from jsonb_array_elements(cache.selangor_warning_data) w
        where public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district_name)
    order by d.next_attempt_at,d.weather_delivery_id limit 20 for update of d skip locked
  ) update public.citizen_weather_push_deliveries d
    set delivery_attempt_count=d.delivery_attempt_count+1,next_attempt_at=now()+interval '2 minutes'
    from due where d.weather_delivery_id=due.id
    returning d.weather_delivery_id,d.push_device_id,d.area_name,d.warning_title,d.warning_valid_until,
      least(d.warning_valid_until,cache.warnings_fetched_at+interval '30 minutes');
end $function$
$definition$; elsif source_hash='32b8ed48efe45cd63d9931ac5bd02c9e' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_citizen_weather_push_batch()
 RETURNS TABLE(id bigint, device_id uuid, area text, title text, valid_to timestamp with time zone, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cache public.weather_forecasts%rowtype;
begin
  select * into cache from public.weather_forecasts where district_id='Ds057';
  -- Delete only expired historical receipts; never re-notify an active bulletin.
  delete from public.citizen_weather_push_deliveries d where d.warning_valid_until<now()-interval '30 days';
  if cache.warnings_fetched_at is null or cache.warnings_fetched_at>now()
    or cache.warnings_fetched_at<=now()-interval '30 minutes'
    or jsonb_typeof(cache.selangor_warning_data)<>'array' then return; end if;

  insert into public.citizen_weather_push_deliveries as existing(push_device_id, warning_key, area_name, warning_title, warning_valid_until)
  select distinct on (p.push_device_id, public.citizen_weather_warning_key(w))
    p.push_device_id, public.citizen_weather_warning_key(w), p.area_name, w->>'title', (w->>'validTo')::timestamptz
  from public.citizen_weather_push_preferences p
  cross join jsonb_array_elements(cache.selangor_warning_data) w
  where (w->'districts') ? p.district_name
    and (w->>'title') ~* '^(Thunderstorms? Warning|Continuous Rain Warning)'
    and (w->>'issuedAt')::timestamptz<=cache.warnings_fetched_at
    and (w->>'validFrom')::timestamptz<=now()
    and (w->>'validTo')::timestamptz>now()
    and (w->>'validFrom')::timestamptz<(w->>'validTo')::timestamptz
  on conflict on constraint citizen_weather_delivery_once do update
    set area_name=excluded.area_name, warning_title=excluded.warning_title, warning_valid_until=excluded.warning_valid_until,
      is_cancelled=false, next_attempt_at=now(), delivery_attempt_count=0
    where existing.delivered_at is null and (existing.is_cancelled or existing.area_name is distinct from excluded.area_name);

  return query with due as (
    select d.weather_delivery_id from public.citizen_weather_push_deliveries d
    join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id and p.area_name=d.area_name
    where d.delivered_at is null and not d.is_cancelled and d.delivery_attempt_count<5
      and d.next_attempt_at<=now() and d.warning_valid_until>now()
      and exists(select 1 from jsonb_array_elements(cache.selangor_warning_data) w
        where public.citizen_weather_warning_key(w)=d.warning_key and (w->'districts') ? p.district_name)
    order by d.next_attempt_at,d.weather_delivery_id limit 20 for update of d skip locked
  ) update public.citizen_weather_push_deliveries d
    set delivery_attempt_count=d.delivery_attempt_count+1,next_attempt_at=now()+interval '2 minutes'
    from due where d.weather_delivery_id=due.id
    returning d.weather_delivery_id,d.push_device_id,d.area_name,d.warning_title,d.warning_valid_until,
      least(d.warning_valid_until,cache.warnings_fetched_at+interval '30 minutes');
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_location_forecast_refresh(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='49568be898b6291b8cf24483a55272cf' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_location_forecast_refresh(location_name text)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  insert into public.location_forecast_cache as cache (area_name, refresh_lease_token, refresh_after)
  values (location_name, gen_random_uuid(), greatest(
    date_bin('15 minutes', clock_timestamp(), timestamptz '2000-01-01') + interval '15 minutes',
    clock_timestamp() + interval '20 seconds'
  ))
  on conflict(area_name) do update
    set refresh_lease_token = excluded.refresh_lease_token, refresh_after = excluded.refresh_after
    where cache.refresh_after <= clock_timestamp()
  returning refresh_lease_token;
$function$
$definition$; elsif source_hash='9518a1c6d0512dc2f00501beaa7c26d9' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_location_forecast_refresh(location_name text)
 RETURNS uuid
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  insert into public.location_forecast_cache as cache (area_name, refresh_lease_token, refresh_after)
  values (location_name, gen_random_uuid(), greatest(
    date_bin('15 minutes', clock_timestamp(), timestamptz '2000-01-01') + interval '15 minutes',
    clock_timestamp() + interval '20 seconds'
  ))
  on conflict(area_name) do update
    set refresh_lease_token = excluded.refresh_lease_token, refresh_after = excluded.refresh_after
    where cache.refresh_after <= clock_timestamp()
  returning refresh_lease_token;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_monitoring_capture(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f364f40d2204414111fc7a877a0ce56b' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_monitoring_capture(p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_uid is null or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 insert into public.monitoring_capture_claims(reviewer_firebase_uid,claimed_at) values(p_uid,clock_timestamp())
 on conflict(reviewer_firebase_uid) do update set claimed_at=excluded.claimed_at
 where public.monitoring_capture_claims.claimed_at<=clock_timestamp()-interval '60 seconds';
 if not found then raise exception 'Wait 60 seconds between monitoring captures.' using errcode='PT429'; end if;
 return true;
end $function$
$definition$; elsif source_hash='dd8f3461769d78f5a783596689efc9e0' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_monitoring_capture(p_uid text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_uid is null or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 insert into public.monitoring_capture_claims(reviewer_firebase_uid,claimed_at) values(p_uid,clock_timestamp())
 on conflict(reviewer_firebase_uid) do update set claimed_at=excluded.claimed_at
 where public.monitoring_capture_claims.claimed_at<=clock_timestamp()-interval '60 seconds';
 if not found then raise exception 'Wait 60 seconds between monitoring captures.' using errcode='PT429'; end if;
 return true;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_saved_sos_ai_job()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='8b96716691034251e0d1368e8c931f29' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_saved_sos_ai_job()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare candidate record; r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false) then return null; end if;
  -- Bound housekeeping and claims. Report locks precede job locks, preventing an edit/completion inversion.
  for candidate in
    select q.job_id as id,saved_report.sos_id as reference from public.sos_ai_jobs q
    join public.citizen_sos_requests saved_report on saved_report.sos_id=q.sos_id
    where q.job_origin='submission' and (q.job_status='queued' or (q.job_status='processing' and q.lease_expires_at<=clock_timestamp()))
    order by q.created_at,q.job_id for update of saved_report skip locked limit 20
  loop
    select * into r from public.citizen_sos_requests where sos_id=candidate.reference;
    select * into j from public.sos_ai_jobs where job_id=candidate.id for update;
    select * into v from public.sos_ai_input_versions where sos_id=r.sos_id;
    if j.job_status not in ('queued','processing') then continue; end if;
    if r.sos_status<>'under_review' then
      update public.sos_ai_jobs set job_status='failed',error_code='invalid_input',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    if j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
      update public.sos_ai_jobs set job_status='failed',error_code='original_changed',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    -- A prior attempt may have reached the provider. Never turn an uncertain result into another paid call.
    if j.processing_attempt_count<>0 or j.job_status='processing' then
      update public.sos_ai_jobs set job_status='failed',error_code='result_uncertain',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    update public.sos_ai_jobs set job_status='processing',processing_attempt_count=1,lease_token=gen_random_uuid(),
      lease_expires_at=clock_timestamp()+interval '90 seconds',evidence_sealed_at=null,error_code=null,updated_at=clock_timestamp()
      where job_id=j.job_id returning * into j;
    return jsonb_build_object('id',j.job_id,'lease_token',j.lease_token,'attempts',j.processing_attempt_count,
      'request_reference',j.sos_id,'input_version',j.input_version,'original_hash',j.original_report_hash,
      'schema_version','1','prompt_version',j.prompt_version,'report',j.report_data,'evidence_bundle',j.evidence_bundle,
      'location',r.original_report_data->'location','received_at',r.received_at);
  end loop;
  return null;
end $function$
$definition$; elsif source_hash='a04bef9700843e5700b0635ae6531387' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_saved_sos_ai_job()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare candidate record; r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false) then return null; end if;
  -- Bound housekeeping and claims. Report locks precede job locks, preventing an edit/completion inversion.
  for candidate in
    select q.job_id as id,saved_report.sos_id as reference from public.sos_ai_jobs q
    join public.citizen_sos_requests saved_report on saved_report.sos_id=q.sos_id
    where q.job_origin='submission' and (q.job_status='queued' or (q.job_status='processing' and q.lease_expires_at<=clock_timestamp()))
    order by q.created_at,q.job_id for update of saved_report skip locked limit 20
  loop
    select * into r from public.citizen_sos_requests where sos_id=candidate.reference;
    select * into j from public.sos_ai_jobs where job_id=candidate.id for update;
    select * into v from public.sos_ai_input_versions where sos_id=r.sos_id;
    if j.job_status not in ('queued','processing') then continue; end if;
    if r.sos_status<>'under_review' then
      update public.sos_ai_jobs set job_status='failed',error_code='invalid_input',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    if j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
      update public.sos_ai_jobs set job_status='failed',error_code='original_changed',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    -- A prior attempt may have reached the provider. Never turn an uncertain result into another paid call.
    if j.processing_attempt_count<>0 or j.job_status='processing' then
      update public.sos_ai_jobs set job_status='failed',error_code='result_uncertain',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
      continue;
    end if;
    update public.sos_ai_jobs set job_status='processing',processing_attempt_count=1,lease_token=gen_random_uuid(),
      lease_expires_at=clock_timestamp()+interval '90 seconds',evidence_sealed_at=null,error_code=null,updated_at=clock_timestamp()
      where job_id=j.job_id returning * into j;
    return jsonb_build_object('id',j.job_id,'lease_token',j.lease_token,'attempts',j.processing_attempt_count,
      'request_reference',j.sos_id,'input_version',j.input_version,'original_hash',j.original_report_hash,
      'schema_version','1','prompt_version',j.prompt_version,'report',j.report_data,'evidence_bundle',j.evidence_bundle,
      'location',r.original_report_data->'location','received_at',r.received_at);
  end loop;
  return null;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.claim_sos_ai_job(uuid[])'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='9ed819cfdc92b7fe2d2b284a12bb4779' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_sos_ai_job(p_references uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set job_status='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where job_origin='pilot' and sos_id=any(p_references) and job_status='processing' and lease_expires_at<clock_timestamp() and (processing_attempt_count>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.sos_id=q.sos_id and v.input_version=q.input_version and v.original_report_hash=q.original_report_hash
  where q.job_origin='pilot' and q.sos_id=any(p_references) and q.report_data->>'description' like 'TEST ONLY%' and q.processing_attempt_count<2
   and (q.job_status='queued' or (q.job_status='processing' and q.lease_expires_at<clock_timestamp()))
  order by q.created_at,q.job_id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set job_status='processing',prompt_version='sos-v2',processing_attempt_count=processing_attempt_count+1,lease_token=gen_random_uuid(),
  lease_expires_at=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where job_id=j.job_id returning * into j;
 return jsonb_build_object('id',j.job_id,'lease_token',j.lease_token,'attempts',j.processing_attempt_count,
  'request_reference',j.sos_id,'input_version',j.input_version,'original_hash',j.original_report_hash,
  'schema_version','1','prompt_version',j.prompt_version,'report',j.report_data,'evidence_bundle',j.evidence_bundle);
end $function$
$definition$; elsif source_hash='04019c9aa823523f45523c21ce9ac9d4' then execute $definition$CREATE OR REPLACE FUNCTION public.claim_sos_ai_job(p_references uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype;
begin
 if coalesce(cardinality(p_references),0) not between 1 and 20 then
  raise exception 'Provide a bounded synthetic allowlist.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set job_status='failed',error_code='lease_expired_uncertain',updated_at=clock_timestamp()
  where job_origin='pilot' and sos_id=any(p_references) and job_status='processing' and lease_expires_at<clock_timestamp() and (processing_attempt_count>=2 or prompt_version='sos-v1');
 select q.* into j from public.sos_ai_jobs q join public.sos_ai_input_versions v
  on v.sos_id=q.sos_id and v.input_version=q.input_version and v.original_report_hash=q.original_report_hash
  where q.job_origin='pilot' and q.sos_id=any(p_references) and q.report_data->>'description' like 'TEST ONLY%' and q.processing_attempt_count<2
   and (q.job_status='queued' or (q.job_status='processing' and q.lease_expires_at<clock_timestamp()))
  order by q.created_at,q.job_id for update of q skip locked limit 1;
 if not found then return null; end if;
 update public.sos_ai_jobs set job_status='processing',prompt_version='sos-v2',processing_attempt_count=processing_attempt_count+1,lease_token=gen_random_uuid(),
  lease_expires_at=clock_timestamp()+interval '90 seconds',error_code=null,updated_at=clock_timestamp()
  where job_id=j.job_id returning * into j;
 return jsonb_build_object('id',j.job_id,'lease_token',j.lease_token,'attempts',j.processing_attempt_count,
  'request_reference',j.sos_id,'input_version',j.input_version,'original_hash',j.original_report_hash,
  'schema_version','1','prompt_version',j.prompt_version,'report',j.report_data,'evidence_bundle',j.evidence_bundle);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.clear_finished_sos_locations()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='27781e3a0cfc2a1a26555a103cb8ca5e' then execute $definition$CREATE OR REPLACE FUNCTION public.clear_finished_sos_locations()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.sos_live_locations where sos_id = new.sos_id;
  delete from public.rescue_route_cooldown where sos_id = new.sos_id;
  return null;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.compute_local_flood_risk(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='c4258700f96f5a802b21758cd0927044' then execute $definition$CREATE OR REPLACE FUNCTION public.compute_local_flood_risk(p_area text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.monitoring_towns%rowtype; rows jsonb; x jsonb; rain jsonb; water jsonb; relevant jsonb:='[]'; ids jsonb:='[]';
 nr int:=0; nw int:=0; er int:=0; ew int:=0; rain_max float8; water_max int:=0; lev text:='unavailable'; reason text:='insufficient_evidence';
 w public.weather_forecasts%rowtype; warn jsonb; warning_level int:=0; warning_until timestamptz; warning_at timestamptz;
 expiry timestamptz; observed timestamptz; distance float8; fp text;
begin
 select * into t from public.monitoring_towns where area_name=p_area;
 if t.area_name is null or not exists(select 1 from public.local_risk_coverage where area=p_area) then
 return jsonb_build_object('area',p_area,'level','unavailable','ruleVersion','local-risk-v1','inputFingerprint',md5(coalesce(p_area,'')),
 'triggerGaugeIds','[]'::jsonb,'reasonCode','coverage_unavailable','observedAt',null,'validUntil',null,'originKind','townCentre','distanceKm',null,
 'coverage',jsonb_build_object('rainfall',false,'water',false),'rainfall',null,'water',null); end if;
 select count(*) filter(where c.observation_type='rainfall'),count(*) filter(where c.observation_type='water') into er,ew
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) where m.area=p_area;
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.station_id,'kind',c.observation_type,'value',o.observation_value,'observedAt',o.observed_at,
 'validUntil',o.observed_at+interval '30 minutes','distanceKm',public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude),'representative',m.representative,
 'severity',case when c.observation_type='rainfall' then case when o.observation_value>30 then 2 when o.observation_value>=11 then 1 else 0 end
 else case when o.observation_value>=(o.thresholds->>'dangerM')::float8 then 2 when o.observation_value>=(o.thresholds->>'warningM')::float8 then 1 when o.observation_value>=(o.thresholds->>'alertM')::float8 then -1 else 0 end end)
 order by o.station_id),'[]'::jsonb) into rows
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) join public.monitoring_station_observations o using(station_id)
 where m.area=p_area and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and o.observation_value>'-Infinity'::float8 and o.observation_value<'Infinity'::float8
 and ((c.observation_type='rainfall' and o.observation_value>=0) or (c.observation_type='water' and o.thresholds is not null
 and (o.thresholds->>'alertM')::float8<(o.thresholds->>'warningM')::float8 and (o.thresholds->>'warningM')::float8<(o.thresholds->>'dangerM')::float8));
 for x in select value from jsonb_array_elements(rows) loop
 if x->>'kind'='rainfall' then nr:=nr+1; if rain is null or (x->>'value')::float8>rain_max then rain:=x;rain_max:=(x->>'value')::float8;end if;
 else nw:=nw+1;water_max:=greatest(water_max,(x->>'severity')::int);if water is null or (x->>'representative')::boolean then water:=x;end if;end if;
 end loop;
 select * into w from public.weather_forecasts where district_id='Ds057';
 if w.warnings_fetched_at<=now() and w.warnings_fetched_at>now()-interval '30 minutes' and jsonb_typeof(w.selangor_warning_data)='array' then
 for warn in select value from jsonb_array_elements(w.selangor_warning_data) loop
 begin
 if (warn->'districts') ? public.citizen_weather_district(p_area) and (warn->>'validFrom')::timestamptz<=now() and (warn->>'validTo')::timestamptz>now()
 and (warn->>'issuedAt')::timestamptz<=now() and (warn->>'validFrom')::timestamptz<(warn->>'validTo')::timestamptz then
 if coalesce(warn->>'title','')~*'(flood warning|amaran banjir)' then warning_level:=2;
 elsif coalesce(warn->>'title','')~*'(thunderstorm|heavy rain|continuous rain|hujan lebat|hujan berterusan|ribut petir)' and coalesce(warn->>'title','')~*'(warning|amaran)' then warning_level:=greatest(warning_level,1);else continue;end if;
 warning_until:=least(coalesce(warning_until,'infinity'),(warn->>'validTo')::timestamptz,w.warnings_fetched_at+interval '30 minutes');warning_at:=w.warnings_fetched_at;
 end if; exception when invalid_datetime_format or datetime_field_overflow then continue;end;
 end loop;end if;
 if water_max=2 then lev:='high';reason:='river_danger';
 elsif rain_max>30 and water_max>=1 then lev:='high';reason:='rain_and_river';
 elsif warning_level=2 then lev:='high';reason:='flood_warning';
 elsif water_max=1 then lev:='moderate';reason:='river_warning';
 elsif rain_max>=11 then lev:='moderate';reason:='heavy_rainfall';
 elsif warning_level=1 then lev:='moderate';reason:='weather_warning';
 elsif er>0 and ew>0 and nr=er and nw=ew and not exists(select 1 from jsonb_array_elements(rows) a where (a->>'severity')::int<>0) then lev:='low';reason:='below_thresholds'; end if;
 if reason='river_danger' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=2;
 elsif reason='rain_and_river' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where (a->>'kind'='rainfall' and (a->>'severity')::int=2) or (a->>'kind'='water' and (a->>'severity')::int>=1);
 elsif reason='river_warning' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=1;
 elsif reason='heavy_rainfall' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='rainfall' and (a->>'severity')::int>=1;
 elsif lev='low' then relevant:=rows; end if;
 if jsonb_array_length(relevant)>0 then select jsonb_agg(a->>'stationId' order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'),min((a->>'validUntil')::timestamptz),min((a->>'observedAt')::timestamptz),(array_agg((a->>'distanceKm')::float8 order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'))[1]
 into ids,expiry,observed,distance from jsonb_array_elements(relevant) a;
 elsif warning_level>0 and lev<>'unavailable' then expiry:=warning_until;observed:=warning_at;end if;
 if lev in ('low','unavailable') then distance:=null;end if;
 fp:=md5(jsonb_build_array('local-risk-v1',p_area,lev,reason,rows,warning_level,warning_until)::text);
 return jsonb_build_object('area',p_area,'level',lev,'ruleVersion','local-risk-v1','inputFingerprint',fp,'triggerGaugeIds',ids,'reasonCode',reason,
 'observedAt',observed,'validUntil',expiry,'originKind','townCentre','distanceKm',distance,
 'coverage',jsonb_build_object('rainfall',er>0 and nr=er,'water',ew>0 and nw=ew),
 'rainfall',case when rain is null then null else jsonb_build_object('stationId',rain->>'stationId','value',rain->'value','observedAt',rain->>'observedAt') end,
 'water',case when water is null then null else jsonb_build_object('stationId',water->>'stationId','value',water->'value','observedAt',water->>'observedAt') end);
end $function$
$definition$; elsif source_hash='8d85bbff95df2c18c30c692a285b91b3' then execute $definition$CREATE OR REPLACE FUNCTION public.compute_local_flood_risk(p_area text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.monitoring_towns%rowtype; rows jsonb; x jsonb; rain jsonb; water jsonb; relevant jsonb:='[]'; ids jsonb:='[]';
 nr int:=0; nw int:=0; er int:=0; ew int:=0; rain_max float8; water_max int:=0; lev text:='unavailable'; reason text:='insufficient_evidence';
 w public.weather_forecasts%rowtype; warn jsonb; warning_level int:=0; warning_until timestamptz; warning_at timestamptz;
 expiry timestamptz; observed timestamptz; distance float8; fp text;
begin
 select * into t from public.monitoring_towns where area_name=p_area;
 if t.area_name is null or not exists(select 1 from public.local_risk_coverage where area=p_area) then
 return jsonb_build_object('area',p_area,'level','unavailable','ruleVersion','local-risk-v1','inputFingerprint',md5(coalesce(p_area,'')),
 'triggerGaugeIds','[]'::jsonb,'reasonCode','coverage_unavailable','observedAt',null,'validUntil',null,'originKind','townCentre','distanceKm',null,
 'coverage',jsonb_build_object('rainfall',false,'water',false),'rainfall',null,'water',null); end if;
 select count(*) filter(where c.observation_type='rainfall'),count(*) filter(where c.observation_type='water') into er,ew
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) where m.area=p_area;
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.station_id,'kind',c.observation_type,'value',o.observation_value,'observedAt',o.observed_at,
 'validUntil',o.observed_at+interval '30 minutes','distanceKm',public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude),'representative',m.representative,
 'severity',case when c.observation_type='rainfall' then case when o.observation_value>30 then 2 when o.observation_value>=11 then 1 else 0 end
 else case when o.observation_value>=(o.thresholds->>'dangerM')::float8 then 2 when o.observation_value>=(o.thresholds->>'warningM')::float8 then 1 when o.observation_value>=(o.thresholds->>'alertM')::float8 then -1 else 0 end end)
 order by o.station_id),'[]'::jsonb) into rows
 from public.local_risk_coverage m join public.monitoring_station_catalogue c using(station_id) join public.monitoring_station_observations o using(station_id)
 where m.area=p_area and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and o.observation_value>'-Infinity'::float8 and o.observation_value<'Infinity'::float8
 and ((c.observation_type='rainfall' and o.observation_value>=0) or (c.observation_type='water' and o.thresholds is not null
 and (o.thresholds->>'alertM')::float8<(o.thresholds->>'warningM')::float8 and (o.thresholds->>'warningM')::float8<(o.thresholds->>'dangerM')::float8));
 for x in select value from jsonb_array_elements(rows) loop
 if x->>'kind'='rainfall' then nr:=nr+1; if rain is null or (x->>'value')::float8>rain_max then rain:=x;rain_max:=(x->>'value')::float8;end if;
 else nw:=nw+1;water_max:=greatest(water_max,(x->>'severity')::int);if water is null or (x->>'representative')::boolean then water:=x;end if;end if;
 end loop;
 select * into w from public.weather_forecasts where district_id='Ds057';
 if w.warnings_fetched_at<=now() and w.warnings_fetched_at>now()-interval '30 minutes' and jsonb_typeof(w.selangor_warning_data)='array' then
 for warn in select value from jsonb_array_elements(w.selangor_warning_data) loop
 begin
 if (warn->'districts') ? public.citizen_weather_district(p_area) and (warn->>'validFrom')::timestamptz<=now() and (warn->>'validTo')::timestamptz>now()
 and (warn->>'issuedAt')::timestamptz<=now() and (warn->>'validFrom')::timestamptz<(warn->>'validTo')::timestamptz then
 if coalesce(warn->>'title','')~*'(flood warning|amaran banjir)' then warning_level:=2;
 elsif coalesce(warn->>'title','')~*'(thunderstorm|heavy rain|continuous rain|hujan lebat|hujan berterusan|ribut petir)' and coalesce(warn->>'title','')~*'(warning|amaran)' then warning_level:=greatest(warning_level,1);else continue;end if;
 warning_until:=least(coalesce(warning_until,'infinity'),(warn->>'validTo')::timestamptz,w.warnings_fetched_at+interval '30 minutes');warning_at:=w.warnings_fetched_at;
 end if; exception when invalid_datetime_format or datetime_field_overflow then continue;end;
 end loop;end if;
 if water_max=2 then lev:='high';reason:='river_danger';
 elsif rain_max>30 and water_max>=1 then lev:='high';reason:='rain_and_river';
 elsif warning_level=2 then lev:='high';reason:='flood_warning';
 elsif water_max=1 then lev:='moderate';reason:='river_warning';
 elsif rain_max>=11 then lev:='moderate';reason:='heavy_rainfall';
 elsif warning_level=1 then lev:='moderate';reason:='weather_warning';
 elsif er>0 and ew>0 and nr=er and nw=ew and not exists(select 1 from jsonb_array_elements(rows) a where (a->>'severity')::int<>0) then lev:='low';reason:='below_thresholds'; end if;
 if reason='river_danger' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=2;
 elsif reason='rain_and_river' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where (a->>'kind'='rainfall' and (a->>'severity')::int=2) or (a->>'kind'='water' and (a->>'severity')::int>=1);
 elsif reason='river_warning' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='water' and (a->>'severity')::int=1;
 elsif reason='heavy_rainfall' then select coalesce(jsonb_agg(a),'[]') into relevant from jsonb_array_elements(rows) a where a->>'kind'='rainfall' and (a->>'severity')::int>=1;
 elsif lev='low' then relevant:=rows; end if;
 if jsonb_array_length(relevant)>0 then select jsonb_agg(a->>'stationId' order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'),min((a->>'validUntil')::timestamptz),min((a->>'observedAt')::timestamptz),(array_agg((a->>'distanceKm')::float8 order by (a->>'severity')::int desc,(a->>'distanceKm')::float8,a->>'stationId'))[1]
 into ids,expiry,observed,distance from jsonb_array_elements(relevant) a;
 elsif warning_level>0 and lev<>'unavailable' then expiry:=warning_until;observed:=warning_at;end if;
 if lev in ('low','unavailable') then distance:=null;end if;
 fp:=md5(jsonb_build_array('local-risk-v1',p_area,lev,reason,rows,warning_level,warning_until)::text);
 return jsonb_build_object('area',p_area,'level',lev,'ruleVersion','local-risk-v1','inputFingerprint',fp,'triggerGaugeIds',ids,'reasonCode',reason,
 'observedAt',observed,'validUntil',expiry,'originKind','townCentre','distanceKm',distance,
 'coverage',jsonb_build_object('rainfall',er>0 and nr=er,'water',ew>0 and nw=ew),
 'rainfall',case when rain is null then null else jsonb_build_object('stationId',rain->>'stationId','value',rain->'value','observedAt',rain->>'observedAt') end,
 'water',case when water is null then null else jsonb_build_object('stationId',water->>'stationId','value',water->'value','observedAt',water->>'observedAt') end);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.enqueue_app_notification(text,text,text,text,text,uuid,text,text,jsonb,timestamp with time zone)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='59461824d7155180e19718fa21c6139b' then execute $definition$CREATE OR REPLACE FUNCTION public.enqueue_app_notification(p_recipient_uid text, p_event_key text, p_kind text, p_title text, p_body text, p_reference uuid DEFAULT NULL::uuid, p_area text DEFAULT NULL::text, p_severity text DEFAULT NULL::text, p_details jsonb DEFAULT '{}'::jsonb, p_expires_at timestamp with time zone DEFAULT (now() + '00:30:00'::interval))
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare event_id uuid;
begin
  if p_expires_at is null or p_expires_at<=now() then return null; end if;
  insert into public.app_notification_events(recipient_firebase_uid,event_key,notification_type,notification_title,notification_text,sos_id,area_name,severity,notification_details,expires_at)
    values(p_recipient_uid,p_event_key,p_kind,p_title,p_body,p_reference,p_area,p_severity,p_details,p_expires_at)
    on conflict(recipient_firebase_uid,event_key) do nothing returning notification_id into event_id;
  if event_id is null then
    select notification_id into event_id from public.app_notification_events where recipient_firebase_uid=p_recipient_uid and event_key=p_event_key;
  end if;
  insert into public.app_notification_deliveries(notification_id,push_device_id)
    select n.notification_id,d.push_device_id from public.app_notification_events n
    join public.citizen_push_devices d on d.subscriber_firebase_uid=n.recipient_firebase_uid
    where n.notification_id=event_id and coalesce(n.notification_details->>'pushEligible','true')<>'false' and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role)
      and public.app_notification_device_role_matches(n.notification_id,d.app_role)
      and (n.notification_type not in ('monitoring_water','monitoring_rainfall','pps') or exists(
        select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=n.area_name))
    on conflict(notification_id,push_device_id) do nothing;
  return event_id;
end $function$
$definition$; elsif source_hash='95cdca7ff123b95bc0d1609800706f2c' then execute $definition$CREATE OR REPLACE FUNCTION public.enqueue_app_notification(p_recipient_uid text, p_event_key text, p_kind text, p_title text, p_body text, p_reference uuid DEFAULT NULL::uuid, p_area text DEFAULT NULL::text, p_severity text DEFAULT NULL::text, p_details jsonb DEFAULT '{}'::jsonb, p_expires_at timestamp with time zone DEFAULT (now() + '00:30:00'::interval))
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare event_id uuid;
begin
  if p_expires_at is null or p_expires_at<=now() then return null; end if;
  insert into public.app_notification_events(recipient_firebase_uid,event_key,notification_type,notification_title,notification_text,sos_id,area_name,severity,notification_details,expires_at)
    values(p_recipient_uid,p_event_key,p_kind,p_title,p_body,p_reference,p_area,p_severity,p_details,p_expires_at)
    on conflict(recipient_firebase_uid,event_key) do nothing returning notification_id into event_id;
  if event_id is null then
    select notification_id into event_id from public.app_notification_events where recipient_firebase_uid=p_recipient_uid and event_key=p_event_key;
  end if;
  insert into public.app_notification_deliveries(notification_id,push_device_id)
    select n.notification_id,d.push_device_id from public.app_notification_events n
    join public.citizen_push_devices d on d.subscriber_firebase_uid=n.recipient_firebase_uid
    where n.notification_id=event_id and coalesce(n.notification_details->>'pushEligible','true')<>'false' and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role)
      and public.app_notification_device_role_matches(n.notification_id,d.app_role)
      and (n.notification_type not in ('monitoring_water','monitoring_rainfall','pps') or exists(
        select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=n.area_name))
    on conflict(notification_id,push_device_id) do nothing;
  return event_id;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.enqueue_sos_ai(uuid,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='83c7b7cd5196365171f350356c8f8e5e' then execute $definition$CREATE OR REPLACE FUNCTION public.enqueue_sos_ai(p_reference uuid, p_evidence_bundle jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
 select * into r from public.citizen_sos_requests where sos_id=p_reference for update;
 if r.sos_id is null or coalesce(r.original_report_data->>'description','') not like 'TEST ONLY%' then
  raise exception 'Local pilot requires an explicitly labelled synthetic report.' using errcode='22023';
 end if;
 if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
  or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
  or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
  or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
  raise exception 'Invalid evidence snapshot.' using errcode='22023';
 end if;
 select * into strict v from public.sos_ai_input_versions where sos_id=p_reference;
 insert into public.sos_ai_jobs(sos_id,input_version,original_report_hash,report_data,evidence_bundle)
 values(p_reference,v.input_version,v.original_report_hash,jsonb_build_object(
  'description',r.original_report_data->>'description','emergency',r.original_report_data->'emergency',
  'water_level',r.original_report_data->'waterLevel','reported_urgency',r.original_report_data->'reportedUrgency',
  'people',r.original_report_data->'people','extra_help',coalesce(r.original_report_data->'extraHelp','[]'::jsonb)),p_evidence_bundle)
 on conflict(sos_id,input_version) do nothing returning job_id into job;
 if job is null then select job_id into strict job from public.sos_ai_jobs
  where sos_id=p_reference and input_version=v.input_version; end if;
 return job;
end $function$
$definition$; elsif source_hash='32fc490bc1568d2f65d40d77db0efa04' then execute $definition$CREATE OR REPLACE FUNCTION public.enqueue_sos_ai(p_reference uuid, p_evidence_bundle jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
 select * into r from public.citizen_sos_requests where sos_id=p_reference for update;
 if r.sos_id is null or coalesce(r.original_report_data->>'description','') not like 'TEST ONLY%' then
  raise exception 'Local pilot requires an explicitly labelled synthetic report.' using errcode='22023';
 end if;
 if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
  or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
  or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
  or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
  raise exception 'Invalid evidence snapshot.' using errcode='22023';
 end if;
 select * into strict v from public.sos_ai_input_versions where sos_id=p_reference;
 insert into public.sos_ai_jobs(sos_id,input_version,original_report_hash,report_data,evidence_bundle)
 values(p_reference,v.input_version,v.original_report_hash,jsonb_build_object(
  'description',r.original_report_data->>'description','emergency',r.original_report_data->'emergency',
  'water_level',r.original_report_data->'waterLevel','reported_urgency',r.original_report_data->'reportedUrgency',
  'people',r.original_report_data->'people','extra_help',coalesce(r.original_report_data->'extraHelp','[]'::jsonb)),p_evidence_bundle)
 on conflict(sos_id,input_version) do nothing returning job_id into job;
 if job is null then select job_id into strict job from public.sos_ai_jobs
  where sos_id=p_reference and input_version=v.input_version; end if;
 return job;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.fail_sos_ai_job(uuid,uuid,text,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='e9abda4c6a149b1fad47cfc3f2f27e0b' then execute $definition$CREATE OR REPLACE FUNCTION public.fail_sos_ai_job(p_job_id uuid, p_lease_token uuid, p_error_code text, p_retryable boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_error_code is null or p_error_code not in ('provider_unavailable','provider_timeout','service_unavailable','invalid_output','invalid_input','configuration_missing','authentication_failed','provider_refused','provider_truncated','result_uncertain') then
  raise exception 'Unsupported safe error code.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set job_status=case when coalesce(p_retryable,false) and p_error_code='provider_unavailable' and processing_attempt_count<2 then 'queued' else 'failed' end,
  error_code=p_error_code,lease_expires_at=null,updated_at=clock_timestamp()
  where job_id=p_job_id and lease_token=p_lease_token and job_status='processing' and lease_expires_at>clock_timestamp();
 if not found then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
end $function$
$definition$; elsif source_hash='f764c81f73d2ad08a77adcd74ed2e573' then execute $definition$CREATE OR REPLACE FUNCTION public.fail_sos_ai_job(p_job_id uuid, p_lease_token uuid, p_error_code text, p_retryable boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_error_code is null or p_error_code not in ('provider_unavailable','provider_timeout','service_unavailable','invalid_output','invalid_input','configuration_missing','authentication_failed','provider_refused','provider_truncated','result_uncertain') then
  raise exception 'Unsupported safe error code.' using errcode='22023';
 end if;
 update public.sos_ai_jobs set job_status=case when coalesce(p_retryable,false) and p_error_code='provider_unavailable' and processing_attempt_count<2 then 'queued' else 'failed' end,
  error_code=p_error_code,lease_expires_at=null,updated_at=clock_timestamp()
  where job_id=p_job_id and lease_token=p_lease_token and job_status='processing' and lease_expires_at>clock_timestamp();
 if not found then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.finish_sos_ai_job(uuid,uuid,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='c8a78b8a8680ebd6354d6ecf7880982f' then execute $definition$CREATE OR REPLACE FUNCTION public.finish_sos_ai_job(p_job_id uuid, p_lease_token uuid, p_result jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype; a public.sos_ai_assessments%rowtype;
 key text; item jsonb; cited text; known text[]; bundle jsonb;
begin
 -- Match lock order of original updates/enqueue: report first, then job.
 perform 1 from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_jobs where job_id=p_job_id) for update;
 select * into j from public.sos_ai_jobs where job_id=p_job_id for update;
 select * into v from public.sos_ai_input_versions where sos_id=j.sos_id;
 if j.job_id is null or j.lease_token is distinct from p_lease_token or j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
  raise exception 'Job changed or lease unavailable.' using errcode='PT409';
 end if;
 select * into a from public.sos_ai_assessments where job_id=j.job_id;
 if a.assessment_id is not null then
  if a.assessment_data is distinct from p_result then raise exception 'Saved result is immutable.' using errcode='PT409'; end if;
  return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id);
 end if;
 if j.job_status<>'processing' or j.lease_expires_at<=clock_timestamp() then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
 if jsonb_typeof(p_result) is distinct from 'object' or octet_length(p_result::text)>65536
  or jsonb_typeof(p_result->'assessment') is distinct from 'object'
  or jsonb_typeof(p_result->'provenance') is distinct from 'object'
  or p_result->'provenance'->>'provider' is distinct from 'openai'
  or p_result->'provenance'->>'schema_version' is distinct from '1'
  or p_result->'provenance'->>'prompt_version' is distinct from j.prompt_version
  or coalesce(p_result->'provenance'->>'input_hash','') !~ '^[a-f0-9]{64}$'
  or p_result->'evidence_bundle' is distinct from j.evidence_bundle
  or jsonb_typeof(p_result->'assessment'->'summary') is distinct from 'string' then
  raise exception 'Invalid validated analysis envelope.' using errcode='22023';
 end if;
 foreach key in array array['reported_facts','conflicts','unknowns','clarification_questions','context_assessment','resource_recommendations','limitations'] loop
  if jsonb_typeof(p_result->'assessment'->key) is distinct from 'array' or jsonb_array_length(p_result->'assessment'->key)>50 then
   raise exception 'Invalid analysis arrays.' using errcode='22023'; end if;
 end loop;
 known := array['report:description','report:emergency','report:water_level','report:reported_urgency','report:people','report:extra_help'];
 select known || coalesce(array_agg(e->>'id'),'{}'::text[]) into known from jsonb_array_elements(j.evidence_bundle->'items') e;
 foreach key in array array['reported_facts','conflicts','context_assessment','resource_recommendations'] loop
  for item in select value from jsonb_array_elements(p_result->'assessment'->key) loop
   if jsonb_typeof(item->'evidence_ids') is distinct from 'array' or jsonb_array_length(item->'evidence_ids')=0 then
    raise exception 'Analysis must cite supplied evidence.' using errcode='22023'; end if;
   for cited in select jsonb_array_elements_text(item->'evidence_ids') loop
    if not (cited=any(known)) then raise exception 'Unknown evidence reference.' using errcode='22023'; end if;
   end loop;
   if item ? 'excerpts' then
    if jsonb_typeof(item->'excerpts') is distinct from 'array' then raise exception 'Invalid excerpts.' using errcode='22023'; end if;
    for cited in select jsonb_array_elements_text(item->'excerpts') loop
     if length(cited)=0 or position(cited in (j.report_data->>'description'))=0 then raise exception 'Excerpt not supplied by report.' using errcode='22023'; end if;
    end loop;
   end if;
  end loop;
 end loop;
 insert into public.sos_ai_assessments(job_id,sos_id,input_version,assessment_data)
  values(j.job_id,j.sos_id,j.input_version,p_result) returning * into a;
 update public.sos_ai_jobs set job_status='succeeded',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
 return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id);
end $function$
$definition$; elsif source_hash='6a2137d144a2c7fe9e838ac52cc462e3' then execute $definition$CREATE OR REPLACE FUNCTION public.finish_sos_ai_job(p_job_id uuid, p_lease_token uuid, p_result jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype; a public.sos_ai_assessments%rowtype;
 key text; item jsonb; cited text; known text[]; bundle jsonb;
begin
 -- Match lock order of original updates/enqueue: report first, then job.
 perform 1 from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_jobs where job_id=p_job_id) for update;
 select * into j from public.sos_ai_jobs where job_id=p_job_id for update;
 select * into v from public.sos_ai_input_versions where sos_id=j.sos_id;
 if j.job_id is null or j.lease_token is distinct from p_lease_token or j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
  raise exception 'Job changed or lease unavailable.' using errcode='PT409';
 end if;
 select * into a from public.sos_ai_assessments where job_id=j.job_id;
 if a.assessment_id is not null then
  if a.assessment_data is distinct from p_result then raise exception 'Saved result is immutable.' using errcode='PT409'; end if;
  return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id);
 end if;
 if j.job_status<>'processing' or j.lease_expires_at<=clock_timestamp() then raise exception 'Job lease unavailable.' using errcode='PT409'; end if;
 if jsonb_typeof(p_result) is distinct from 'object' or octet_length(p_result::text)>65536
  or jsonb_typeof(p_result->'assessment') is distinct from 'object'
  or jsonb_typeof(p_result->'provenance') is distinct from 'object'
  or p_result->'provenance'->>'provider' is distinct from 'openai'
  or p_result->'provenance'->>'schema_version' is distinct from '1'
  or p_result->'provenance'->>'prompt_version' is distinct from j.prompt_version
  or coalesce(p_result->'provenance'->>'input_hash','') !~ '^[a-f0-9]{64}$'
  or p_result->'evidence_bundle' is distinct from j.evidence_bundle
  or jsonb_typeof(p_result->'assessment'->'summary') is distinct from 'string' then
  raise exception 'Invalid validated analysis envelope.' using errcode='22023';
 end if;
 foreach key in array array['reported_facts','conflicts','unknowns','clarification_questions','context_assessment','resource_recommendations','limitations'] loop
  if jsonb_typeof(p_result->'assessment'->key) is distinct from 'array' or jsonb_array_length(p_result->'assessment'->key)>50 then
   raise exception 'Invalid analysis arrays.' using errcode='22023'; end if;
 end loop;
 known := array['report:description','report:emergency','report:water_level','report:reported_urgency','report:people','report:extra_help'];
 select known || coalesce(array_agg(e->>'id'),'{}'::text[]) into known from jsonb_array_elements(j.evidence_bundle->'items') e;
 foreach key in array array['reported_facts','conflicts','context_assessment','resource_recommendations'] loop
  for item in select value from jsonb_array_elements(p_result->'assessment'->key) loop
   if jsonb_typeof(item->'evidence_ids') is distinct from 'array' or jsonb_array_length(item->'evidence_ids')=0 then
    raise exception 'Analysis must cite supplied evidence.' using errcode='22023'; end if;
   for cited in select jsonb_array_elements_text(item->'evidence_ids') loop
    if not (cited=any(known)) then raise exception 'Unknown evidence reference.' using errcode='22023'; end if;
   end loop;
   if item ? 'excerpts' then
    if jsonb_typeof(item->'excerpts') is distinct from 'array' then raise exception 'Invalid excerpts.' using errcode='22023'; end if;
    for cited in select jsonb_array_elements_text(item->'excerpts') loop
     if length(cited)=0 or position(cited in (j.report_data->>'description'))=0 then raise exception 'Excerpt not supplied by report.' using errcode='22023'; end if;
    end loop;
   end if;
  end loop;
 end loop;
 insert into public.sos_ai_assessments(job_id,sos_id,input_version,assessment_data)
  values(j.job_id,j.sos_id,j.input_version,p_result) returning * into a;
 update public.sos_ai_jobs set job_status='succeeded',lease_expires_at=null,updated_at=clock_timestamp() where job_id=j.job_id;
 return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_admin_monitoring_state(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0d4f3d4478ab1d1e1618d03e849ec7b5' then execute $definition$CREATE OR REPLACE FUNCTION public.get_admin_monitoring_state(p_uid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not public.firebase_owner(p_uid) or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 return jsonb_build_object('published',(select coalesce(jsonb_agg(jsonb_build_object('kind',source_type,'payload',snapshot_data,'revision',snapshot_revision,'publishedAt',published_at) order by source_type),'[]'::jsonb) from public.monitoring_published_snapshots),
 'drafts',(select coalesce(jsonb_agg(jsonb_build_object('id',snapshot_draft_id,'kind',source_type,'payload',snapshot_data,'report',validation_report_data,'preparedAt',prepared_at,'baseRevision',base_revision) order by prepared_at desc),'[]'::jsonb) from (select * from public.monitoring_snapshot_drafts where owner_firebase_uid=p_uid and published_revision is null and prepared_at>now()-interval '30 minutes' order by prepared_at desc limit 20) d));
end $function$
$definition$; elsif source_hash='50086aa92e160c334f1fd8414ec85114' then execute $definition$CREATE OR REPLACE FUNCTION public.get_admin_monitoring_state(p_uid text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not public.firebase_owner(p_uid) or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 return jsonb_build_object('published',(select coalesce(jsonb_agg(jsonb_build_object('kind',source_type,'payload',snapshot_data,'revision',snapshot_revision,'publishedAt',published_at) order by source_type),'[]'::jsonb) from public.monitoring_published_snapshots),
 'drafts',(select coalesce(jsonb_agg(jsonb_build_object('id',snapshot_draft_id,'kind',source_type,'payload',snapshot_data,'report',validation_report_data,'preparedAt',prepared_at,'baseRevision',base_revision) order by prepared_at desc),'[]'::jsonb) from (select * from public.monitoring_snapshot_drafts where owner_firebase_uid=p_uid and published_revision is null and prepared_at>now()-interval '30 minutes' order by prepared_at desc limit 20) d));
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_area_ai_briefing(text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='8fc20d8fe20cd401297ac0e6d49cec55' then execute $definition$CREATE OR REPLACE FUNCTION public.get_area_ai_briefing(p_area_id text, p_audience text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.area_ai_briefings%rowtype; actor text:=auth.jwt()->>'sub';
begin
 if p_audience='admin' then
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 elsif p_audience='volunteer' then
  if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved') then raise exception 'Approved Volunteer access required.' using errcode='42501'; end if;
 else raise exception 'Choose a briefing audience.' using errcode='22023'; end if;
 if p_area_id is null or length(p_area_id) not between 1 and 100 then raise exception 'Choose an area.' using errcode='22023'; end if;
 select * into a from public.area_ai_briefings where area_id=p_area_id and audience_role=p_audience order by generated_at desc limit 1;
 if a.briefing_id is null then return jsonb_build_object('state','unavailable','area_id',p_area_id,'area_label',p_area_id,'audience',p_audience,'generated_at',null,'input_window',null,'counts','{}'::jsonb,'summary',null,'outstanding_needs','[]'::jsonb,'monitoring_context','[]'::jsonb,'limitations',jsonb_build_array('No locally generated briefing is available.'),'evidence_stale',false); end if;
 return jsonb_build_object('state','succeeded','area_id',a.area_id,'area_label',a.area_label,'audience',a.audience_role,
  'generated_at',a.generated_at,'input_window',a.briefing_data->'input_window','counts',a.briefing_data->'counts',
  'summary',a.briefing_data->'summary','outstanding_needs',a.briefing_data->'outstanding_needs','monitoring_context',a.briefing_data->'monitoring_context',
  'limitations',a.briefing_data->'limitations','evidence_stale',a.valid_until<=now());
end $function$
$definition$; elsif source_hash='60b6f9f8e33ad60e149c52b48d821aa3' then execute $definition$CREATE OR REPLACE FUNCTION public.get_area_ai_briefing(p_area_id text, p_audience text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.area_ai_briefings%rowtype; actor text:=auth.jwt()->>'sub';
begin
 if p_audience='admin' then
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 elsif p_audience='volunteer' then
  if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved') then raise exception 'Approved Volunteer access required.' using errcode='42501'; end if;
 else raise exception 'Choose a briefing audience.' using errcode='22023'; end if;
 if p_area_id is null or length(p_area_id) not between 1 and 100 then raise exception 'Choose an area.' using errcode='22023'; end if;
 select * into a from public.area_ai_briefings where area_id=p_area_id and audience_role=p_audience order by generated_at desc limit 1;
 if a.briefing_id is null then return jsonb_build_object('state','unavailable','area_id',p_area_id,'area_label',p_area_id,'audience',p_audience,'generated_at',null,'input_window',null,'counts','{}'::jsonb,'summary',null,'outstanding_needs','[]'::jsonb,'monitoring_context','[]'::jsonb,'limitations',jsonb_build_array('No locally generated briefing is available.'),'evidence_stale',false); end if;
 return jsonb_build_object('state','succeeded','area_id',a.area_id,'area_label',a.area_label,'audience',a.audience_role,
  'generated_at',a.generated_at,'input_window',a.briefing_data->'input_window','counts',a.briefing_data->'counts',
  'summary',a.briefing_data->'summary','outstanding_needs',a.briefing_data->'outstanding_needs','monitoring_context',a.briefing_data->'monitoring_context',
  'limitations',a.briefing_data->'limitations','evidence_stale',a.valid_until<=now());
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_mission_ai_resources(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='9197f2e931398a8f1d81554d109322f0' then execute $definition$CREATE OR REPLACE FUNCTION public.get_mission_ai_resources(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor text:=auth.jwt()->>'sub'; a public.sos_ai_assessments%rowtype; reviewed timestamptz;
begin
 if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved')
  or not exists(select 1 from public.sos_mission_assignments m join public.citizen_sos_requests r on r.sos_id=m.sos_id
   where m.sos_id=p_reference and m.volunteer_firebase_uid=actor and r.sos_status in ('assigned','en_route','assistance_in_progress','completed')) then
  raise exception 'Assigned approved Volunteer access required.' using errcode='42501'; end if;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.sos_id=a1.sos_id and v.input_version=a1.input_version
  join public.sos_ai_resource_reviews rr on rr.assessment_id=a1.assessment_id where a1.sos_id=p_reference order by a1.created_at desc limit 1;
 if a.assessment_id is null then return jsonb_build_object('state','unavailable','assessment_id',null,'resources','[]'::jsonb,'reviewed_at',null,'generated_at',null,'limitations','[]'::jsonb,'evidence_stale',false); end if;
 select reviewed_at into reviewed from public.sos_ai_resource_reviews where assessment_id=a.assessment_id;
 return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id,'resources',a.assessment_data->'assessment'->'resource_recommendations',
  'reviewed_at',reviewed,'generated_at',a.assessment_data->'provenance'->'generated_at','limitations',a.assessment_data->'assessment'->'limitations',
  'evidence_stale',public.sos_ai_evidence_stale(a.assessment_data->'evidence_bundle'));
end $function$
$definition$; elsif source_hash='16f94eb5a8705ae8e3d2f5cba2f077c6' then execute $definition$CREATE OR REPLACE FUNCTION public.get_mission_ai_resources(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare actor text:=auth.jwt()->>'sub'; a public.sos_ai_assessments%rowtype; reviewed timestamptz;
begin
 if not public.firebase_owner(actor) or not exists(select 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved')
  or not exists(select 1 from public.sos_mission_assignments m join public.citizen_sos_requests r on r.sos_id=m.sos_id
   where m.sos_id=p_reference and m.volunteer_firebase_uid=actor and r.sos_status in ('assigned','en_route','assistance_in_progress','completed')) then
  raise exception 'Assigned approved Volunteer access required.' using errcode='42501'; end if;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.sos_id=a1.sos_id and v.input_version=a1.input_version
  join public.sos_ai_resource_reviews rr on rr.assessment_id=a1.assessment_id where a1.sos_id=p_reference order by a1.created_at desc limit 1;
 if a.assessment_id is null then return jsonb_build_object('state','unavailable','assessment_id',null,'resources','[]'::jsonb,'reviewed_at',null,'generated_at',null,'limitations','[]'::jsonb,'evidence_stale',false); end if;
 select reviewed_at into reviewed from public.sos_ai_resource_reviews where assessment_id=a.assessment_id;
 return jsonb_build_object('state','succeeded','assessment_id',a.assessment_id,'resources',a.assessment_data->'assessment'->'resource_recommendations',
  'reviewed_at',reviewed,'generated_at',a.assessment_data->'provenance'->'generated_at','limitations',a.assessment_data->'assessment'->'limitations',
  'evidence_stale',public.sos_ai_evidence_stale(a.assessment_data->'evidence_bundle'));
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_mission_chat_questions(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4a94935d9a152fb18e1ab044baeceb7d' then execute $definition$CREATE OR REPLACE FUNCTION public.get_mission_chat_questions(p_reference uuid)
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  context jsonb := public.sos_communication_context(p_reference);
  question constant text := 'How many people need help right now?';
begin
  if context->>'actorRole' is distinct from 'volunteer'
     or (context->>'canSend')::boolean is distinct from true then
    raise exception 'Active assigned Volunteer access required.' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.sos_id=v.sos_id and j.input_version=v.input_version
      and j.original_report_hash=v.original_report_hash and j.job_status='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.job_id and a.sos_id=v.sos_id and a.input_version=v.input_version
    cross join lateral jsonb_array_elements(a.assessment_data#>'{assessment,conflicts}') c
    where v.sos_id=p_reference and c->>'field'='people' and c->'evidence_ids' ? 'report:description'
  ) and not exists (
    select 1 from public.sos_messages where sos_id=p_reference and sender_role='volunteer' and message_text=question
  ) then
    return array[question];
  end if;
  return '{}'::text[];
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_monitoring_snapshot(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='1c6f2ae64a4584b29b35fefb9fd95b30' then execute $definition$CREATE OR REPLACE FUNCTION public.get_monitoring_snapshot(p_kind text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_kind is null or p_kind not in ('water','rainfall','pps') then raise exception 'Invalid monitoring kind.' using errcode='22023'; end if;
 return (select jsonb_build_object('kind',source_type,'payload',snapshot_data,'revision',snapshot_revision,'publishedAt',published_at) from public.monitoring_published_snapshots where source_type=p_kind);
end $function$
$definition$; elsif source_hash='7f9516d4aa12fd3823b80ceb340f46e4' then execute $definition$CREATE OR REPLACE FUNCTION public.get_monitoring_snapshot(p_kind text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if p_kind is null or p_kind not in ('water','rainfall','pps') then raise exception 'Invalid monitoring kind.' using errcode='22023'; end if;
 return (select jsonb_build_object('kind',source_type,'payload',snapshot_data,'revision',snapshot_revision,'publishedAt',published_at) from public.monitoring_published_snapshots where source_type=p_kind);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_monitoring_snapshot_versions()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='34fc0c4702d6c50bf921abbfb9036213' then execute $definition$CREATE OR REPLACE FUNCTION public.get_monitoring_snapshot_versions()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('kind',source_type,'revision',snapshot_revision,'publishedAt',published_at) order by source_type),'[]'::jsonb) from public.monitoring_published_snapshots;
$function$
$definition$; elsif source_hash='195b0fc3e86e2db669a0210be879b618' then execute $definition$CREATE OR REPLACE FUNCTION public.get_monitoring_snapshot_versions()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('kind',source_type,'revision',snapshot_revision,'publishedAt',published_at) order by source_type),'[]'::jsonb) from public.monitoring_published_snapshots;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.get_sos_ai_assessment(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='3d4a1f5f84f8a115ee505ec971a61a64' then execute $definition$CREATE OR REPLACE FUNCTION public.get_sos_ai_assessment(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype; a public.sos_ai_assessments%rowtype; v integer;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 select input_version into v from public.sos_ai_input_versions where sos_id=p_reference;
 select * into j from public.sos_ai_jobs where sos_id=p_reference and input_version=v order by created_at desc limit 1;
 if j.job_id is null then return jsonb_build_object('state','unavailable','input_version',v,'assessment_id',null,'assessment',null,'provenance',null,'evidence_bundle',null,'resources_reviewed',false,'evidence_stale',false,'error_code','not_processed'); end if;
 select * into a from public.sos_ai_assessments where job_id=j.job_id;
 return jsonb_build_object('state',j.job_status,'input_version',j.input_version,'assessment_id',a.assessment_id,
  'assessment',a.assessment_data->'assessment','provenance',a.assessment_data->'provenance','evidence_bundle',j.evidence_bundle,
  'resources_reviewed',exists(select 1 from public.sos_ai_resource_reviews where assessment_id=a.assessment_id),
  'evidence_stale',public.sos_ai_evidence_stale(j.evidence_bundle),'error_code',j.error_code);
end $function$
$definition$; elsif source_hash='6cc82cb6b11f15f521a76ab956ca6a03' then execute $definition$CREATE OR REPLACE FUNCTION public.get_sos_ai_assessment(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare j public.sos_ai_jobs%rowtype; a public.sos_ai_assessments%rowtype; v integer;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 select input_version into v from public.sos_ai_input_versions where sos_id=p_reference;
 select * into j from public.sos_ai_jobs where sos_id=p_reference and input_version=v order by created_at desc limit 1;
 if j.job_id is null then return jsonb_build_object('state','unavailable','input_version',v,'assessment_id',null,'assessment',null,'provenance',null,'evidence_bundle',null,'resources_reviewed',false,'evidence_stale',false,'error_code','not_processed'); end if;
 select * into a from public.sos_ai_assessments where job_id=j.job_id;
 return jsonb_build_object('state',j.job_status,'input_version',j.input_version,'assessment_id',a.assessment_id,
  'assessment',a.assessment_data->'assessment','provenance',a.assessment_data->'provenance','evidence_bundle',j.evidence_bundle,
  'resources_reviewed',exists(select 1 from public.sos_ai_resource_reviews where assessment_id=a.assessment_id),
  'evidence_stale',public.sos_ai_evidence_stale(j.evidence_bundle),'error_code',j.error_code);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.guard_local_weather_delivery()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='a71fc90ced1dba7ff82663a03246ea7a' then execute $definition$CREATE OR REPLACE FUNCTION public.guard_local_weather_delivery()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;begin
 select * into e from public.app_notification_events where notification_id=new.notification_id;
 if e.notification_type not in ('flood_risk','rain_forecast') then return new;end if;
 select * into d from public.citizen_push_devices where push_device_id=new.push_device_id;
 if e.notification_details->>'pushEligible'='false' or d.subscriber_firebase_uid is distinct from e.recipient_firebase_uid or not public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) or not exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=e.area_name) then return null;end if;return new;end $function$
$definition$; elsif source_hash='49f5f15b95ae5d9ee07ee480e14983d5' then execute $definition$CREATE OR REPLACE FUNCTION public.guard_local_weather_delivery()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;d public.citizen_push_devices%rowtype;begin
 select * into e from public.app_notification_events where notification_id=new.notification_id;
 if e.notification_type not in ('flood_risk','rain_forecast') then return new;end if;
 select * into d from public.citizen_push_devices where push_device_id=new.push_device_id;
 if e.notification_details->>'pushEligible'='false' or d.subscriber_firebase_uid is distinct from e.recipient_firebase_uid or not public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) or not exists(select 1 from public.citizen_weather_push_preferences p where p.push_device_id=d.push_device_id and p.area_name=e.area_name) then return null;end if;return new;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.ingest_monitoring_pps(jsonb,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='8e751c2a0d21d75d2e563c53ad88d03c' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_pps(p_payload jsonb, p_complete boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare before_rows jsonb; candidates jsonb; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:pps-ingestion',0));
 select coalesce(jsonb_object_agg(shelter_id,episode_id::text),'{}') into before_rows from public.monitoring_pps_observations;
 perform public.ingest_monitoring_pps_stations(p_payload,p_complete);
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.shelter_id,'stationName',o.shelter_data->>'name','lat',o.shelter_data->'lat','lng',o.shelter_data->'lng',
 'severity',case when o.change_type='capacity' and o.event_occupancy_band=100 then 'danger' when o.change_type='capacity' and o.event_occupancy_band=80 then 'warning' else null end,
 'change',o.change_type,'band',o.event_occupancy_band,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_pps_observations o where o.change_type is not null and (before_rows->>o.shelter_id is distinct from o.episode_id::text);
 n:=public.queue_monitoring_group_events('pps',md5(p_payload::text),candidates);
 return jsonb_build_object('notifications',n,'eventsCreated',n);
end $function$
$definition$; elsif source_hash='98a5359f17f274cc1fb9189c3f8f6e6d' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_pps(p_payload jsonb, p_complete boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare before_rows jsonb; candidates jsonb; n int;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:pps-ingestion',0));
 select coalesce(jsonb_object_agg(shelter_id,episode_id::text),'{}') into before_rows from public.monitoring_pps_observations;
 perform public.ingest_monitoring_pps_stations(p_payload,p_complete);
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.shelter_id,'stationName',o.shelter_data->>'name','lat',o.shelter_data->'lat','lng',o.shelter_data->'lng',
 'severity',case when o.change_type='capacity' and o.event_occupancy_band=100 then 'danger' when o.change_type='capacity' and o.event_occupancy_band=80 then 'warning' else null end,
 'change',o.change_type,'band',o.event_occupancy_band,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_pps_observations o where o.change_type is not null and (before_rows->>o.shelter_id is distinct from o.episode_id::text);
 n:=public.queue_monitoring_group_events('pps',md5(p_payload::text),candidates);
 return jsonb_build_object('notifications',n,'eventsCreated',n);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.ingest_monitoring_pps_stations(jsonb,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='b0aaaece7e63d6cf4bf78b5a95cac957' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_pps_stations(p_payload jsonb, p_complete boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare row jsonb; prior public.monitoring_pps_observations%rowtype; at_time timestamptz; band integer; change text; event_band integer; episode uuid; notifications integer:=0; active boolean; occupancy numeric; region jsonb;
begin
 perform public.validate_monitoring_payload('pps',p_payload);
 for row in select value from jsonb_array_elements(p_payload->'shelters') loop
 at_time:=public.monitoring_row_time(row,'pps');
 if at_time is null or at_time>now() then continue; end if;
 select * into prior from public.monitoring_pps_observations where shelter_id=row->>'id' for update;
 if prior.shelter_id is not null and at_time<=prior.observed_at then continue; end if;
 active:=(row->>'active')::boolean; occupancy:=(row->>'occupancyPercent')::numeric;
 band:=case when occupancy is null then null when occupancy>=100 then 100 when occupancy>=80 then 80 when occupancy>=50 then 50 else 0 end;
 change:=null; event_band:=null; episode:=gen_random_uuid();
 if active and (prior.shelter_id is null or not prior.is_active) then
 if band>=50 then change:='capacity'; event_band:=band; else change:='opened'; end if;
 elsif not active and prior.is_active then change:='closed';
 elsif active and band>coalesce(prior.occupancy_band,0) then change:='capacity'; event_band:=band;
 elsif active=prior.is_active and band=prior.occupancy_band then change:=prior.change_type; event_band:=prior.event_occupancy_band; episode:=prior.episode_id;
 end if;
 insert into public.monitoring_pps_observations(shelter_id,shelter_data,observed_at,is_active,occupancy_band,change_type,event_occupancy_band,episode_id)
 values(row->>'id',row,at_time,active,coalesce(band,prior.occupancy_band),change,event_band,episode)
 on conflict(shelter_id) do update set shelter_data=excluded.shelter_data,observed_at=excluded.observed_at,is_active=excluded.is_active,occupancy_band=excluded.occupancy_band,change_type=excluded.change_type,event_occupancy_band=excluded.event_occupancy_band,episode_id=excluded.episode_id;
 notifications:=notifications+public.queue_monitoring_pps_events(row->>'id');
 end loop;
 if p_complete is true then
 for prior in select * from public.monitoring_pps_observations o where o.is_active and not exists(select 1 from jsonb_array_elements(p_payload->'shelters') r where r->>'id'=o.shelter_id) for update loop
 select r into region from jsonb_array_elements(p_payload->'regions') r where r->>'state'=prior.shelter_data->>'state';
 at_time:=public.monitoring_row_time(region,'pps');
 -- Completeness is service-asserted; closure additionally needs a newer, fresh
 -- timestamp from the relevant official regional list, never the fetch clock.
 if at_time is null or at_time>now() or at_time<=now()-interval '30 minutes' or at_time<=prior.observed_at then continue; end if;
 update public.monitoring_pps_observations set is_active=false,observed_at=at_time,change_type='closed',event_occupancy_band=null,episode_id=gen_random_uuid(),shelter_data=jsonb_set(shelter_data,'{active}','false') where shelter_id=prior.shelter_id;
 notifications:=notifications+public.queue_monitoring_pps_events(prior.shelter_id);
 end loop;
 end if;
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where e.notification_id=q.notification_id and e.notification_type='pps' and q.delivered_at is null and not public.monitoring_app_notification_is_current(e.notification_id);
 return jsonb_build_object('notifications',notifications);
end $function$
$definition$; elsif source_hash='e49fd9e1736a934f4fcbd8e19cd78e0d' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_pps_stations(p_payload jsonb, p_complete boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare row jsonb; prior public.monitoring_pps_observations%rowtype; at_time timestamptz; band integer; change text; event_band integer; episode uuid; notifications integer:=0; active boolean; occupancy numeric; region jsonb;
begin
 perform public.validate_monitoring_payload('pps',p_payload);
 for row in select value from jsonb_array_elements(p_payload->'shelters') loop
 at_time:=public.monitoring_row_time(row,'pps');
 if at_time is null or at_time>now() then continue; end if;
 select * into prior from public.monitoring_pps_observations where shelter_id=row->>'id' for update;
 if prior.shelter_id is not null and at_time<=prior.observed_at then continue; end if;
 active:=(row->>'active')::boolean; occupancy:=(row->>'occupancyPercent')::numeric;
 band:=case when occupancy is null then null when occupancy>=100 then 100 when occupancy>=80 then 80 when occupancy>=50 then 50 else 0 end;
 change:=null; event_band:=null; episode:=gen_random_uuid();
 if active and (prior.shelter_id is null or not prior.is_active) then
 if band>=50 then change:='capacity'; event_band:=band; else change:='opened'; end if;
 elsif not active and prior.is_active then change:='closed';
 elsif active and band>coalesce(prior.occupancy_band,0) then change:='capacity'; event_band:=band;
 elsif active=prior.is_active and band=prior.occupancy_band then change:=prior.change_type; event_band:=prior.event_occupancy_band; episode:=prior.episode_id;
 end if;
 insert into public.monitoring_pps_observations(shelter_id,shelter_data,observed_at,is_active,occupancy_band,change_type,event_occupancy_band,episode_id)
 values(row->>'id',row,at_time,active,coalesce(band,prior.occupancy_band),change,event_band,episode)
 on conflict(shelter_id) do update set shelter_data=excluded.shelter_data,observed_at=excluded.observed_at,is_active=excluded.is_active,occupancy_band=excluded.occupancy_band,change_type=excluded.change_type,event_occupancy_band=excluded.event_occupancy_band,episode_id=excluded.episode_id;
 notifications:=notifications+public.queue_monitoring_pps_events(row->>'id');
 end loop;
 if p_complete is true then
 for prior in select * from public.monitoring_pps_observations o where o.is_active and not exists(select 1 from jsonb_array_elements(p_payload->'shelters') r where r->>'id'=o.shelter_id) for update loop
 select r into region from jsonb_array_elements(p_payload->'regions') r where r->>'state'=prior.shelter_data->>'state';
 at_time:=public.monitoring_row_time(region,'pps');
 -- Completeness is service-asserted; closure additionally needs a newer, fresh
 -- timestamp from the relevant official regional list, never the fetch clock.
 if at_time is null or at_time>now() or at_time<=now()-interval '30 minutes' or at_time<=prior.observed_at then continue; end if;
 update public.monitoring_pps_observations set is_active=false,observed_at=at_time,change_type='closed',event_occupancy_band=null,episode_id=gen_random_uuid(),shelter_data=jsonb_set(shelter_data,'{active}','false') where shelter_id=prior.shelter_id;
 notifications:=notifications+public.queue_monitoring_pps_events(prior.shelter_id);
 end loop;
 end if;
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where e.notification_id=q.notification_id and e.notification_type='pps' and q.delivered_at is null and not public.monitoring_app_notification_is_current(e.notification_id);
 return jsonb_build_object('notifications',notifications);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.ingest_monitoring_snapshot_before_local_risk(text,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='1782730ebc0954cb5441eaf810e336ad' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_snapshot_before_local_risk(p_snapshot_id text, p_readings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare before_rows jsonb; prior_exists boolean; v_result jsonb; candidates jsonb; k text; n int:=0;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-ingestion',0));
 select exists(select 1 from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id) into prior_exists;
 select coalesce(jsonb_object_agg(station_id,jsonb_build_object('severity',severity,'observedAt',observed_at)),'{}') into before_rows from public.monitoring_station_observations;
 v_result:=public.ingest_monitoring_snapshot_stations(p_snapshot_id,p_readings);
 if prior_exists then return v_result; end if;
 for k in select distinct value->>'kind' from jsonb_array_elements(p_readings) loop
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,
 'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where c.observation_type=k and o.source_snapshot_id=p_snapshot_id and o.severity is not null
 and (not before_rows ? o.station_id or before_rows->o.station_id->>'severity' is null
 or (o.severity='danger' and before_rows->o.station_id->>'severity'='warning'));
 n:=n+public.queue_monitoring_group_events(k,p_snapshot_id,candidates);
 end loop;
 v_result:=v_result||jsonb_build_object('notifications',n,'eventsCreated',n);
 update public.monitoring_snapshot_ingestions set ingestion_result_data=v_result where snapshot_id=p_snapshot_id;
 return v_result;
end $function$
$definition$; elsif source_hash='ca9bf02fede067f2511a46241d22aea8' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_snapshot_before_local_risk(p_snapshot_id text, p_readings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare before_rows jsonb; prior_exists boolean; v_result jsonb; candidates jsonb; k text; n int:=0;
begin
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-ingestion',0));
 select exists(select 1 from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id) into prior_exists;
 select coalesce(jsonb_object_agg(station_id,jsonb_build_object('severity',severity,'observedAt',observed_at)),'{}') into before_rows from public.monitoring_station_observations;
 v_result:=public.ingest_monitoring_snapshot_stations(p_snapshot_id,p_readings);
 if prior_exists then return v_result; end if;
 for k in select distinct value->>'kind' from jsonb_array_elements(p_readings) loop
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,
 'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates
 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where c.observation_type=k and o.source_snapshot_id=p_snapshot_id and o.severity is not null
 and (not before_rows ? o.station_id or before_rows->o.station_id->>'severity' is null
 or (o.severity='danger' and before_rows->o.station_id->>'severity'='warning'));
 n:=n+public.queue_monitoring_group_events(k,p_snapshot_id,candidates);
 end loop;
 v_result:=v_result||jsonb_build_object('notifications',n,'eventsCreated',n);
 update public.monitoring_snapshot_ingestions set ingestion_result_data=v_result where snapshot_id=p_snapshot_id;
 return v_result;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.ingest_monitoring_snapshot_stations(text,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='e684f924cc0e0773e729aadc492d8664' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_snapshot_stations(p_snapshot_id text, p_readings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
<<ingest>>
declare
  item jsonb;
  station public.monitoring_station_catalogue%rowtype;
  previous public.monitoring_station_observations%rowtype;
  prior_snapshot public.monitoring_snapshot_ingestions%rowtype;
  observed_at timestamptz;
  measured double precision;
  thresholds jsonb;
  alert_m double precision; warning_m double precision; danger_m double precision;
  severity text; episode_id uuid;
  accepted integer:=0; ignored integer:=0; notifications integer:=0;
  payload_hash text;
  result jsonb;
begin
  if p_snapshot_id is null or p_snapshot_id<>btrim(p_snapshot_id) or char_length(p_snapshot_id) not between 1 and 200
    or jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400
    or octet_length(p_readings::text)>262144 then
    raise exception 'Invalid monitoring snapshot.' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('rescuflow:monitoring-ingestion',0));
  payload_hash:=md5(p_readings::text);
  select * into prior_snapshot from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id;
  if found then
    if prior_snapshot.payload_hash is distinct from payload_hash then
      raise exception 'Snapshot ID already has different observations.' using errcode='PT409';
    end if;
    return prior_snapshot.ingestion_result_data;
  end if;
  if exists(select 1 from jsonb_array_elements(p_readings) v group by v->>'stationId' having count(*)>1) then
    raise exception 'Duplicate station in monitoring snapshot.' using errcode='22023';
  end if;
  for item in select v from jsonb_array_elements(p_readings) v order by v->>'stationId'
  loop
    if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'stationId') is distinct from 'string'
      or jsonb_typeof(item->'kind') is distinct from 'string' or jsonb_typeof(item->'stationName') is distinct from 'string'
      or jsonb_typeof(item->'lat') is distinct from 'number' or jsonb_typeof(item->'lng') is distinct from 'number'
      or exists(select 1 from jsonb_object_keys(item) k where k not in ('stationId','kind','stationName','lat','lng','value','observedAt','thresholds')) then
      raise exception 'Invalid monitoring record.' using errcode='22023';
    end if;
    select * into station from public.monitoring_station_catalogue where station_id=item->>'stationId';
    if not found or station.observation_type<>item->>'kind' or station.station_name<>item->>'stationName'
      or abs(station.latitude-(item->>'lat')::double precision)>0.000001
      or abs(station.longitude-(item->>'lng')::double precision)>0.000001 then
      raise exception 'Monitoring station identity mismatch.' using errcode='22023';
    end if;
    if jsonb_typeof(item->'value') is distinct from 'number' or jsonb_typeof(item->'observedAt') is distinct from 'string'
      or item->>'observedAt'!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}(:[0-9]{2})?)$' then
      ignored:=ignored+1; continue;
    end if;
    begin
      observed_at:=(item->>'observedAt')::timestamptz;
      measured:=(item->>'value')::double precision;
    exception when datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then
      ignored:=ignored+1; continue;
    end;
    if observed_at>now() or measured=-9999 or not (measured>'-Infinity'::double precision and measured<'Infinity'::double precision)
      or (station.observation_type='rainfall' and measured<0) then ignored:=ignored+1; continue; end if;
    thresholds:=null;
    if station.observation_type='water' then
      if jsonb_typeof(item->'thresholds') is distinct from 'object'
        or jsonb_typeof(item->'thresholds'->'alertM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'warningM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'dangerM') is distinct from 'number' then ignored:=ignored+1; continue; end if;
      begin
        alert_m:=(item->'thresholds'->>'alertM')::double precision;
        warning_m:=(item->'thresholds'->>'warningM')::double precision;
        danger_m:=(item->'thresholds'->>'dangerM')::double precision;
      exception when numeric_value_out_of_range then ignored:=ignored+1; continue; end;
      if not ('-Infinity'::double precision<alert_m and alert_m<warning_m and warning_m<danger_m and danger_m<'Infinity'::double precision) then
        ignored:=ignored+1; continue;
      end if;
      thresholds:=jsonb_build_object('alertM',alert_m,'warningM',warning_m,'dangerM',danger_m);
    end if;
    select * into previous from public.monitoring_station_observations o where o.station_id=station.station_id for update;
    if found then
      if observed_at<previous.observed_at then ignored:=ignored+1; continue; end if;
      if observed_at=previous.observed_at then
        if measured is distinct from previous.observation_value or thresholds is distinct from previous.thresholds then
          raise exception 'Conflicting observations for the same station time.' using errcode='PT409';
        end if;
        notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
        accepted:=accepted+1; continue;
      end if;
    end if;
    severity:=null;
    if observed_at>now()-interval '30 minutes' then
      if station.observation_type='water' then
        if measured>=danger_m then severity:='danger'; elsif measured>=warning_m then severity:='warning'; end if;
      else
        if measured>30 then severity:='danger'; elsif measured>=11 then severity:='warning'; end if;
      end if;
    end if;
    episode_id:=null;
    if severity is not null then
      episode_id:=case when previous.severity=severity and previous.episode_id is not null and previous.observed_at>now()-interval '30 minutes'
        then previous.episode_id else gen_random_uuid() end;
    end if;
    insert into public.monitoring_station_observations(station_id,observation_value,observed_at,thresholds,severity,episode_id,source_snapshot_id)
      values(station.station_id,measured,ingest.observed_at,ingest.thresholds,ingest.severity,ingest.episode_id,p_snapshot_id)
      on conflict on constraint monitoring_station_observations_pkey do update set observation_value=excluded.observation_value,observed_at=excluded.observed_at,thresholds=excluded.thresholds,
        severity=excluded.severity,episode_id=excluded.episode_id,source_snapshot_id=excluded.source_snapshot_id,updated_at=now();
    update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
      where d.notification_id=e.notification_id and d.delivered_at is null and e.notification_type in ('monitoring_water','monitoring_rainfall')
        and e.notification_details->>'stationId'=station.station_id and (episode_id is null or e.notification_details->>'episodeId' is distinct from episode_id::text);
    notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
    accepted:=accepted+1;
  end loop;
  result:=jsonb_build_object('snapshotId',p_snapshot_id,'accepted',accepted,'ignored',ignored,'notifications',notifications);
  insert into public.monitoring_snapshot_ingestions(snapshot_id,payload_hash,ingestion_result_data) values(p_snapshot_id,ingest.payload_hash,ingest.result);
  return result;
end;
$function$
$definition$; elsif source_hash='ac09c5e112858226fc17ecf690430bd6' then execute $definition$CREATE OR REPLACE FUNCTION public.ingest_monitoring_snapshot_stations(p_snapshot_id text, p_readings jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
<<ingest>>
declare
  item jsonb;
  station public.monitoring_station_catalogue%rowtype;
  previous public.monitoring_station_observations%rowtype;
  prior_snapshot public.monitoring_snapshot_ingestions%rowtype;
  observed_at timestamptz;
  measured double precision;
  thresholds jsonb;
  alert_m double precision; warning_m double precision; danger_m double precision;
  severity text; episode_id uuid;
  accepted integer:=0; ignored integer:=0; notifications integer:=0;
  payload_hash text;
  result jsonb;
begin
  if p_snapshot_id is null or p_snapshot_id<>btrim(p_snapshot_id) or char_length(p_snapshot_id) not between 1 and 200
    or jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400
    or octet_length(p_readings::text)>262144 then
    raise exception 'Invalid monitoring snapshot.' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('rescuflow:monitoring-ingestion',0));
  payload_hash:=md5(p_readings::text);
  select * into prior_snapshot from public.monitoring_snapshot_ingestions where snapshot_id=p_snapshot_id;
  if found then
    if prior_snapshot.payload_hash is distinct from payload_hash then
      raise exception 'Snapshot ID already has different observations.' using errcode='PT409';
    end if;
    return prior_snapshot.ingestion_result_data;
  end if;
  if exists(select 1 from jsonb_array_elements(p_readings) v group by v->>'stationId' having count(*)>1) then
    raise exception 'Duplicate station in monitoring snapshot.' using errcode='22023';
  end if;
  for item in select v from jsonb_array_elements(p_readings) v order by v->>'stationId'
  loop
    if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'stationId') is distinct from 'string'
      or jsonb_typeof(item->'kind') is distinct from 'string' or jsonb_typeof(item->'stationName') is distinct from 'string'
      or jsonb_typeof(item->'lat') is distinct from 'number' or jsonb_typeof(item->'lng') is distinct from 'number'
      or exists(select 1 from jsonb_object_keys(item) k where k not in ('stationId','kind','stationName','lat','lng','value','observedAt','thresholds')) then
      raise exception 'Invalid monitoring record.' using errcode='22023';
    end if;
    select * into station from public.monitoring_station_catalogue where station_id=item->>'stationId';
    if not found or station.observation_type<>item->>'kind' or station.station_name<>item->>'stationName'
      or abs(station.latitude-(item->>'lat')::double precision)>0.000001
      or abs(station.longitude-(item->>'lng')::double precision)>0.000001 then
      raise exception 'Monitoring station identity mismatch.' using errcode='22023';
    end if;
    if jsonb_typeof(item->'value') is distinct from 'number' or jsonb_typeof(item->'observedAt') is distinct from 'string'
      or item->>'observedAt'!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|[+-][0-9]{2}(:[0-9]{2})?)$' then
      ignored:=ignored+1; continue;
    end if;
    begin
      observed_at:=(item->>'observedAt')::timestamptz;
      measured:=(item->>'value')::double precision;
    exception when datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then
      ignored:=ignored+1; continue;
    end;
    if observed_at>now() or measured=-9999 or not (measured>'-Infinity'::double precision and measured<'Infinity'::double precision)
      or (station.observation_type='rainfall' and measured<0) then ignored:=ignored+1; continue; end if;
    thresholds:=null;
    if station.observation_type='water' then
      if jsonb_typeof(item->'thresholds') is distinct from 'object'
        or jsonb_typeof(item->'thresholds'->'alertM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'warningM') is distinct from 'number'
        or jsonb_typeof(item->'thresholds'->'dangerM') is distinct from 'number' then ignored:=ignored+1; continue; end if;
      begin
        alert_m:=(item->'thresholds'->>'alertM')::double precision;
        warning_m:=(item->'thresholds'->>'warningM')::double precision;
        danger_m:=(item->'thresholds'->>'dangerM')::double precision;
      exception when numeric_value_out_of_range then ignored:=ignored+1; continue; end;
      if not ('-Infinity'::double precision<alert_m and alert_m<warning_m and warning_m<danger_m and danger_m<'Infinity'::double precision) then
        ignored:=ignored+1; continue;
      end if;
      thresholds:=jsonb_build_object('alertM',alert_m,'warningM',warning_m,'dangerM',danger_m);
    end if;
    select * into previous from public.monitoring_station_observations o where o.station_id=station.station_id for update;
    if found then
      if observed_at<previous.observed_at then ignored:=ignored+1; continue; end if;
      if observed_at=previous.observed_at then
        if measured is distinct from previous.observation_value or thresholds is distinct from previous.thresholds then
          raise exception 'Conflicting observations for the same station time.' using errcode='PT409';
        end if;
        notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
        accepted:=accepted+1; continue;
      end if;
    end if;
    severity:=null;
    if observed_at>now()-interval '30 minutes' then
      if station.observation_type='water' then
        if measured>=danger_m then severity:='danger'; elsif measured>=warning_m then severity:='warning'; end if;
      else
        if measured>30 then severity:='danger'; elsif measured>=11 then severity:='warning'; end if;
      end if;
    end if;
    episode_id:=null;
    if severity is not null then
      episode_id:=case when previous.severity=severity and previous.episode_id is not null and previous.observed_at>now()-interval '30 minutes'
        then previous.episode_id else gen_random_uuid() end;
    end if;
    insert into public.monitoring_station_observations(station_id,observation_value,observed_at,thresholds,severity,episode_id,source_snapshot_id)
      values(station.station_id,measured,ingest.observed_at,ingest.thresholds,ingest.severity,ingest.episode_id,p_snapshot_id)
      on conflict on constraint monitoring_station_observations_pkey do update set observation_value=excluded.observation_value,observed_at=excluded.observed_at,thresholds=excluded.thresholds,
        severity=excluded.severity,episode_id=excluded.episode_id,source_snapshot_id=excluded.source_snapshot_id,updated_at=now();
    update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
      where d.notification_id=e.notification_id and d.delivered_at is null and e.notification_type in ('monitoring_water','monitoring_rainfall')
        and e.notification_details->>'stationId'=station.station_id and (episode_id is null or e.notification_details->>'episodeId' is distinct from episode_id::text);
    notifications:=notifications+public.queue_monitoring_station_events(station.station_id);
    accepted:=accepted+1;
  end loop;
  result:=jsonb_build_object('snapshotId',p_snapshot_id,'accepted',accepted,'ignored',ignored,'notifications',notifications);
  insert into public.monitoring_snapshot_ingestions(snapshot_id,payload_hash,ingestion_result_data) values(p_snapshot_id,ingest.payload_hash,ingest.result);
  return result;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.list_app_notifications(text,integer)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='bb7eb0c0da65e0db6fd8d9780890bf0a' then execute $definition$CREATE OR REPLACE FUNCTION public.list_app_notifications(p_uid text, p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_limit is null or p_limit<1 or p_limit>100 then raise exception 'Invalid notification limit.' using errcode='22023'; end if;
  select coalesce(jsonb_agg(item order by created_at desc,notification_id),'[]'::jsonb) into result from (
    select n.notification_id,n.created_at,jsonb_build_object('id',n.notification_id,'kind',n.notification_type,'reference',n.sos_id,'area',n.area_name,
      'severity',n.severity,'title',n.notification_title,'body',n.notification_text,'details',n.notification_details,'at',n.created_at,
      'expiresAt',n.expires_at,'read',n.read_at is not null) item
    from public.app_notification_events n where n.recipient_firebase_uid=p_uid
      and (n.notification_type in ('monitoring_water','monitoring_rainfall','pps') or n.created_at>now()-interval '7 days')
      and public.app_notification_recipient_allowed(n.notification_id,p_uid)
    order by n.created_at desc,n.notification_id limit p_limit
  ) visible;
  return result;
end $function$
$definition$; elsif source_hash='8814c093e1f3953b69164a299e6456e0' then execute $definition$CREATE OR REPLACE FUNCTION public.list_app_notifications(p_uid text, p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_limit is null or p_limit<1 or p_limit>100 then raise exception 'Invalid notification limit.' using errcode='22023'; end if;
  select coalesce(jsonb_agg(item order by created_at desc,notification_id),'[]'::jsonb) into result from (
    select n.notification_id,n.created_at,jsonb_build_object('id',n.notification_id,'kind',n.notification_type,'reference',n.sos_id,'area',n.area_name,
      'severity',n.severity,'title',n.notification_title,'body',n.notification_text,'details',n.notification_details,'at',n.created_at,
      'expiresAt',n.expires_at,'read',n.read_at is not null) item
    from public.app_notification_events n where n.recipient_firebase_uid=p_uid
      and (n.notification_type in ('monitoring_water','monitoring_rainfall','pps') or n.created_at>now()-interval '7 days')
      and public.app_notification_recipient_allowed(n.notification_id,p_uid)
    order by n.created_at desc,n.notification_id limit p_limit
  ) visible;
  return result;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.local_weather_event_current(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='74633baa46e681da843caa5b142e691f' then execute $definition$CREATE OR REPLACE FUNCTION public.local_weather_event_current(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;r jsonb;f jsonb;a jsonb;begin
 select * into e from public.app_notification_events where notification_id=p_id;
 if e.notification_id is null or e.expires_at<=now() then return false;end if;
 if e.notification_type='flood_risk' then
 r:=public.compute_local_flood_risk(e.area_name);
 return r->>'level'=e.notification_details->>'level' and r->>'inputFingerprint'=e.notification_details->>'inputFingerprint' and r->>'level' in ('high','moderate');
 elsif e.notification_type='rain_forecast' then
 select forecast_data into f from public.location_forecast_cache where area_name=e.area_name;
 if not public.local_forecast_cache_usable(f) then return false;end if;
 for a in select value from jsonb_array_elements(f->'rainAdvisories') loop
 if public.local_rain_advisory_usable(a) and a->>'id'=e.notification_details->>'periodId' then return true;end if;end loop;
 return false;
 end if;return false;end $function$
$definition$; elsif source_hash='4c1da162448163ff03615080bc43f314' then execute $definition$CREATE OR REPLACE FUNCTION public.local_weather_event_current(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype;r jsonb;f jsonb;a jsonb;begin
 select * into e from public.app_notification_events where notification_id=p_id;
 if e.notification_id is null or e.expires_at<=now() then return false;end if;
 if e.notification_type='flood_risk' then
 r:=public.compute_local_flood_risk(e.area_name);
 return r->>'level'=e.notification_details->>'level' and r->>'inputFingerprint'=e.notification_details->>'inputFingerprint' and r->>'level' in ('high','moderate');
 elsif e.notification_type='rain_forecast' then
 select forecast_data into f from public.location_forecast_cache where area_name=e.area_name;
 if not public.local_forecast_cache_usable(f) then return false;end if;
 for a in select value from jsonb_array_elements(f->'rainAdvisories') loop
 if public.local_rain_advisory_usable(a) and a->>'id'=e.notification_details->>'periodId' then return true;end if;end loop;
 return false;
 end if;return false;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.mark_app_notifications_read(text,uuid[])'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='a6b63c7a40cfaf19328f4c35f04383c8' then execute $definition$CREATE OR REPLACE FUNCTION public.mark_app_notifications_read(p_uid text, p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare changed integer;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_ids is null or cardinality(p_ids)>100 then raise exception 'Invalid notification selection.' using errcode='22023'; end if;
  update public.app_notification_events n set read_at=coalesce(n.read_at,now())
    where n.recipient_firebase_uid=p_uid and n.notification_id=any(p_ids) and n.read_at is null
      and public.app_notification_recipient_allowed(n.notification_id,p_uid);
  get diagnostics changed=row_count;
  return changed;
end $function$
$definition$; elsif source_hash='1d206a8ba8884ef47d728618c481d2c6' then execute $definition$CREATE OR REPLACE FUNCTION public.mark_app_notifications_read(p_uid text, p_ids uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare changed integer;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_ids is null or cardinality(p_ids)>100 then raise exception 'Invalid notification selection.' using errcode='22023'; end if;
  update public.app_notification_events n set read_at=coalesce(n.read_at,now())
    where n.recipient_firebase_uid=p_uid and n.notification_id=any(p_ids) and n.read_at is null
      and public.app_notification_recipient_allowed(n.notification_id,p_uid);
  get diagnostics changed=row_count;
  return changed;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.monitoring_app_notification_is_current(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4d9708ecbd8d6b0e40ab87f789f65b1d' then execute $definition$CREATE OR REPLACE FUNCTION public.monitoring_app_notification_is_current(p_notification_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype; t public.monitoring_towns%rowtype;
begin
 select * into e from public.app_notification_events where notification_id=p_notification_id;
 if e.notification_id is null or e.expires_at<=now() then return false; end if;
 select * into t from public.monitoring_towns where area_name=e.area_name;
 if t.area_name is null or not exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.push_device_id=p.push_device_id where d.subscriber_firebase_uid=e.recipient_firebase_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role)) then return false; end if;
 if e.notification_details->>'grouped'='true' then
 if jsonb_typeof(e.notification_details->'members') is distinct from 'array' or jsonb_array_length(e.notification_details->'members')=0 then return false; end if;
 -- Every counted member must still match, otherwise the stored summary could misstate risk.
 if e.notification_type='pps' then return not exists(select 1 from jsonb_array_elements(e.notification_details->'members') m where not exists(
 select 1 from public.monitoring_pps_observations o where o.shelter_id=m->>'stationId'
 and o.episode_id::text=m->>'episodeId' and o.change_type is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter_data->>'lat')::float8,(o.shelter_data->>'lng')::float8)<=10)); end if;
 return not exists(select 1 from jsonb_array_elements(e.notification_details->'members') m where not exists(
 select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=m->>'stationId' and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=m->>'episodeId' and o.severity=m->>'severity' and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10));
 end if;
 if e.notification_type='pps' then return exists(select 1 from public.monitoring_pps_observations o where o.shelter_id=e.notification_details->>'stationId' and o.episode_id::text=e.notification_details->>'episodeId' and o.change_type is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter_data->>'lat')::float8,(o.shelter_data->>'lng')::float8)<=10); end if;
 return exists(select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=e.notification_details->>'stationId' and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=e.notification_details->>'episodeId' and o.severity=e.severity and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10);
end $function$
$definition$; elsif source_hash='8879e13e83ee6e50343f40948ecaa3bd' then execute $definition$CREATE OR REPLACE FUNCTION public.monitoring_app_notification_is_current(p_notification_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e public.app_notification_events%rowtype; t public.monitoring_towns%rowtype;
begin
 select * into e from public.app_notification_events where notification_id=p_notification_id;
 if e.notification_id is null or e.expires_at<=now() then return false; end if;
 select * into t from public.monitoring_towns where area_name=e.area_name;
 if t.area_name is null or not exists(select 1 from public.citizen_weather_push_preferences p join public.citizen_push_devices d on d.push_device_id=p.push_device_id where d.subscriber_firebase_uid=e.recipient_firebase_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role)) then return false; end if;
 if e.notification_details->>'grouped'='true' then
 if jsonb_typeof(e.notification_details->'members') is distinct from 'array' or jsonb_array_length(e.notification_details->'members')=0 then return false; end if;
 -- Every counted member must still match, otherwise the stored summary could misstate risk.
 if e.notification_type='pps' then return not exists(select 1 from jsonb_array_elements(e.notification_details->'members') m where not exists(
 select 1 from public.monitoring_pps_observations o where o.shelter_id=m->>'stationId'
 and o.episode_id::text=m->>'episodeId' and o.change_type is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter_data->>'lat')::float8,(o.shelter_data->>'lng')::float8)<=10)); end if;
 return not exists(select 1 from jsonb_array_elements(e.notification_details->'members') m where not exists(
 select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=m->>'stationId' and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=m->>'episodeId' and o.severity=m->>'severity' and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10));
 end if;
 if e.notification_type='pps' then return exists(select 1 from public.monitoring_pps_observations o where o.shelter_id=e.notification_details->>'stationId' and o.episode_id::text=e.notification_details->>'episodeId' and o.change_type is not null and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,(o.shelter_data->>'lat')::float8,(o.shelter_data->>'lng')::float8)<=10); end if;
 return exists(select 1 from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id)
 where o.station_id=e.notification_details->>'stationId' and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
 and o.episode_id::text=e.notification_details->>'episodeId' and o.severity=e.severity and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
 and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=10);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.monitoring_station_notification_is_current(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f857fcebf2308dd812539fd66ec5a96b' then execute $definition$CREATE OR REPLACE FUNCTION public.monitoring_station_notification_is_current(p_notification_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(
   select 1 from public.app_notification_events e
   join public.monitoring_station_observations o on o.station_id=e.notification_details->>'stationId'
   join public.monitoring_station_catalogue c on c.station_id=o.station_id
   join public.monitoring_towns t on t.area_name=e.area_name
   where e.notification_id=p_notification_id
     and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
     and e.notification_details->>'episodeId'=o.episode_id::text and e.severity=o.severity
     and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
     and e.expires_at>now()
     and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=30
     and exists(select 1 from public.citizen_weather_push_preferences p
       join public.citizen_push_devices d on d.push_device_id=p.push_device_id
       where d.subscriber_firebase_uid=e.recipient_firebase_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role))
 );
$function$
$definition$; elsif source_hash='05fbefe3157d6cb8836595fe3a7e879f' then execute $definition$CREATE OR REPLACE FUNCTION public.monitoring_station_notification_is_current(p_notification_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(
   select 1 from public.app_notification_events e
   join public.monitoring_station_observations o on o.station_id=e.notification_details->>'stationId'
   join public.monitoring_station_catalogue c on c.station_id=o.station_id
   join public.monitoring_towns t on t.area_name=e.area_name
   where e.notification_id=p_notification_id
     and e.notification_type=case c.observation_type when 'water' then 'monitoring_water' else 'monitoring_rainfall' end
     and e.notification_details->>'episodeId'=o.episode_id::text and e.severity=o.severity
     and o.observed_at<=now() and o.observed_at>now()-interval '30 minutes'
     and e.expires_at>now()
     and public.monitoring_distance_km(t.latitude,t.longitude,c.latitude,c.longitude)<=30
     and exists(select 1 from public.citizen_weather_push_preferences p
       join public.citizen_push_devices d on d.push_device_id=p.push_device_id
       where d.subscriber_firebase_uid=e.recipient_firebase_uid and p.area_name=e.area_name and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role))
 );
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.notify_admin_live_ops()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0b74895db92cd97ee0d2a791f7d53c44' then execute $definition$CREATE OR REPLACE FUNCTION public.notify_admin_live_ops()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'UPDATE' and new.sos_status is not distinct from old.sos_status then
    return null;
  end if;
  -- The event is only a signal to refresh the reviewer-authorized query.
  perform realtime.send('{}'::jsonb, 'cases-changed', 'admin:live-ops', true);
  return null;
exception when others then
  -- A notification failure must never roll back an SOS or mission transition.
  raise warning 'Live Ops broadcast failed (%)', sqlstate;
  return null;
end;
$function$
$definition$; elsif source_hash='1f3983f94fc970adc2cd3608ab303832' then execute $definition$CREATE OR REPLACE FUNCTION public.notify_admin_live_ops()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'UPDATE' and new.sos_status is not distinct from old.sos_status then
    return null;
  end if;
  -- The event is only a signal to refresh the reviewer-authorized query.
  perform realtime.send('{}'::jsonb, 'cases-changed', 'admin:live-ops', true);
  return null;
exception when others then
  -- A notification failure must never roll back an SOS or mission transition.
  raise warning 'Live Ops broadcast failed (%)', sqlstate;
  return null;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.priority_level(citizen_sos_requests)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='96a9ae43caf1ac63a182d15f4ee30c0d' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_level(citizen_sos_requests)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select level from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; elsif source_hash='5625d5b1c3d21aaaf6aa40f08902c24e' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_level(citizen_sos_requests)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select level from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.priority_order(citizen_sos_requests)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='d2d6e7d03e454de6e8419eb004696d55' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_order(citizen_sos_requests)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when $1.sos_status <> 'under_review' then 4 when level='high' then 0
              when level='medium' then 2 when level='low' then 3 else 1 end
  from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; elsif source_hash='9f87e7d7c7bbbd58f6feae4383fad17d' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_order(citizen_sos_requests)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when $1.sos_status <> 'under_review' then 4 when level='high' then 0
              when level='medium' then 2 when level='low' then 3 else 1 end
  from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.priority_reason(citizen_sos_requests)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='df44d841924e096ca4ef934e6c689719' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_reason(citizen_sos_requests)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select reason from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; elsif source_hash='9c0bd75adef1bcd382074fd192a969de' then execute $definition$CREATE OR REPLACE FUNCTION public.priority_reason(citizen_sos_requests)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select reason from public.sos_priority_snapshot($1.sos_id);
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.publish_monitoring_snapshot(text,uuid,uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='790377e2d74ea4c2e9d048ee2f9ed5fc' then execute $definition$CREATE OR REPLACE FUNCTION public.publish_monitoring_snapshot(p_uid text, p_draft_id uuid, p_command_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.monitoring_snapshot_drafts%rowtype; a public.monitoring_publish_audit%rowtype; revision bigint; published_at timestamptz; result jsonb; ingestion jsonb;
begin
 if auth.jwt()->>'role' is distinct from 'service_role' or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if p_draft_id is null or p_command_id is null then raise exception 'Draft and command required.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-command:'||p_command_id::text,0));
 select * into a from public.monitoring_publish_audit where publication_command_id=p_command_id;
 if found then
 if a.publisher_firebase_uid<>p_uid or a.snapshot_draft_id<>p_draft_id then raise exception 'Publish command already used.' using errcode='PT409'; end if;
 return a.publication_result_data||jsonb_build_object('alreadyPublished',true);
 end if;
 select * into d from public.monitoring_snapshot_drafts where snapshot_draft_id=p_draft_id for update;
 if d.snapshot_draft_id is null or d.owner_firebase_uid<>p_uid then raise exception 'Own monitoring draft required.' using errcode='42501'; end if;
 if d.published_revision is not null then
 select * into a from public.monitoring_publish_audit where snapshot_draft_id=d.snapshot_draft_id;
 return a.publication_result_data||jsonb_build_object('alreadyPublished',true);
 end if;
 if d.prepared_at<=clock_timestamp()-interval '30 minutes' then raise exception 'Monitoring draft expired. Prepare a fresh preview.' using errcode='PT409'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-publish:'||d.source_type,0));
 select s.snapshot_revision into revision from public.monitoring_published_snapshots s where s.source_type=d.source_type;
 if coalesce(revision,0)<>d.base_revision then raise exception 'Published readings changed. Prepare a fresh preview.' using errcode='PT409'; end if;
 revision:=coalesce(revision,0)+1; published_at:=clock_timestamp();
 if d.source_type='pps' then ingestion:=public.ingest_monitoring_pps(d.snapshot_data,d.is_complete_snapshot);
 else ingestion:=public.ingest_monitoring_snapshot('publish:'||d.snapshot_draft_id::text,d.observation_data); end if;
 insert into public.monitoring_published_snapshots(source_type,snapshot_data,snapshot_revision,published_at) values(d.source_type,d.snapshot_data,revision,published_at)
 on conflict(source_type) do update set snapshot_data=excluded.snapshot_data,snapshot_revision=excluded.snapshot_revision,published_at=excluded.published_at;
 update public.monitoring_snapshot_drafts set published_revision=revision where snapshot_draft_id=d.snapshot_draft_id;
 result:=jsonb_build_object('kind',d.source_type,'revision',revision,'publishedAt',published_at,'report',d.validation_report_data||jsonb_build_object('ingestion',ingestion),'alreadyPublished',false);
 insert into public.monitoring_publish_audit(publication_command_id,snapshot_draft_id,publisher_firebase_uid,publication_result_data,published_at) values(p_command_id,d.snapshot_draft_id,p_uid,result,published_at);
 return result;
end $function$
$definition$; elsif source_hash='90bd6b8a74c5240aa2dad6ee375bb81c' then execute $definition$CREATE OR REPLACE FUNCTION public.publish_monitoring_snapshot(p_uid text, p_draft_id uuid, p_command_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.monitoring_snapshot_drafts%rowtype; a public.monitoring_publish_audit%rowtype; revision bigint; published_at timestamptz; result jsonb; ingestion jsonb;
begin
 if auth.jwt()->>'role' is distinct from 'service_role' or not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if p_draft_id is null or p_command_id is null then raise exception 'Draft and command required.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-command:'||p_command_id::text,0));
 select * into a from public.monitoring_publish_audit where publication_command_id=p_command_id;
 if found then
 if a.publisher_firebase_uid<>p_uid or a.snapshot_draft_id<>p_draft_id then raise exception 'Publish command already used.' using errcode='PT409'; end if;
 return a.publication_result_data||jsonb_build_object('alreadyPublished',true);
 end if;
 select * into d from public.monitoring_snapshot_drafts where snapshot_draft_id=p_draft_id for update;
 if d.snapshot_draft_id is null or d.owner_firebase_uid<>p_uid then raise exception 'Own monitoring draft required.' using errcode='42501'; end if;
 if d.published_revision is not null then
 select * into a from public.monitoring_publish_audit where snapshot_draft_id=d.snapshot_draft_id;
 return a.publication_result_data||jsonb_build_object('alreadyPublished',true);
 end if;
 if d.prepared_at<=clock_timestamp()-interval '30 minutes' then raise exception 'Monitoring draft expired. Prepare a fresh preview.' using errcode='PT409'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rescuflow:monitoring-publish:'||d.source_type,0));
 select s.snapshot_revision into revision from public.monitoring_published_snapshots s where s.source_type=d.source_type;
 if coalesce(revision,0)<>d.base_revision then raise exception 'Published readings changed. Prepare a fresh preview.' using errcode='PT409'; end if;
 revision:=coalesce(revision,0)+1; published_at:=clock_timestamp();
 if d.source_type='pps' then ingestion:=public.ingest_monitoring_pps(d.snapshot_data,d.is_complete_snapshot);
 else ingestion:=public.ingest_monitoring_snapshot('publish:'||d.snapshot_draft_id::text,d.observation_data); end if;
 insert into public.monitoring_published_snapshots(source_type,snapshot_data,snapshot_revision,published_at) values(d.source_type,d.snapshot_data,revision,published_at)
 on conflict(source_type) do update set snapshot_data=excluded.snapshot_data,snapshot_revision=excluded.snapshot_revision,published_at=excluded.published_at;
 update public.monitoring_snapshot_drafts set published_revision=revision where snapshot_draft_id=d.snapshot_draft_id;
 result:=jsonb_build_object('kind',d.source_type,'revision',revision,'publishedAt',published_at,'report',d.validation_report_data||jsonb_build_object('ingestion',ingestion),'alreadyPublished',false);
 insert into public.monitoring_publish_audit(publication_command_id,snapshot_draft_id,publisher_firebase_uid,publication_result_data,published_at) values(p_command_id,d.snapshot_draft_id,p_uid,result,published_at);
 return result;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_chat_app_notification()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='3a416357ad55e206329978df05314005' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_chat_app_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare citizen text; volunteer text; current_status text; recipient text;
begin
  select r.citizen_firebase_uid,a.volunteer_firebase_uid,r.sos_status into citizen,volunteer,current_status
    from public.citizen_sos_requests r join public.sos_mission_assignments a using(sos_id) where r.sos_id=new.sos_id;
  if current_status not in ('assigned','en_route','assistance_in_progress') or citizen is null or volunteer is null
    or not public.app_push_role_allowed(volunteer,'volunteer') then return new; end if;
  if new.sender_firebase_uid=citizen and new.sender_role='citizen' then recipient:=volunteer;
  elsif new.sender_firebase_uid=volunteer and new.sender_role='volunteer' then recipient:=citizen;
  else return new; end if;
  if recipient=new.sender_firebase_uid then return new; end if;
  perform public.enqueue_app_notification(recipient,'chat:'||new.message_id,'chat','New rescue message',
    'Open RescuFlow to read your message.',new.sos_id,null,null,
    jsonb_build_object('senderRole',new.sender_role,'messageId',new.message_id,
      'recipientRole',case when recipient=citizen then 'citizen' else 'volunteer' end),new.created_at+interval '30 minutes');
  return new;
end $function$
$definition$; elsif source_hash='103e68a57f525cfe42fd8f3eba1e1b21' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_chat_app_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare citizen text; volunteer text; current_status text; recipient text;
begin
  select r.citizen_firebase_uid,a.volunteer_firebase_uid,r.sos_status into citizen,volunteer,current_status
    from public.citizen_sos_requests r join public.sos_mission_assignments a using(sos_id) where r.sos_id=new.sos_id;
  if current_status not in ('assigned','en_route','assistance_in_progress') or citizen is null or volunteer is null
    or not public.app_push_role_allowed(volunteer,'volunteer') then return new; end if;
  if new.sender_firebase_uid=citizen and new.sender_role='citizen' then recipient:=volunteer;
  elsif new.sender_firebase_uid=volunteer and new.sender_role='volunteer' then recipient:=citizen;
  else return new; end if;
  if recipient=new.sender_firebase_uid then return new; end if;
  perform public.enqueue_app_notification(recipient,'chat:'||new.message_id,'chat','New rescue message',
    'Open RescuFlow to read your message.',new.sos_id,null,null,
    jsonb_build_object('senderRole',new.sender_role,'messageId',new.message_id,
      'recipientRole',case when recipient=citizen then 'citizen' else 'volunteer' end),new.created_at+interval '30 minutes');
  return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_citizen_sos_push()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='57b6343304120a1500ed0e4f5d44a81f' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_citizen_sos_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.sos_status is distinct from old.sos_status and new.sos_status in ('approved','rejected','assigned','en_route','assistance_in_progress','completed') then
    insert into public.citizen_push_queue(push_device_id,sos_status)
      select push_device_id,new.sos_status from public.citizen_push_devices where subscriber_firebase_uid=new.citizen_firebase_uid and app_role='citizen';
  end if;
  return new;
end $function$
$definition$; elsif source_hash='753b7212412cc0d2ae7128586d27bc1e' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_citizen_sos_push()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.sos_status is distinct from old.sos_status and new.sos_status in ('approved','rejected','assigned','en_route','assistance_in_progress','completed') then
    insert into public.citizen_push_queue(push_device_id,sos_status)
      select push_device_id,new.sos_status from public.citizen_push_devices where subscriber_firebase_uid=new.citizen_firebase_uid and app_role='citizen';
  end if;
  return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_monitoring_group_events_for(text,text,jsonb,text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='152e05950790df53aa3a086800b522d6' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_group_events_for(p_kind text, p_batch text, p_candidates jsonb, p_uid text, p_area text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int;begin
 n:=public.queue_monitoring_group_events_for_before_local_risk(p_kind,p_batch,p_candidates,p_uid,p_area);
 if p_kind in ('water','rainfall') then
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where e.notification_id=q.notification_id and e.notification_type in ('monitoring_water','monitoring_rainfall') and q.delivered_at is null and exists(select 1 from public.local_risk_coverage c where c.area=e.area_name);
 update public.app_notification_events e set notification_details=e.notification_details||'{"pushEligible":false}'::jsonb where e.notification_type in ('monitoring_water','monitoring_rainfall') and exists(select 1 from public.local_risk_coverage c where c.area=e.area_name);
 end if;return n;end $function$
$definition$; elsif source_hash='a06ca23ee901783b495ddc106977bef8' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_group_events_for(p_kind text, p_batch text, p_candidates jsonb, p_uid text, p_area text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int;begin
 n:=public.queue_monitoring_group_events_for_before_local_risk(p_kind,p_batch,p_candidates,p_uid,p_area);
 if p_kind in ('water','rainfall') then
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where e.notification_id=q.notification_id and e.notification_type in ('monitoring_water','monitoring_rainfall') and q.delivered_at is null and exists(select 1 from public.local_risk_coverage c where c.area=e.area_name);
 update public.app_notification_events e set notification_details=e.notification_details||'{"pushEligible":false}'::jsonb where e.notification_type in ('monitoring_water','monitoring_rainfall') and exists(select 1 from public.local_risk_coverage c where c.area=e.area_name);
 end if;return n;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_monitoring_group_events_for_before_local_risk(text,text,jsonb,text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='fa0944fb8d63dbbda231217a07a62f03' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_group_events_for_before_local_risk(p_kind text, p_batch text, p_candidates jsonb, p_uid text, p_area text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record; group_rows jsonb; nearest jsonb; members jsonb; facts jsonb; event_kind text; sev text;
 wc int; dc int; c50 int; c80 int; c100 int; opened int; closed int; total int;
 eid uuid; ek text; title text; body text; expiry timestamptz; last_push timestamptz; push_ok boolean; created int:=0;
begin
 if p_kind not in ('water','rainfall','pps') or jsonb_typeof(p_candidates)<>'array' or jsonb_array_length(p_candidates)>500 then raise exception 'Invalid monitoring group'; end if;
 event_kind:=case p_kind when 'water' then 'monitoring_water' when 'rainfall' then 'monitoring_rainfall' else 'pps' end;
 for r in select distinct d.subscriber_firebase_uid as uid,p.area_name as area,t.latitude,t.longitude from public.citizen_weather_push_preferences p
 join public.citizen_push_devices d on d.push_device_id=p.push_device_id join public.monitoring_towns t on t.area_name=p.area_name
 where public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and (p_uid is null or d.subscriber_firebase_uid=p_uid) and (p_area is null or p.area_name=p_area) order by d.subscriber_firebase_uid,p.area_name loop
 select jsonb_agg(v||jsonb_build_object('distanceKm',distance) order by distance,v->>'stationId') into group_rows
 from (select v,public.monitoring_distance_km(r.latitude,r.longitude,(v->>'lat')::float8,(v->>'lng')::float8) distance
 from jsonb_array_elements(p_candidates) v where (v->>'observedAt')::timestamptz<=now()
 and (v->>'observedAt')::timestamptz>now()-interval '30 minutes') q where distance<=10;
 if group_rows is null then continue; end if;
 nearest:=group_rows->0; total:=jsonb_array_length(group_rows);
 select count(*) filter(where v->>'severity'='warning'),count(*) filter(where v->>'severity'='danger'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='50'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='80'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='100'),
 count(*) filter(where v->>'change'='opened'),count(*) filter(where v->>'change'='closed'),
 min((v->>'observedAt')::timestamptz)+interval '30 minutes',
 jsonb_agg(jsonb_build_object('stationId',v->>'stationId','episodeId',v->>'episodeId','severity',v->>'severity') order by v->>'stationId')
 into wc,dc,c50,c80,c100,opened,closed,expiry,members from jsonb_array_elements(group_rows) v;
 sev:=case when dc>0 then 'danger' when wc>0 then 'warning' else null end;
 ek:='monitoring-group:'||p_kind||':'||md5(p_batch||':'||members::text)||':'||r.area;
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=ek) then continue; end if;
 perform pg_advisory_xact_lock(hashtextextended('monitoring-group:'||r.uid||':'||r.area||':'||p_kind,0));
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=ek) then continue; end if;
 select last_pushed_at into last_push from public.monitoring_group_push_state where recipient_firebase_uid=r.uid and area_name=r.area and source_type=p_kind;
 push_ok:=dc>0 or (p_kind='pps' and (opened+closed)>0) or ((wc>0) and (last_push is null or last_push<=now()-interval '60 minutes'));
 facts:=jsonb_build_object('grouped',true,'kind',p_kind,'stationId',nearest->>'stationId','stationName',nearest->>'stationName',
 'distanceKm',nearest->'distanceKm','area',r.area,'warningCount',wc,'dangerCount',dc,'totalCount',total,
 'capacity50Count',c50,'capacity80Count',c80,'capacity100Count',c100,'openedCount',opened,'closedCount',closed,
 'members',members,'pushEligible',push_ok);
 title:=case p_kind when 'water' then 'Water level near ' when 'rainfall' then 'Rainfall near ' else 'PPS update near ' end||r.area;
 body:=case when p_kind='pps' then total::text||' nearby PPS update'||case when total=1 then '' else 's' end
 else dc::text||' at Danger / '||wc::text||' at Warning' end||'. Nearest affected '||case when p_kind='pps' then 'PPS' else 'station' end||': '||round((nearest->>'distanceKm')::numeric,1)::text||' km from '||r.area||'.';
 -- Pending older groups cannot arrive after a newer grouped update.
 update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
 where d.notification_id=e.notification_id and e.recipient_firebase_uid=r.uid and e.area_name=r.area and e.notification_type=event_kind and d.delivered_at is null and push_ok;
 eid:=public.enqueue_app_notification(r.uid,ek,event_kind,title,body,null,r.area,sev,facts,expiry);
 if eid is not null then
 created:=created+1;
 if push_ok then insert into public.monitoring_group_push_state values(r.uid,r.area,p_kind,now())
 on conflict(recipient_firebase_uid,area_name,source_type) do update set last_pushed_at=excluded.last_pushed_at; end if;
 end if;
 end loop;
 return created;
end $function$
$definition$; elsif source_hash='a83087e6dceb34e55b8c64d0c1f0909e' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_group_events_for_before_local_risk(p_kind text, p_batch text, p_candidates jsonb, p_uid text, p_area text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record; group_rows jsonb; nearest jsonb; members jsonb; facts jsonb; event_kind text; sev text;
 wc int; dc int; c50 int; c80 int; c100 int; opened int; closed int; total int;
 eid uuid; ek text; title text; body text; expiry timestamptz; last_push timestamptz; push_ok boolean; created int:=0;
begin
 if p_kind not in ('water','rainfall','pps') or jsonb_typeof(p_candidates)<>'array' or jsonb_array_length(p_candidates)>500 then raise exception 'Invalid monitoring group'; end if;
 event_kind:=case p_kind when 'water' then 'monitoring_water' when 'rainfall' then 'monitoring_rainfall' else 'pps' end;
 for r in select distinct d.subscriber_firebase_uid as uid,p.area_name as area,t.latitude,t.longitude from public.citizen_weather_push_preferences p
 join public.citizen_push_devices d on d.push_device_id=p.push_device_id join public.monitoring_towns t on t.area_name=p.area_name
 where public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and (p_uid is null or d.subscriber_firebase_uid=p_uid) and (p_area is null or p.area_name=p_area) order by d.subscriber_firebase_uid,p.area_name loop
 select jsonb_agg(v||jsonb_build_object('distanceKm',distance) order by distance,v->>'stationId') into group_rows
 from (select v,public.monitoring_distance_km(r.latitude,r.longitude,(v->>'lat')::float8,(v->>'lng')::float8) distance
 from jsonb_array_elements(p_candidates) v where (v->>'observedAt')::timestamptz<=now()
 and (v->>'observedAt')::timestamptz>now()-interval '30 minutes') q where distance<=10;
 if group_rows is null then continue; end if;
 nearest:=group_rows->0; total:=jsonb_array_length(group_rows);
 select count(*) filter(where v->>'severity'='warning'),count(*) filter(where v->>'severity'='danger'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='50'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='80'),
 count(*) filter(where v->>'change'='capacity' and v->>'band'='100'),
 count(*) filter(where v->>'change'='opened'),count(*) filter(where v->>'change'='closed'),
 min((v->>'observedAt')::timestamptz)+interval '30 minutes',
 jsonb_agg(jsonb_build_object('stationId',v->>'stationId','episodeId',v->>'episodeId','severity',v->>'severity') order by v->>'stationId')
 into wc,dc,c50,c80,c100,opened,closed,expiry,members from jsonb_array_elements(group_rows) v;
 sev:=case when dc>0 then 'danger' when wc>0 then 'warning' else null end;
 ek:='monitoring-group:'||p_kind||':'||md5(p_batch||':'||members::text)||':'||r.area;
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=ek) then continue; end if;
 perform pg_advisory_xact_lock(hashtextextended('monitoring-group:'||r.uid||':'||r.area||':'||p_kind,0));
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=ek) then continue; end if;
 select last_pushed_at into last_push from public.monitoring_group_push_state where recipient_firebase_uid=r.uid and area_name=r.area and source_type=p_kind;
 push_ok:=dc>0 or (p_kind='pps' and (opened+closed)>0) or ((wc>0) and (last_push is null or last_push<=now()-interval '60 minutes'));
 facts:=jsonb_build_object('grouped',true,'kind',p_kind,'stationId',nearest->>'stationId','stationName',nearest->>'stationName',
 'distanceKm',nearest->'distanceKm','area',r.area,'warningCount',wc,'dangerCount',dc,'totalCount',total,
 'capacity50Count',c50,'capacity80Count',c80,'capacity100Count',c100,'openedCount',opened,'closedCount',closed,
 'members',members,'pushEligible',push_ok);
 title:=case p_kind when 'water' then 'Water level near ' when 'rainfall' then 'Rainfall near ' else 'PPS update near ' end||r.area;
 body:=case when p_kind='pps' then total::text||' nearby PPS update'||case when total=1 then '' else 's' end
 else dc::text||' at Danger / '||wc::text||' at Warning' end||'. Nearest affected '||case when p_kind='pps' then 'PPS' else 'station' end||': '||round((nearest->>'distanceKm')::numeric,1)::text||' km from '||r.area||'.';
 -- Pending older groups cannot arrive after a newer grouped update.
 update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
 where d.notification_id=e.notification_id and e.recipient_firebase_uid=r.uid and e.area_name=r.area and e.notification_type=event_kind and d.delivered_at is null and push_ok;
 eid:=public.enqueue_app_notification(r.uid,ek,event_kind,title,body,null,r.area,sev,facts,expiry);
 if eid is not null then
 created:=created+1;
 if push_ok then insert into public.monitoring_group_push_state values(r.uid,r.area,p_kind,now())
 on conflict(recipient_firebase_uid,area_name,source_type) do update set last_pushed_at=excluded.last_pushed_at; end if;
 end if;
 end loop;
 return created;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_monitoring_preference_events()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='46072f0e68fcf58b95447eae52846702' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_preference_events()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text; candidates jsonb;
begin
 if TG_OP='UPDATE' and new.area_name is not distinct from old.area_name then return new; end if;
 update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
 where d.notification_id=e.notification_id and d.push_device_id=new.push_device_id and e.notification_type in ('monitoring_water','monitoring_rainfall','pps') and e.area_name is distinct from new.area_name and d.delivered_at is null;
 for k in select unnest(array['water','rainfall','pps']) loop
 if k='pps' then
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.shelter_id,'stationName',o.shelter_data->>'name','lat',o.shelter_data->'lat','lng',o.shelter_data->'lng','change',o.change_type,'band',o.event_occupancy_band,'severity',case o.event_occupancy_band when 100 then 'danger' when 80 then 'warning' else null end,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_pps_observations o where o.change_type is not null;
 else
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id) where c.observation_type=k and o.severity is not null;
 end if;
 perform public.queue_monitoring_group_events_for(k,'preference',candidates,(select subscriber_firebase_uid from public.citizen_push_devices where push_device_id=new.push_device_id),new.area_name);
 end loop;
 update public.app_notification_deliveries q set is_cancelled=false from public.app_notification_events e,public.citizen_push_devices d
 where q.notification_id=e.notification_id and q.push_device_id=new.push_device_id and d.push_device_id=q.push_device_id and e.recipient_firebase_uid=d.subscriber_firebase_uid and e.area_name=new.area_name and q.is_cancelled and q.delivered_at is null
 and e.notification_type in ('monitoring_water','monitoring_rainfall','pps') and e.notification_details->>'grouped'='true' and e.notification_details->>'pushEligible'='true'
 and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and public.app_notification_device_role_matches(e.notification_id,d.app_role) and public.monitoring_app_notification_is_current(e.notification_id);
 return new;
end $function$
$definition$; elsif source_hash='ba02fcce89805b2d12f307bca894a9ed' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_monitoring_preference_events()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text; candidates jsonb;
begin
 if TG_OP='UPDATE' and new.area_name is not distinct from old.area_name then return new; end if;
 update public.app_notification_deliveries d set is_cancelled=true from public.app_notification_events e
 where d.notification_id=e.notification_id and d.push_device_id=new.push_device_id and e.notification_type in ('monitoring_water','monitoring_rainfall','pps') and e.area_name is distinct from new.area_name and d.delivered_at is null;
 for k in select unnest(array['water','rainfall','pps']) loop
 if k='pps' then
 select coalesce(jsonb_agg(jsonb_build_object('stationId',o.shelter_id,'stationName',o.shelter_data->>'name','lat',o.shelter_data->'lat','lng',o.shelter_data->'lng','change',o.change_type,'band',o.event_occupancy_band,'severity',case o.event_occupancy_band when 100 then 'danger' when 80 then 'warning' else null end,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_pps_observations o where o.change_type is not null;
 else
 select coalesce(jsonb_agg(jsonb_build_object('stationId',c.station_id,'stationName',c.station_name,'lat',c.latitude,'lng',c.longitude,'severity',o.severity,'episodeId',o.episode_id,'observedAt',o.observed_at)),'[]') into candidates from public.monitoring_station_observations o join public.monitoring_station_catalogue c using(station_id) where c.observation_type=k and o.severity is not null;
 end if;
 perform public.queue_monitoring_group_events_for(k,'preference',candidates,(select subscriber_firebase_uid from public.citizen_push_devices where push_device_id=new.push_device_id),new.area_name);
 end loop;
 update public.app_notification_deliveries q set is_cancelled=false from public.app_notification_events e,public.citizen_push_devices d
 where q.notification_id=e.notification_id and q.push_device_id=new.push_device_id and d.push_device_id=q.push_device_id and e.recipient_firebase_uid=d.subscriber_firebase_uid and e.area_name=new.area_name and q.is_cancelled and q.delivered_at is null
 and e.notification_type in ('monitoring_water','monitoring_rainfall','pps') and e.notification_details->>'grouped'='true' and e.notification_details->>'pushEligible'='true'
 and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and public.app_notification_device_role_matches(e.notification_id,d.app_role) and public.monitoring_app_notification_is_current(e.notification_id);
 return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_rain_forecast_events(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='d2f958207b300f4f7afa04c75089a357' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_rain_forecast_events(p_area text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare f jsonb;a jsonb;r record;eid uuid;start_at timestamptz;end_at timestamptz;expiry timestamptz;v_body text;key text;begin
 select forecast_data into f from public.location_forecast_cache where area_name=p_area;
 if not public.local_forecast_cache_usable(f) then return;end if;
 for a in select value from jsonb_array_elements(coalesce(f->'rainAdvisories','[]')) loop
 if not public.local_rain_advisory_usable(a) then continue;end if;
 start_at:=to_timestamp((a->>'start')::float8/1000);end_at:=to_timestamp((a->>'end')::float8/1000);
 if end_at<=now() or start_at>=now()+interval '2 hours' or start_at>=end_at then continue;end if;
 expiry:=least(end_at,to_timestamp((f->>'fetchedAt')::float8/1000)+interval '15 minutes');
 key:='rain-forecast:'||p_area||':'||(a->>'id');
 v_body:=p_area||' · Up to '||(a->>'probability')||'% chance of rain, '||to_char(start_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||'–'||to_char(end_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||' MYT';
 for r in select distinct d.subscriber_firebase_uid as uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id where p.area_name=p_area and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=key) then
 update public.app_notification_events set notification_text=v_body,expires_at=expiry,notification_details=notification_details||jsonb_build_object('probability',a->'probability','startAt',start_at,'endAt',end_at) where recipient_firebase_uid=r.uid and event_key=key and read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=public.app_notification_events.notification_id and q.delivered_at is not null);
 else eid:=public.enqueue_app_notification(r.uid,key,'rain_forecast','High chance of rain',v_body,null,p_area,'warning',jsonb_build_object('pushEligible',true,'periodId',a->>'id','probability',a->'probability','startAt',start_at,'endAt',end_at),expiry);end if;
 end loop;end loop;end $function$
$definition$; elsif source_hash='2ff0b5be4639bb735ff670f9398cc5d1' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_rain_forecast_events(p_area text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare f jsonb;a jsonb;r record;eid uuid;start_at timestamptz;end_at timestamptz;expiry timestamptz;v_body text;key text;begin
 select forecast_data into f from public.location_forecast_cache where area_name=p_area;
 if not public.local_forecast_cache_usable(f) then return;end if;
 for a in select value from jsonb_array_elements(coalesce(f->'rainAdvisories','[]')) loop
 if not public.local_rain_advisory_usable(a) then continue;end if;
 start_at:=to_timestamp((a->>'start')::float8/1000);end_at:=to_timestamp((a->>'end')::float8/1000);
 if end_at<=now() or start_at>=now()+interval '2 hours' or start_at>=end_at then continue;end if;
 expiry:=least(end_at,to_timestamp((f->>'fetchedAt')::float8/1000)+interval '15 minutes');
 key:='rain-forecast:'||p_area||':'||(a->>'id');
 v_body:=p_area||' · Up to '||(a->>'probability')||'% chance of rain, '||to_char(start_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||'–'||to_char(end_at at time zone 'Asia/Kuala_Lumpur','HH12:MI am')||' MYT';
 for r in select distinct d.subscriber_firebase_uid as uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id where p.area_name=p_area and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=r.uid and event_key=key) then
 update public.app_notification_events set notification_text=v_body,expires_at=expiry,notification_details=notification_details||jsonb_build_object('probability',a->'probability','startAt',start_at,'endAt',end_at) where recipient_firebase_uid=r.uid and event_key=key and read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=public.app_notification_events.notification_id and q.delivered_at is not null);
 else eid:=public.enqueue_app_notification(r.uid,key,'rain_forecast','High chance of rain',v_body,null,p_area,'warning',jsonb_build_object('pushEligible',true,'periodId',a->>'id','probability',a->'probability','startAt',start_at,'endAt',end_at),expiry);end if;
 end loop;end loop;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_rescue_app_notifications()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='d5db4f8b499eabcbd3ed0ca481861bdc' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_rescue_app_notifications()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare recipient text; actor text:=auth.jwt()->>'sub'; event_key text; title text;
begin
  if tg_op='INSERT' then
    if new.sos_status<>'under_review' then return new; end if;
    for recipient in select firebase_uid from public.sos_reviewers where firebase_uid<>new.citizen_firebase_uid and firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,'review:'||new.sos_id,'admin_review','New SOS request',
        'A rescue request needs review.',new.sos_id,null,null,jsonb_build_object('status','under_review','audience','admin'));
    end loop;
    return new;
  end if;
  if new.sos_status is not distinct from old.sos_status then return new; end if;
  event_key:='mission:'||new.sos_id||':'||new.sos_status;
  if new.sos_status='approved' then
    for recipient in select firebase_uid from public.volunteer_applications where application_status='approved' and firebase_uid<>new.citizen_firebase_uid and firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission','New rescue case',
        'An approved rescue case is available.',new.sos_id,null,null,jsonb_build_object('status','approved','audience','volunteer'));
    end loop;
  end if;
  if new.sos_status in ('assigned','en_route','assistance_in_progress','completed','rejected') then
    title:=case new.sos_status when 'assigned' then 'Volunteer assigned' when 'en_route' then 'Volunteer on the way'
      when 'assistance_in_progress' then 'Assistance in progress' when 'completed' then 'Mission completed' else 'SOS rejected' end;
    for recipient in select firebase_uid from public.sos_reviewers where firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission',title,
        'Open RescuFlow to review the rescue update.',new.sos_id,null,null,jsonb_build_object('status',new.sos_status,'audience','admin'));
    end loop;
  end if;
  return new;
end $function$
$definition$; elsif source_hash='144724e30a2ffc27b205a07ed22762bf' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_rescue_app_notifications()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare recipient text; actor text:=auth.jwt()->>'sub'; event_key text; title text;
begin
  if tg_op='INSERT' then
    if new.sos_status<>'under_review' then return new; end if;
    for recipient in select firebase_uid from public.sos_reviewers where firebase_uid<>new.citizen_firebase_uid and firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,'review:'||new.sos_id,'admin_review','New SOS request',
        'A rescue request needs review.',new.sos_id,null,null,jsonb_build_object('status','under_review','audience','admin'));
    end loop;
    return new;
  end if;
  if new.sos_status is not distinct from old.sos_status then return new; end if;
  event_key:='mission:'||new.sos_id||':'||new.sos_status;
  if new.sos_status='approved' then
    for recipient in select firebase_uid from public.volunteer_applications where application_status='approved' and firebase_uid<>new.citizen_firebase_uid and firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission','New rescue case',
        'An approved rescue case is available.',new.sos_id,null,null,jsonb_build_object('status','approved','audience','volunteer'));
    end loop;
  end if;
  if new.sos_status in ('assigned','en_route','assistance_in_progress','completed','rejected') then
    title:=case new.sos_status when 'assigned' then 'Volunteer assigned' when 'en_route' then 'Volunteer on the way'
      when 'assistance_in_progress' then 'Assistance in progress' when 'completed' then 'Mission completed' else 'SOS rejected' end;
    for recipient in select firebase_uid from public.sos_reviewers where firebase_uid is distinct from actor loop
      perform public.enqueue_app_notification(recipient,event_key,'mission',title,
        'Open RescuFlow to review the rescue update.',new.sos_id,null,null,jsonb_build_object('status',new.sos_status,'audience','admin'));
    end loop;
  end if;
  return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.queue_saved_sos_ai(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='db9414bacd17139478e0545f587057e8' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_saved_sos_ai(p_reference uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false) then return null; end if;
  -- Preserve the report -> job lock order used by edits, evidence sealing and completion.
  select * into r from public.citizen_sos_requests where sos_id=p_reference for update;
  if r.sos_id is null or r.sos_status<>'under_review' then return null; end if;
  select * into strict v from public.sos_ai_input_versions where sos_id=p_reference;
  insert into public.sos_ai_jobs(sos_id,input_version,original_report_hash,prompt_version,job_origin,report_data,evidence_bundle)
  values(r.sos_id,v.input_version,v.original_report_hash,'sos-v2','submission',jsonb_build_object(
    'description',r.original_report_data->>'description','emergency',r.original_report_data->'emergency',
    'water_level',r.original_report_data->'waterLevel','reported_urgency',r.original_report_data->'reportedUrgency',
    'people',r.original_report_data->'people','extra_help',coalesce(r.original_report_data->'extraHelp','[]'::jsonb)),
    '{"items":[],"limitations":["Monitoring context has not been collected yet."]}'::jsonb)
  on conflict(sos_id,input_version) do nothing returning job_id into job;
  if job is null then select job_id into strict job from public.sos_ai_jobs where sos_id=r.sos_id and input_version=v.input_version; end if;
  return job;
end $function$
$definition$; elsif source_hash='28b9fd8f54b46d284b38e3d2e8e82ffc' then execute $definition$CREATE OR REPLACE FUNCTION public.queue_saved_sos_ai(p_reference uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; job uuid;
begin
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false) then return null; end if;
  -- Preserve the report -> job lock order used by edits, evidence sealing and completion.
  select * into r from public.citizen_sos_requests where sos_id=p_reference for update;
  if r.sos_id is null or r.sos_status<>'under_review' then return null; end if;
  select * into strict v from public.sos_ai_input_versions where sos_id=p_reference;
  insert into public.sos_ai_jobs(sos_id,input_version,original_report_hash,prompt_version,job_origin,report_data,evidence_bundle)
  values(r.sos_id,v.input_version,v.original_report_hash,'sos-v2','submission',jsonb_build_object(
    'description',r.original_report_data->>'description','emergency',r.original_report_data->'emergency',
    'water_level',r.original_report_data->'waterLevel','reported_urgency',r.original_report_data->'reportedUrgency',
    'people',r.original_report_data->'people','extra_help',coalesce(r.original_report_data->'extraHelp','[]'::jsonb)),
    '{"items":[],"limitations":["Monitoring context has not been collected yet."]}'::jsonb)
  on conflict(sos_id,input_version) do nothing returning job_id into job;
  if job is null then select job_id into strict job from public.sos_ai_jobs where sos_id=r.sos_id and input_version=v.input_version; end if;
  return job;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.read_rescue_route_positions(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='d15470d49d0fab2dcad17a2d4311f654' then execute $definition$CREATE OR REPLACE FUNCTION public.read_rescue_route_positions(p_reference uuid)
 RETURNS TABLE(participant text, latitude double precision, longitude double precision, accuracy double precision, observed_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select l.participant_role, l.latitude, l.longitude, l.accuracy_meters, l.observed_at
  from public.sos_live_locations l
  join public.citizen_sos_requests r on r.sos_id = l.sos_id
  join public.sos_mission_assignments a on a.sos_id = r.sos_id
  join public.volunteer_applications v on v.firebase_uid = a.volunteer_firebase_uid and v.application_status = 'approved'
  where l.sos_id = p_reference
    and r.sos_status in ('assigned','en_route','assistance_in_progress')
    and l.observed_at > now() - interval '90 seconds'
    and (public.firebase_owner(r.citizen_firebase_uid) or public.firebase_owner(a.volunteer_firebase_uid));
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.read_sos_ai_runtime_budget(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='97539bfa4a733438ddee82caa1de70c1' then execute $definition$CREATE OR REPLACE FUNCTION public.read_sos_ai_runtime_budget(p_budget_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.sos_ai_runtime_budgets%rowtype; spent numeric; calls integer;
begin
  select * into b from public.sos_ai_runtime_budgets where budget_id=p_budget_id;
  if not found then
    return jsonb_build_object('available',false,'enabled',false,'limit_usd','0',
      'committed_usd','0','attempts',0,'max_calls',0,'expires_at',null);
  end if;
  select coalesce(sum(accounted_amount_usd),0),count(*)::integer into spent,calls
    from public.sos_ai_runtime_reservations where budget_id=b.budget_id;
  return jsonb_build_object('available',b.is_enabled and b.expires_at>clock_timestamp()
    and calls<b.max_calls and spent+.03<=b.budget_usd,'enabled',b.is_enabled,
    'limit_usd',b.budget_usd::text,'committed_usd',spent::text,'attempts',calls,
    'max_calls',b.max_calls,'expires_at',b.expires_at);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.refresh_local_flood_risk(text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='b145ad48c7a415dd55165a78d3128e44' then execute $definition$CREATE OR REPLACE FUNCTION public.refresh_local_flood_risk(p_area text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb;old public.local_flood_risk_state%rowtype;ep uuid;recipient record;s public.local_risk_push_state%rowtype;push_ok boolean;sev text;eid uuid;d jsonb;body text;begin
 perform pg_advisory_xact_lock(hashtextextended('local-risk:'||p_area,0));
 r:=public.compute_local_flood_risk(p_area);select * into old from public.local_flood_risk_state where area=p_area;
 ep:=case when old.area is null or old.result->>'level' is distinct from r->>'level' or (old.result->>'validUntil')::timestamptz<=now() then gen_random_uuid() else old.episode_id end;
 insert into public.local_flood_risk_state(area,result,episode_id) values(p_area,r,ep) on conflict(area) do update set result=excluded.result,episode_id=excluded.episode_id,updated_at=now();
 -- Keep an unsent episode's facts current without creating a duplicate notification.
 update public.app_notification_events e set notification_details=e.notification_details||r,notification_text=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end,expires_at=(r->>'validUntil')::timestamptz where e.notification_type='flood_risk' and e.area_name=p_area and e.notification_details->>'riskEpisode'=ep::text and r->>'level' in ('high','moderate') and e.read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=e.notification_id and q.delivered_at is not null);
 if r->>'level' not in ('high','moderate') then return;end if;
 sev:=case r->>'level' when 'high' then 'danger' else 'warning' end;
 for recipient in select distinct d.subscriber_firebase_uid as uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id where p.area_name=p_area and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=recipient.uid and event_key='risk:'||p_area||':'||ep::text) then continue;end if;
 select * into s from public.local_risk_push_state where recipient_uid=recipient.uid and area=p_area;
 push_ok:=(s.recipient_uid is null or old.area is null or (old.result->>'validUntil')::timestamptz<=now() or case r->>'level' when 'high' then 2 else 1 end > case old.result->>'level' when 'high' then 2 when 'moderate' then 1 else 0 end) and (r->>'level'='high' or s.last_pushed_at is null or s.last_pushed_at<=now()-interval '60 minutes');
 d:=r||jsonb_build_object('riskEpisode',ep,'pushEligible',push_ok);
 body:=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end;
 eid:=public.enqueue_app_notification(recipient.uid,'risk:'||p_area||':'||ep::text,'flood_risk',case r->>'level' when 'high' then 'High flood risk' else 'Moderate flood risk' end,body,null,p_area,sev,d,(r->>'validUntil')::timestamptz);
 if eid is not null and push_ok then insert into public.local_risk_push_state values(recipient.uid,p_area,r->>'level',now()) on conflict(recipient_uid,area) do update set last_level=excluded.last_level,last_pushed_at=excluded.last_pushed_at;end if;
 end loop;end $function$
$definition$; elsif source_hash='f34efb226da7e53e0c773856a73c4e05' then execute $definition$CREATE OR REPLACE FUNCTION public.refresh_local_flood_risk(p_area text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb;old public.local_flood_risk_state%rowtype;ep uuid;recipient record;s public.local_risk_push_state%rowtype;push_ok boolean;sev text;eid uuid;d jsonb;body text;begin
 perform pg_advisory_xact_lock(hashtextextended('local-risk:'||p_area,0));
 r:=public.compute_local_flood_risk(p_area);select * into old from public.local_flood_risk_state where area=p_area;
 ep:=case when old.area is null or old.result->>'level' is distinct from r->>'level' or (old.result->>'validUntil')::timestamptz<=now() then gen_random_uuid() else old.episode_id end;
 insert into public.local_flood_risk_state(area,result,episode_id) values(p_area,r,ep) on conflict(area) do update set result=excluded.result,episode_id=excluded.episode_id,updated_at=now();
 -- Keep an unsent episode's facts current without creating a duplicate notification.
 update public.app_notification_events e set notification_details=e.notification_details||r,notification_text=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end,expires_at=(r->>'validUntil')::timestamptz where e.notification_type='flood_risk' and e.area_name=p_area and e.notification_details->>'riskEpisode'=ep::text and r->>'level' in ('high','moderate') and e.read_at is null and not exists(select 1 from public.app_notification_deliveries q where q.notification_id=e.notification_id and q.delivered_at is not null);
 if r->>'level' not in ('high','moderate') then return;end if;
 sev:=case r->>'level' when 'high' then 'danger' else 'warning' end;
 for recipient in select distinct d.subscriber_firebase_uid as uid from public.citizen_push_devices d join public.citizen_weather_push_preferences p on p.push_device_id=d.push_device_id where p.area_name=p_area and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) loop
 if exists(select 1 from public.app_notification_events where recipient_firebase_uid=recipient.uid and event_key='risk:'||p_area||':'||ep::text) then continue;end if;
 select * into s from public.local_risk_push_state where recipient_uid=recipient.uid and area=p_area;
 push_ok:=(s.recipient_uid is null or old.area is null or (old.result->>'validUntil')::timestamptz<=now() or case r->>'level' when 'high' then 2 else 1 end > case old.result->>'level' when 'high' then 2 when 'moderate' then 1 else 0 end) and (r->>'level'='high' or s.last_pushed_at is null or s.last_pushed_at<=now()-interval '60 minutes');
 d:=r||jsonb_build_object('riskEpisode',ep,'pushEligible',push_ok);
 body:=case r->>'level' when 'high' then 'High' else 'Moderate' end||' flood risk detected near '||p_area||case when r->>'distanceKm' is null then '' else ' · '||round((r->>'distanceKm')::numeric,1)::text||' km from town centre' end;
 eid:=public.enqueue_app_notification(recipient.uid,'risk:'||p_area||':'||ep::text,'flood_risk',case r->>'level' when 'high' then 'High flood risk' else 'Moderate flood risk' end,body,null,p_area,sev,d,(r->>'validUntil')::timestamptz);
 if eid is not null and push_ok then insert into public.local_risk_push_state values(recipient.uid,p_area,r->>'level',now()) on conflict(recipient_uid,area) do update set last_level=excluded.last_level,last_pushed_at=excluded.last_pushed_at;end if;
 end loop;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.refresh_local_weather_preference()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0742ac8f0580eb98034b358607ce77e0' then execute $definition$CREATE OR REPLACE FUNCTION public.refresh_local_weather_preference()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if TG_OP='UPDATE' and new.area_name is not distinct from old.area_name then return new;end if;
 if exists(select 1 from public.local_risk_coverage where area=new.area_name) then perform public.refresh_local_flood_risk(new.area_name);end if;
 perform public.queue_rain_forecast_events(new.area_name);
 insert into public.app_notification_deliveries(notification_id,push_device_id)
 select e.notification_id,new.push_device_id from public.app_notification_events e join public.citizen_push_devices d on d.push_device_id=new.push_device_id
 where e.recipient_firebase_uid=d.subscriber_firebase_uid and e.area_name=new.area_name and e.notification_type in ('flood_risk','rain_forecast') and e.notification_details->>'pushEligible'='true'
 and public.local_weather_event_current(e.notification_id) and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and public.app_notification_device_role_matches(e.notification_id,d.app_role)
 on conflict(notification_id,push_device_id) do update set is_cancelled=false where public.app_notification_deliveries.delivered_at is null and public.app_notification_deliveries.delivery_attempt_count<5;
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where q.notification_id=e.notification_id and q.push_device_id=new.push_device_id and e.notification_type in ('flood_risk','rain_forecast') and e.area_name is distinct from new.area_name and q.delivered_at is null;
 return new;end $function$
$definition$; elsif source_hash='920c28c77bdd39c4d6db5bc3a9054b6b' then execute $definition$CREATE OR REPLACE FUNCTION public.refresh_local_weather_preference()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if TG_OP='UPDATE' and new.area_name is not distinct from old.area_name then return new;end if;
 if exists(select 1 from public.local_risk_coverage where area=new.area_name) then perform public.refresh_local_flood_risk(new.area_name);end if;
 perform public.queue_rain_forecast_events(new.area_name);
 insert into public.app_notification_deliveries(notification_id,push_device_id)
 select e.notification_id,new.push_device_id from public.app_notification_events e join public.citizen_push_devices d on d.push_device_id=new.push_device_id
 where e.recipient_firebase_uid=d.subscriber_firebase_uid and e.area_name=new.area_name and e.notification_type in ('flood_risk','rain_forecast') and e.notification_details->>'pushEligible'='true'
 and public.local_weather_event_current(e.notification_id) and public.app_push_role_allowed(d.subscriber_firebase_uid,d.app_role) and public.app_notification_device_role_matches(e.notification_id,d.app_role)
 on conflict(notification_id,push_device_id) do update set is_cancelled=false where public.app_notification_deliveries.delivered_at is null and public.app_notification_deliveries.delivery_attempt_count<5;
 update public.app_notification_deliveries q set is_cancelled=true from public.app_notification_events e where q.notification_id=e.notification_id and q.push_device_id=new.push_device_id and e.notification_type in ('flood_risk','rain_forecast') and e.area_name is distinct from new.area_name and q.delivered_at is null;
 return new;end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.registration_acquire(text,uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6aad7114aed340de469613a6440591b5' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_acquire(p_uid text, p_attempt uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare previous public.registration_locks%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  select * into previous from public.registration_locks where firebase_uid = p_uid for update;
  if previous.expires_at > now() then raise exception 'Submission is processing' using errcode = '55P03'; end if;
  insert into public.registration_locks(firebase_uid, submission_attempt_id, expires_at) values(p_uid, p_attempt, now() + interval '5 minutes')
    on conflict(firebase_uid) do update set submission_attempt_id = excluded.submission_attempt_id, expires_at = excluded.expires_at;
  return previous.submission_attempt_id;
end $function$
$definition$; elsif source_hash='e45884fb9865f2b8f33de9a778c31cd5' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_acquire(p_uid text, p_attempt uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare previous public.registration_locks%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  select * into previous from public.registration_locks where firebase_uid = p_uid for update;
  if previous.expires_at > now() then raise exception 'Submission is processing' using errcode = '55P03'; end if;
  insert into public.registration_locks(firebase_uid, submission_attempt_id, expires_at) values(p_uid, p_attempt, now() + interval '5 minutes')
    on conflict(firebase_uid) do update set submission_attempt_id = excluded.submission_attempt_id, expires_at = excluded.expires_at;
  return previous.submission_attempt_id;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.registration_finish(text,uuid,jsonb,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='535096d1435b5293b652e93e0bdf001d' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_finish(p_uid text, p_attempt uuid, p_profile jsonb, p_paths jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.volunteer_applications%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  if not exists(select 1 from public.registration_locks where firebase_uid=p_uid and submission_attempt_id=p_attempt and expires_at>now()) then
    raise exception 'Submission lease expired' using errcode = '55P03';
  end if;
  select * into existing from public.volunteer_applications where firebase_uid=p_uid;
  if existing.firebase_uid is not null then
    if existing.submission_attempt_id = p_attempt then return; end if;
    raise exception 'Application already exists' using errcode = '23505';
  end if;
  insert into public.volunteer_applications(firebase_uid, profile_data, application_status, submission_attempt_id, document_paths)
    values(p_uid, p_profile, 'pending', p_attempt, p_paths);
end $function$
$definition$; elsif source_hash='343c3860701b478058c5e220ad50c284' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_finish(p_uid text, p_attempt uuid, p_profile jsonb, p_paths jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare existing public.volunteer_applications%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_uid, 0));
  if not exists(select 1 from public.registration_locks where firebase_uid=p_uid and submission_attempt_id=p_attempt and expires_at>now()) then
    raise exception 'Submission lease expired' using errcode = '55P03';
  end if;
  select * into existing from public.volunteer_applications where firebase_uid=p_uid;
  if existing.firebase_uid is not null then
    if existing.submission_attempt_id = p_attempt then return; end if;
    raise exception 'Application already exists' using errcode = '23505';
  end if;
  insert into public.volunteer_applications(firebase_uid, profile_data, application_status, submission_attempt_id, document_paths)
    values(p_uid, p_profile, 'pending', p_attempt, p_paths);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.registration_release(text,uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4010e375673a79781333c2b8de8bdefa' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_release(p_uid text, p_attempt uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from public.registration_locks where firebase_uid=p_uid and submission_attempt_id=p_attempt
$function$
$definition$; elsif source_hash='284c967e6b36a9b6007b3bcc2c4e8f1a' then execute $definition$CREATE OR REPLACE FUNCTION public.registration_release(p_uid text, p_attempt uuid)
 RETURNS void
 LANGUAGE sql
 SET search_path TO ''
AS $function$
  delete from public.registration_locks where firebase_uid=p_uid and submission_attempt_id=p_attempt
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.reserve_rescue_route(uuid,text,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='24cfaa1308e009ee0e7ba055854df593' then execute $definition$CREATE OR REPLACE FUNCTION public.reserve_rescue_route(p_reference uuid, p_actor_uid text, p_has_estimate boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := p_actor_uid;
  audience text;
  day_key date := (now() at time zone 'UTC')::date;
  submitted_point jsonb;
  target_lat double precision;
  target_lng double precision;
  fix public.sos_live_locations%rowtype;
  owner_uid text;
  assigned_uid text;
begin
  select r.citizen_firebase_uid, a.volunteer_firebase_uid, r.original_report_data->'location'->'point'
    into owner_uid, assigned_uid, submitted_point
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.sos_id = r.sos_id
    join public.volunteer_applications v on v.firebase_uid = a.volunteer_firebase_uid and v.application_status = 'approved'
    where r.sos_id = p_reference and r.sos_status in ('assigned','en_route','assistance_in_progress')
    for share of r;
  if actor is null or not found then return jsonb_build_object('state','unavailable'); end if;
  audience := case when actor = owner_uid then 'citizen' when actor = assigned_uid then 'volunteer'
    when exists (select 1 from public.sos_reviewers where firebase_uid = actor) then 'admin' end;
  if audience is null then return jsonb_build_object('state','unavailable'); end if;
  select * into fix from public.sos_live_locations
    where sos_id = p_reference and participant_role = 'volunteer'
      and observed_at > now() - interval '30 seconds' and accuracy_meters <= 200;
  if not found then return jsonb_build_object('state','waiting_for_volunteer_gps'); end if;
  if jsonb_typeof(submitted_point->'lat') is distinct from 'number'
    or jsonb_typeof(submitted_point->'lng') is distinct from 'number' then
    return jsonb_build_object('state','missing_destination');
  end if;
  target_lat := (submitted_point->>'lat')::double precision;
  target_lng := (submitted_point->>'lng')::double precision;
  if abs(target_lat) > 90 or abs(target_lng) > 180 then
    return jsonb_build_object('state','missing_destination');
  end if;
  -- Avoid a meaningless road route when both devices report nearly the same point.
  if power(target_lat - fix.latitude, 2)
    + power((target_lng - fix.longitude) * cos(radians(fix.latitude)), 2) <= power(15.0 / 111195, 2) then
    return jsonb_build_object('state','positions_close');
  end if;

  insert into public.rescue_route_cooldown as c values (p_reference, audience, now(), fix.latitude, fix.longitude, target_lat, target_lng)
    on conflict on constraint rescue_route_cooldown_pkey do update set requested_at = excluded.requested_at,
      origin_latitude = excluded.origin_latitude, origin_longitude = excluded.origin_longitude, destination_latitude = excluded.destination_latitude, destination_longitude = excluded.destination_longitude
    where c.requested_at <= now() - interval '60 seconds'
      and (not p_has_estimate or c.requested_at <= now() - interval '3 minutes'
        or abs(c.origin_latitude - excluded.origin_latitude) >= 0.001
        or abs(c.origin_longitude - excluded.origin_longitude) >= 0.001
        or c.destination_latitude is null or c.destination_longitude is null
        or abs(c.destination_latitude - excluded.destination_latitude) >= 0.001
        or abs(c.destination_longitude - excluded.destination_longitude) >= 0.001);
  if not found then return jsonb_build_object('state', case when p_has_estimate then 'unchanged' else 'cooldown' end); end if;
  insert into public.rescue_route_budget as b values (day_key, 1)
    on conflict(utc_day) do update set request_count = b.request_count + 1 where b.request_count < 100;
  if not found then return jsonb_build_object('state','daily_limit'); end if;
  return jsonb_build_object('state','reserved', 'origin', jsonb_build_object('lat', fix.latitude, 'lng', fix.longitude),
    'destination', jsonb_build_object('lat', target_lat, 'lng', target_lng), 'destinationKind', 'submitted_sos');
end;
$function$
$definition$; elsif source_hash='f21675944bda56f1941075c98e637129' then execute $definition$CREATE OR REPLACE FUNCTION public.reserve_rescue_route(p_reference uuid, p_actor_uid text, p_has_estimate boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := p_actor_uid;
  audience text;
  day_key date := (now() at time zone 'UTC')::date;
  submitted_point jsonb;
  target_lat double precision;
  target_lng double precision;
  fix public.sos_live_locations%rowtype;
  owner_uid text;
  assigned_uid text;
begin
  select r.citizen_firebase_uid, a.volunteer_firebase_uid, r.original_report_data->'location'->'point'
    into owner_uid, assigned_uid, submitted_point
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.sos_id = r.sos_id
    join public.volunteer_applications v on v.firebase_uid = a.volunteer_firebase_uid and v.application_status = 'approved'
    where r.sos_id = p_reference and r.sos_status in ('assigned','en_route','assistance_in_progress')
    for share of r;
  if actor is null or not found then return jsonb_build_object('state','unavailable'); end if;
  audience := case when actor = owner_uid then 'citizen' when actor = assigned_uid then 'volunteer'
    when exists (select 1 from public.sos_reviewers where firebase_uid = actor) then 'admin' end;
  if audience is null then return jsonb_build_object('state','unavailable'); end if;
  select * into fix from public.sos_live_locations
    where sos_id = p_reference and participant_role = 'volunteer'
      and observed_at > now() - interval '30 seconds' and accuracy_meters <= 200;
  if not found then return jsonb_build_object('state','waiting_for_volunteer_gps'); end if;
  if jsonb_typeof(submitted_point->'lat') is distinct from 'number'
    or jsonb_typeof(submitted_point->'lng') is distinct from 'number' then
    return jsonb_build_object('state','missing_destination');
  end if;
  target_lat := (submitted_point->>'lat')::double precision;
  target_lng := (submitted_point->>'lng')::double precision;
  if abs(target_lat) > 90 or abs(target_lng) > 180 then
    return jsonb_build_object('state','missing_destination');
  end if;
  -- Avoid a meaningless road route when both devices report nearly the same point.
  if power(target_lat - fix.latitude, 2)
    + power((target_lng - fix.longitude) * cos(radians(fix.latitude)), 2) <= power(15.0 / 111195, 2) then
    return jsonb_build_object('state','positions_close');
  end if;

  insert into public.rescue_route_cooldown as c values (p_reference, audience, now(), fix.latitude, fix.longitude, target_lat, target_lng)
    on conflict on constraint rescue_route_cooldown_pkey do update set requested_at = excluded.requested_at,
      origin_latitude = excluded.origin_latitude, origin_longitude = excluded.origin_longitude, destination_latitude = excluded.destination_latitude, destination_longitude = excluded.destination_longitude
    where c.requested_at <= now() - interval '60 seconds'
      and (not p_has_estimate or c.requested_at <= now() - interval '3 minutes'
        or abs(c.origin_latitude - excluded.origin_latitude) >= 0.001
        or abs(c.origin_longitude - excluded.origin_longitude) >= 0.001
        or c.destination_latitude is null or c.destination_longitude is null
        or abs(c.destination_latitude - excluded.destination_latitude) >= 0.001
        or abs(c.destination_longitude - excluded.destination_longitude) >= 0.001);
  if not found then return jsonb_build_object('state', case when p_has_estimate then 'unchanged' else 'cooldown' end); end if;
  insert into public.rescue_route_budget as b values (day_key, 1)
    on conflict(utc_day) do update set request_count = b.request_count + 1 where b.request_count < 100;
  if not found then return jsonb_build_object('state','daily_limit'); end if;
  return jsonb_build_object('state','reserved', 'origin', jsonb_build_object('lat', fix.latitude, 'lng', fix.longitude),
    'destination', jsonb_build_object('lat', target_lat, 'lng', target_lng), 'destinationKind', 'submitted_sos');
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.reserve_sos_ai_runtime_call(text,uuid,uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f30a10e069ca969f2f9ef4d58080af8c' then execute $definition$CREATE OR REPLACE FUNCTION public.reserve_sos_ai_runtime_call(p_budget_id text, p_job_id uuid, p_lease_token uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b public.sos_ai_runtime_budgets%rowtype; j public.sos_ai_jobs%rowtype;
  r public.citizen_sos_requests%rowtype; v public.sos_ai_input_versions%rowtype; reservation uuid;
begin
  -- Serializes all replicas sharing an allowance, including settlement releases.
  select * into b from public.sos_ai_runtime_budgets where budget_id=p_budget_id for update;
  if not found or not (public.read_sos_ai_runtime_budget(p_budget_id)->>'available')::boolean then
    raise exception 'Runtime allowance unavailable.' using errcode='PT409';
  end if;
  -- Existing application commands use report -> job ordering.
  select * into r from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_jobs where job_id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where job_id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where sos_id=r.sos_id;
  if r.sos_id is null or r.sos_status is distinct from 'under_review' or j.job_id is null
    or j.job_origin is distinct from 'submission' or j.job_status is distinct from 'processing'
    or j.processing_attempt_count is distinct from 1 or j.lease_token is distinct from p_lease_token
    or j.lease_token is null or j.lease_expires_at is null or j.lease_expires_at<=clock_timestamp()
    or b.expires_at<=clock_timestamp()
    or j.evidence_sealed_at is null or j.input_version is distinct from v.input_version
    or j.original_report_hash is distinct from v.original_report_hash then
    raise exception 'Runtime job unavailable.' using errcode='PT409';
  end if;
  insert into public.sos_ai_runtime_reservations(budget_id,job_id)
    values(b.budget_id,j.job_id) returning reservation_id into reservation;
  return reservation;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.retain_official_weather_warning_history()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='9598c45c701ffb8a373791020b8796d0' then execute $definition$CREATE OR REPLACE FUNCTION public.retain_official_weather_warning_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if old.warnings_fetched_at is not null and new.warnings_fetched_at <= old.warnings_fetched_at then
    new.warning_data := old.warning_data;
    new.selangor_warning_data := old.selangor_warning_data;
    new.warnings_fetched_at := old.warnings_fetched_at;
    return new;
  end if;

  -- Keep withdrawn and expired snapshots separate from the active feed.
  select coalesce(jsonb_agg(entry order by entry->>'validTo' desc, entry), '[]'::jsonb)
    into new.previous_selangor_warning_data
  from (
    select entry
    from (
      select distinct entry
      from jsonb_array_elements(old.previous_selangor_warning_data || coalesce(old.selangor_warning_data, '[]'::jsonb)) as history(entry)
      where not coalesce(new.selangor_warning_data, '[]'::jsonb) @> jsonb_build_array(entry)
    ) as archived
    order by entry->>'validTo' desc, entry
    limit 100
  ) as recent;
  return new;
end;
$function$
$definition$; elsif source_hash='31463130496552d25f5e243f81f3aea3' then execute $definition$CREATE OR REPLACE FUNCTION public.retain_official_weather_warning_history()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if old.warnings_fetched_at is not null and new.warnings_fetched_at <= old.warnings_fetched_at then
    new.warning_data := old.warning_data;
    new.selangor_warning_data := old.selangor_warning_data;
    new.warnings_fetched_at := old.warnings_fetched_at;
    return new;
  end if;

  -- Keep withdrawn and expired snapshots separate from the active feed.
  select coalesce(jsonb_agg(entry order by entry->>'validTo' desc, entry), '[]'::jsonb)
    into new.previous_selangor_warning_data
  from (
    select entry
    from (
      select distinct entry
      from jsonb_array_elements(old.previous_selangor_warning_data || coalesce(old.selangor_warning_data, '[]'::jsonb)) as history(entry)
      where not coalesce(new.selangor_warning_data, '[]'::jsonb) @> jsonb_build_array(entry)
    ) as archived
    order by entry->>'validTo' desc, entry
    limit 100
  ) as recent;
  return new;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.review_citizen_sos_with_priority(uuid,text,text,text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='704322e387da02618cb32641af005d8b' then execute $definition$CREATE OR REPLACE FUNCTION public.review_citizen_sos_with_priority(p_reference uuid, p_decision text, p_note text, p_priority text DEFAULT NULL::text, p_priority_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  suggested record;
  confirmed text;
  explanation text := nullif(btrim(p_priority_reason),'');
begin
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
  perform 1 from public.citizen_sos_requests where sos_id=p_reference and sos_status='under_review' for update;
  if not found then raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode='40001'; end if;
  if p_decision='approved' then
    select * into strict suggested from public.sos_priority_snapshot(p_reference);
    confirmed := coalesce(p_priority, suggested.level);
    if p_priority is not null and p_priority not in ('high','medium','low') or length(explanation)>1000 or
       (confirmed <> suggested.level and explanation is null) then
      raise exception 'Choose a priority and explain any change from the suggestion.' using errcode='22023';
    end if;
  end if;
  perform public.apply_citizen_sos_review(p_reference,p_decision,p_note);
  if p_decision='approved' then
    update public.sos_review_decisions set suggested_priority=suggested.level, confirmed_priority=confirmed,
      priority_reason=coalesce(explanation,suggested.reason) where sos_id=p_reference;
  end if;
end;
$function$
$definition$; elsif source_hash='6fbe265ce6707e5554988b4832c706f3' then execute $definition$CREATE OR REPLACE FUNCTION public.review_citizen_sos_with_priority(p_reference uuid, p_decision text, p_note text, p_priority text DEFAULT NULL::text, p_priority_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  suggested record;
  confirmed text;
  explanation text := nullif(btrim(p_priority_reason),'');
begin
  if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
  perform 1 from public.citizen_sos_requests where sos_id=p_reference and sos_status='under_review' for update;
  if not found then raise exception 'Request already reviewed or unavailable. Refresh the queue.' using errcode='40001'; end if;
  if p_decision='approved' then
    select * into strict suggested from public.sos_priority_snapshot(p_reference);
    confirmed := coalesce(p_priority, suggested.level);
    if p_priority is not null and p_priority not in ('high','medium','low') or length(explanation)>1000 or
       (confirmed <> suggested.level and explanation is null) then
      raise exception 'Choose a priority and explain any change from the suggestion.' using errcode='22023';
    end if;
  end if;
  perform public.apply_citizen_sos_review(p_reference,p_decision,p_note);
  if p_decision='approved' then
    update public.sos_review_decisions set suggested_priority=suggested.level, confirmed_priority=confirmed,
      priority_reason=coalesce(explanation,suggested.reason) where sos_id=p_reference;
  end if;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.review_sos_ai_resources(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='7a208a0b4c57b883f92ae91e62f9936b' then execute $definition$CREATE OR REPLACE FUNCTION public.review_sos_ai_resources(p_assessment_id uuid, p_review_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.sos_ai_assessments%rowtype; review public.sos_ai_resource_reviews%rowtype;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if length(coalesce(p_review_note,''))>1000 then raise exception 'Review note too long.' using errcode='22023'; end if;
 perform 1 from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_assessments where assessment_id=p_assessment_id) for update;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.sos_id=a1.sos_id and v.input_version=a1.input_version
  join public.sos_ai_jobs j on j.job_id=a1.job_id and j.job_status='succeeded' where a1.assessment_id=p_assessment_id;
 if a.assessment_id is null or public.sos_ai_evidence_stale(a.assessment_data->'evidence_bundle') then raise exception 'Assessment changed or evidence expired. Refresh.' using errcode='PT409'; end if;
 insert into public.sos_ai_resource_reviews(assessment_id,reviewer_firebase_uid,review_note) values(a.assessment_id,auth.jwt()->>'sub',btrim(coalesce(p_review_note,''))) on conflict(assessment_id) do nothing;
 select * into strict review from public.sos_ai_resource_reviews where assessment_id=a.assessment_id;
 return jsonb_build_object('assessment_id',a.assessment_id,'resources_reviewed',true,'reviewed_at',review.reviewed_at);
end $function$
$definition$; elsif source_hash='bccbc82a8f0355ac434e6b6180207e3f' then execute $definition$CREATE OR REPLACE FUNCTION public.review_sos_ai_resources(p_assessment_id uuid, p_review_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.sos_ai_assessments%rowtype; review public.sos_ai_resource_reviews%rowtype;
begin
 if not public.can_review_citizen_sos() then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 if length(coalesce(p_review_note,''))>1000 then raise exception 'Review note too long.' using errcode='22023'; end if;
 perform 1 from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_assessments where assessment_id=p_assessment_id) for update;
 select a1.* into a from public.sos_ai_assessments a1 join public.sos_ai_input_versions v on v.sos_id=a1.sos_id and v.input_version=a1.input_version
  join public.sos_ai_jobs j on j.job_id=a1.job_id and j.job_status='succeeded' where a1.assessment_id=p_assessment_id;
 if a.assessment_id is null or public.sos_ai_evidence_stale(a.assessment_data->'evidence_bundle') then raise exception 'Assessment changed or evidence expired. Refresh.' using errcode='PT409'; end if;
 insert into public.sos_ai_resource_reviews(assessment_id,reviewer_firebase_uid,review_note) values(a.assessment_id,auth.jwt()->>'sub',btrim(coalesce(p_review_note,''))) on conflict(assessment_id) do nothing;
 select * into strict review from public.sos_ai_resource_reviews where assessment_id=a.assessment_id;
 return jsonb_build_object('assessment_id',a.assessment_id,'resources_reviewed',true,'reviewed_at',review.reviewed_at);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.send_sos_message(uuid,uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='38d45f59224924dab83e2a2568e96393' then execute $definition$CREATE OR REPLACE FUNCTION public.send_sos_message(p_reference uuid, p_client_id uuid, p_text text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  context jsonb;
  actor text := auth.jwt()->>'sub';
  clean_text text := btrim(p_text);
  message public.sos_messages%rowtype;
begin
  -- Authorize before checking duplicate keys, including completed retries.
  context := public.sos_communication_context(p_reference);
  if p_client_id is null or clean_text is null or char_length(clean_text) not between 1 and 2000 then
    raise exception 'Provide a message of 1 to 2000 characters and a client ID.' using errcode = '22023';
  end if;
  select * into message from public.sos_messages where sos_id = p_reference and sender_firebase_uid = actor and client_message_id = p_client_id;
  if found then
    if message.message_text is distinct from clean_text then
      raise exception 'This message ID was already used.' using errcode = 'PT409';
    end if;
  else
    if not (context->>'canSend')::boolean then
      raise exception 'This conversation is read-only.' using errcode = 'PT409';
    end if;
    insert into public.sos_messages(sos_id,sender_firebase_uid,sender_role,client_message_id,message_text)
      values (p_reference,actor,context->>'actorRole',p_client_id,clean_text) returning * into message;
  end if;
  return jsonb_build_object('id',message.message_id,'senderRole',message.sender_role,'text',message.message_text,'at',message.created_at);
end;
$function$
$definition$; elsif source_hash='e3b6ae880dca465bf4f2c4d6f368515a' then execute $definition$CREATE OR REPLACE FUNCTION public.send_sos_message(p_reference uuid, p_client_id uuid, p_text text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  context jsonb;
  actor text := auth.jwt()->>'sub';
  clean_text text := btrim(p_text);
  message public.sos_messages%rowtype;
begin
  -- Authorize before checking duplicate keys, including completed retries.
  context := public.sos_communication_context(p_reference);
  if p_client_id is null or clean_text is null or char_length(clean_text) not between 1 and 2000 then
    raise exception 'Provide a message of 1 to 2000 characters and a client ID.' using errcode = '22023';
  end if;
  select * into message from public.sos_messages where sos_id = p_reference and sender_firebase_uid = actor and client_message_id = p_client_id;
  if found then
    if message.message_text is distinct from clean_text then
      raise exception 'This message ID was already used.' using errcode = 'PT409';
    end if;
  else
    if not (context->>'canSend')::boolean then
      raise exception 'This conversation is read-only.' using errcode = 'PT409';
    end if;
    insert into public.sos_messages(sos_id,sender_firebase_uid,sender_role,client_message_id,message_text)
      values (p_reference,actor,context->>'actorRole',p_client_id,clean_text) returning * into message;
  end if;
  return jsonb_build_object('id',message.message_id,'senderRole',message.sender_role,'text',message.message_text,'at',message.created_at);
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.set_app_push_device(text,text,text,text,boolean,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0a9c8989c0516c9b7fabae8cc9e0f39c' then execute $definition$CREATE OR REPLACE FUNCTION public.set_app_push_device(p_uid text, p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean, p_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare saved boolean; device uuid;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_role is null or p_role not in ('citizen','volunteer','admin') then
    raise exception 'Invalid notification role.' using errcode='22023';
  end if;
  -- Disabling remains possible after operational eligibility is withdrawn.
  if p_enabled is true and not public.app_push_role_allowed(p_uid,p_role) then
    raise exception 'Notification access is unavailable for this role.' using errcode='42501';
  end if;
  saved:=public.set_citizen_push_device(p_uid,p_endpoint,p_p256dh,p_auth,p_enabled);
  if saved then
    update public.citizen_push_devices set app_role=p_role
      where subscriber_firebase_uid=p_uid and push_endpoint=p_endpoint and push_public_key=p_p256dh and push_auth_secret=p_auth returning push_device_id into device;
    if p_role<>'citizen' then
      delete from public.citizen_push_queue where push_device_id=device;
    end if;
    -- A newly enabled device can receive still-valid unread events, never private
    -- history merely because its endpoint existed for a previous account.
    insert into public.app_notification_deliveries(notification_id,push_device_id)
      select n.notification_id,device from public.app_notification_events n where n.recipient_firebase_uid=p_uid
        and coalesce(n.notification_details->>'pushEligible','true')<>'false' and n.read_at is null and n.expires_at>now() and public.app_notification_recipient_allowed(n.notification_id,p_uid)
        and public.app_notification_device_role_matches(n.notification_id,p_role)
        and (n.notification_type not in ('monitoring_water','monitoring_rainfall','pps') or exists(
          select 1 from public.citizen_weather_push_preferences p where p.push_device_id=device and p.area_name=n.area_name))
      on conflict(notification_id,push_device_id) do nothing;
  end if;
  return saved;
end $function$
$definition$; elsif source_hash='64a13dc2acf13fb8c01f04153e2e3f94' then execute $definition$CREATE OR REPLACE FUNCTION public.set_app_push_device(p_uid text, p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean, p_role text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare saved boolean; device uuid;
begin
  if not public.firebase_owner(p_uid) then raise exception 'Sign-in required.' using errcode='42501'; end if;
  if p_role is null or p_role not in ('citizen','volunteer','admin') then
    raise exception 'Invalid notification role.' using errcode='22023';
  end if;
  -- Disabling remains possible after operational eligibility is withdrawn.
  if p_enabled is true and not public.app_push_role_allowed(p_uid,p_role) then
    raise exception 'Notification access is unavailable for this role.' using errcode='42501';
  end if;
  saved:=public.set_citizen_push_device(p_uid,p_endpoint,p_p256dh,p_auth,p_enabled);
  if saved then
    update public.citizen_push_devices set app_role=p_role
      where subscriber_firebase_uid=p_uid and push_endpoint=p_endpoint and push_public_key=p_p256dh and push_auth_secret=p_auth returning push_device_id into device;
    if p_role<>'citizen' then
      delete from public.citizen_push_queue where push_device_id=device;
    end if;
    -- A newly enabled device can receive still-valid unread events, never private
    -- history merely because its endpoint existed for a previous account.
    insert into public.app_notification_deliveries(notification_id,push_device_id)
      select n.notification_id,device from public.app_notification_events n where n.recipient_firebase_uid=p_uid
        and coalesce(n.notification_details->>'pushEligible','true')<>'false' and n.read_at is null and n.expires_at>now() and public.app_notification_recipient_allowed(n.notification_id,p_uid)
        and public.app_notification_device_role_matches(n.notification_id,p_role)
        and (n.notification_type not in ('monitoring_water','monitoring_rainfall','pps') or exists(
          select 1 from public.citizen_weather_push_preferences p where p.push_device_id=device and p.area_name=n.area_name))
      on conflict(notification_id,push_device_id) do nothing;
  end if;
  return saved;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.set_citizen_push_device(text,text,text,text,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='678ed5b4e2c72a9ba9750642a6f81a25' then execute $definition$CREATE OR REPLACE FUNCTION public.set_citizen_push_device(p_uid text, p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode = '42501';
  end if;
  if p_enabled is null or p_endpoint is null or length(p_endpoint) > 2048
    or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[^[:space:]#]+$'
    or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{87}$'
    or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'Invalid or unsupported push subscription' using errcode = '22023';
  end if;
  if not p_enabled then
    delete from public.citizen_push_devices
      where subscriber_firebase_uid = p_uid and push_endpoint = p_endpoint and push_auth_secret = p_auth and push_public_key = p_p256dh;
    return false;
  end if;
  -- Replace ownership and discard old pending messages when the same browser changes accounts.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_endpoint, 0));
  delete from public.citizen_push_devices
    where push_endpoint = p_endpoint and subscriber_firebase_uid <> p_uid and push_auth_secret = p_auth and push_public_key = p_p256dh;
  insert into public.citizen_push_devices(subscriber_firebase_uid, push_endpoint, push_public_key, push_auth_secret)
    values (p_uid, p_endpoint, p_p256dh, p_auth)
    on conflict(push_endpoint) do nothing;
  return exists (select 1 from public.citizen_push_devices
    where push_endpoint = p_endpoint and subscriber_firebase_uid = p_uid and push_auth_secret = p_auth and push_public_key = p_p256dh);
end;
$function$
$definition$; elsif source_hash='094efdf6bc114fd925e143db81211f09' then execute $definition$CREATE OR REPLACE FUNCTION public.set_citizen_push_device(p_uid text, p_endpoint text, p_p256dh text, p_auth text, p_enabled boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode = '42501';
  end if;
  if p_enabled is null or p_endpoint is null or length(p_endpoint) > 2048
    or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[^[:space:]#]+$'
    or p_p256dh is null or p_p256dh !~ '^[A-Za-z0-9_-]{87}$'
    or p_auth is null or p_auth !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'Invalid or unsupported push subscription' using errcode = '22023';
  end if;
  if not p_enabled then
    delete from public.citizen_push_devices
      where subscriber_firebase_uid = p_uid and push_endpoint = p_endpoint and push_auth_secret = p_auth and push_public_key = p_p256dh;
    return false;
  end if;
  -- Replace ownership and discard old pending messages when the same browser changes accounts.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_endpoint, 0));
  delete from public.citizen_push_devices
    where push_endpoint = p_endpoint and subscriber_firebase_uid <> p_uid and push_auth_secret = p_auth and push_public_key = p_p256dh;
  insert into public.citizen_push_devices(subscriber_firebase_uid, push_endpoint, push_public_key, push_auth_secret)
    values (p_uid, p_endpoint, p_p256dh, p_auth)
    on conflict(push_endpoint) do nothing;
  return exists (select 1 from public.citizen_push_devices
    where push_endpoint = p_endpoint and subscriber_firebase_uid = p_uid and push_auth_secret = p_auth and push_public_key = p_p256dh);
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.set_citizen_weather_area(text,text,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f936813d718633b239df4a74fdade02a' then execute $definition$CREATE OR REPLACE FUNCTION public.set_citizen_weather_area(p_uid text, p_endpoint text, p_area text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare selected_device uuid; selected_district text;
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode='42501';
  end if;
  selected_district := public.citizen_weather_district(p_area);
  if selected_district is null then
    raise exception 'Unknown selected town' using errcode='22023';
  end if;
  select push_device_id into selected_device from public.citizen_push_devices
    where subscriber_firebase_uid=p_uid and push_endpoint=p_endpoint for update;
  if selected_device is null then return false; end if;
  insert into public.citizen_weather_push_preferences(push_device_id, area_name, district_name)
    values(selected_device, p_area, selected_district)
    on conflict(push_device_id) do update set area_name=excluded.area_name, district_name=excluded.district_name;
  -- A queued warning for the old town must not arrive after changing town.
  update public.citizen_weather_push_deliveries set is_cancelled=true
    where push_device_id=selected_device and area_name<>p_area and delivered_at is null;
  return true;
end $function$
$definition$; elsif source_hash='2bbfe182f0b9bb31a99ccffd737e74d5' then execute $definition$CREATE OR REPLACE FUNCTION public.set_citizen_weather_area(p_uid text, p_endpoint text, p_area text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare selected_device uuid; selected_district text;
begin
  if not public.firebase_owner(p_uid) then
    raise exception 'Citizen sign-in required' using errcode='42501';
  end if;
  selected_district := public.citizen_weather_district(p_area);
  if selected_district is null then
    raise exception 'Unknown selected town' using errcode='22023';
  end if;
  select push_device_id into selected_device from public.citizen_push_devices
    where subscriber_firebase_uid=p_uid and push_endpoint=p_endpoint for update;
  if selected_device is null then return false; end if;
  insert into public.citizen_weather_push_preferences(push_device_id, area_name, district_name)
    values(selected_device, p_area, selected_district)
    on conflict(push_device_id) do update set area_name=excluded.area_name, district_name=excluded.district_name;
  -- A queued warning for the old town must not arrive after changing town.
  update public.citizen_weather_push_deliveries set is_cancelled=true
    where push_device_id=selected_device and area_name<>p_area and delivered_at is null;
  return true;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.set_saved_sos_ai_evidence(uuid,uuid,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='ffc14884130daa3961cc394e7939a488' then execute $definition$CREATE OR REPLACE FUNCTION public.set_saved_sos_ai_evidence(p_job_id uuid, p_lease_token uuid, p_evidence_bundle jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
    or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
    or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
    or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
    raise exception 'Invalid evidence snapshot.' using errcode='22023';
  end if;
  select * into r from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_jobs where job_id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where job_id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where sos_id=r.sos_id;
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false)
    or r.sos_status is distinct from 'under_review' or j.job_id is null or j.job_origin<>'submission'
    or j.job_status<>'processing' or j.processing_attempt_count<>1 or j.lease_token is distinct from p_lease_token
    or j.lease_expires_at<=clock_timestamp() or j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
    raise exception 'Saved submission changed or lease unavailable.' using errcode='PT409';
  end if;
  if j.evidence_sealed_at is not null then
    if j.evidence_bundle is distinct from p_evidence_bundle then
      raise exception 'Processing evidence is already sealed.' using errcode='PT409';
    end if;
    return j.evidence_bundle;
  end if;
  update public.sos_ai_jobs set evidence_bundle=p_evidence_bundle,evidence_sealed_at=clock_timestamp(),updated_at=clock_timestamp() where job_id=j.job_id;
  return p_evidence_bundle;
end $function$
$definition$; elsif source_hash='55e1be9f914a22021822ee3a59d14f56' then execute $definition$CREATE OR REPLACE FUNCTION public.set_saved_sos_ai_evidence(p_job_id uuid, p_lease_token uuid, p_evidence_bundle jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.citizen_sos_requests%rowtype; j public.sos_ai_jobs%rowtype; v public.sos_ai_input_versions%rowtype;
begin
  if jsonb_typeof(p_evidence_bundle) is distinct from 'object'
    or jsonb_typeof(p_evidence_bundle->'items') is distinct from 'array'
    or jsonb_typeof(p_evidence_bundle->'limitations') is distinct from 'array'
    or octet_length(p_evidence_bundle::text)>32768 or jsonb_array_length(p_evidence_bundle->'items')>30 then
    raise exception 'Invalid evidence snapshot.' using errcode='22023';
  end if;
  select * into r from public.citizen_sos_requests where sos_id=(select sos_id from public.sos_ai_jobs where job_id=p_job_id) for update;
  select * into j from public.sos_ai_jobs where job_id=p_job_id for update;
  select * into v from public.sos_ai_input_versions where sos_id=r.sos_id;
  if not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false)
    or r.sos_status is distinct from 'under_review' or j.job_id is null or j.job_origin<>'submission'
    or j.job_status<>'processing' or j.processing_attempt_count<>1 or j.lease_token is distinct from p_lease_token
    or j.lease_expires_at<=clock_timestamp() or j.input_version is distinct from v.input_version or j.original_report_hash is distinct from v.original_report_hash then
    raise exception 'Saved submission changed or lease unavailable.' using errcode='PT409';
  end if;
  if j.evidence_sealed_at is not null then
    if j.evidence_bundle is distinct from p_evidence_bundle then
      raise exception 'Processing evidence is already sealed.' using errcode='PT409';
    end if;
    return j.evidence_bundle;
  end if;
  update public.sos_ai_jobs set evidence_bundle=p_evidence_bundle,evidence_sealed_at=clock_timestamp(),updated_at=clock_timestamp() where job_id=j.job_id;
  return p_evidence_bundle;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.set_volunteer_display_code()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='1066df426a92f5267c47e74558bc05e0' then execute $definition$CREATE OR REPLACE FUNCTION public.set_volunteer_display_code()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  existing_code text;
begin
  if tg_op = 'UPDATE' then
    existing_code := old.profile_data->>'volunteerCode';
  end if;
  if existing_code is null and new.application_status = 'approved' then
    existing_code := nextval('public.volunteer_display_code_seq'::regclass)::text;
  end if;
  if existing_code is not null then
    new.profile_data := jsonb_set(new.profile_data, '{volunteerCode}', to_jsonb(existing_code));
  else
    new.profile_data := new.profile_data - 'volunteerCode';
  end if;
  return new;
end;
$function$
$definition$; elsif source_hash='bca4a0d870354faaff7fee64c0b872b5' then execute $definition$CREATE OR REPLACE FUNCTION public.set_volunteer_display_code()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  existing_code text;
begin
  if tg_op = 'UPDATE' then
    existing_code := old.profile_data->>'volunteerCode';
  end if;
  if existing_code is null and new.application_status = 'approved' then
    existing_code := nextval('public.volunteer_display_code_seq'::regclass)::text;
  end if;
  if existing_code is not null then
    new.profile_data := jsonb_set(new.profile_data, '{volunteerCode}', to_jsonb(existing_code));
  else
    new.profile_data := new.profile_data - 'volunteerCode';
  end if;
  return new;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.settle_sos_ai_runtime_call(uuid,numeric)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='abeb538be45b485ca91eebd5d40b566e' then execute $definition$CREATE OR REPLACE FUNCTION public.settle_sos_ai_runtime_call(p_reservation_id uuid, p_actual_usd numeric)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare identity text; reservation public.sos_ai_runtime_reservations%rowtype;
begin
  if p_actual_usd is null or not (p_actual_usd between 0 and .03) then
    raise exception 'Invalid runtime settlement.' using errcode='22023';
  end if;
  select budget_id into identity from public.sos_ai_runtime_reservations where reservation_id=p_reservation_id;
  perform 1 from public.sos_ai_runtime_budgets where budget_id=identity for update;
  select * into reservation from public.sos_ai_runtime_reservations where reservation_id=p_reservation_id for update;
  if reservation.reservation_id is null or reservation.is_settled then
    raise exception 'Runtime reservation unavailable.' using errcode='PT409';
  end if;
  update public.sos_ai_runtime_reservations set accounted_amount_usd=p_actual_usd,is_settled=true where reservation_id=reservation.reservation_id;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.share_sos_live_location(uuid,text,uuid,text,double precision,double precision,double precision,timestamp with time zone)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='5efd6d864e006ae23234d562eb1840ed' then execute $definition$CREATE OR REPLACE FUNCTION public.share_sos_live_location(p_reference uuid, p_participant text, p_session uuid, p_action text, p_latitude double precision DEFAULT NULL::double precision, p_longitude double precision DEFAULT NULL::double precision, p_accuracy double precision DEFAULT NULL::double precision, p_observed_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  recorded_at timestamptz;
begin
  if p_session is null or p_participant is null or p_participant not in ('citizen', 'volunteer')
    or p_action is null or p_action not in ('start', 'update', 'stop') then
    raise exception 'Invalid location sharing command.' using errcode = '22023';
  end if;
  if not public.firebase_owner(actor) then
    raise exception 'Verified sign-in is required.' using errcode = '42501';
  end if;
  if p_participant = 'volunteer' then
    perform 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved' for share;
    if not found then raise exception 'Volunteer approval is required.' using errcode = '42501'; end if;
  end if;
  -- Serialize with mission completion and other samples for the same case.
  perform 1 from public.citizen_sos_requests r
  where r.sos_id = p_reference and (
    (p_participant = 'citizen' and r.citizen_firebase_uid = actor and r.sos_status in
      ('under_review', 'approved', 'assigned', 'en_route', 'assistance_in_progress'))
    or (p_participant = 'volunteer' and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress')
      and exists (select 1 from public.sos_mission_assignments a
        where a.sos_id = r.sos_id and a.volunteer_firebase_uid = actor))
  ) for update of r;
  if not found then raise exception 'Location sharing is unavailable for this case.' using errcode = '42501'; end if;

  if p_action = 'stop' then
    -- Remove the fix and retain the stopped session ID, so a delayed start
    -- from that session cannot publish a point after a confirmed stop.
    insert into public.sos_live_locations as current_fix
      (sos_id, participant_role, location_session_id, received_at)
      values (p_reference, p_participant, p_session, clock_timestamp())
    on conflict(sos_id,participant_role) do update set
      latitude = null, longitude = null, accuracy_meters = null, observed_at = null
    where current_fix.location_session_id = excluded.location_session_id and current_fix.observed_at is not null;
    return true;
  end if;

  recorded_at := clock_timestamp();
  if (p_latitude between -90 and 90 and p_longitude between -180 and 180
    and p_accuracy between 0 and 100000
    and p_observed_at between recorded_at - interval '30 seconds' and recorded_at + interval '10 seconds') is not true then
    raise exception 'A recent location with valid coordinates and accuracy is required.' using errcode = '22023';
  end if;

  if p_action = 'start' then
    insert into public.sos_live_locations as current_fix
      values (p_reference, p_participant, p_session, p_latitude, p_longitude, p_accuracy,
        least(p_observed_at, recorded_at), recorded_at)
    on conflict(sos_id,participant_role) do update set
      location_session_id = excluded.location_session_id, latitude = excluded.latitude, longitude = excluded.longitude,
      accuracy_meters = excluded.accuracy_meters, observed_at = excluded.observed_at, received_at = excluded.received_at
    where (current_fix.observed_at is null and current_fix.location_session_id <> excluded.location_session_id)
      or (current_fix.observed_at < excluded.observed_at
        and (current_fix.location_session_id = excluded.location_session_id or current_fix.received_at <= recorded_at - interval '5 seconds'));
    return found;
  end if;
  update public.sos_live_locations set
    latitude = p_latitude, longitude = p_longitude, accuracy_meters = p_accuracy,
    observed_at = least(p_observed_at, recorded_at), received_at = recorded_at
    where sos_id = p_reference and participant_role = p_participant and location_session_id = p_session
      and observed_at < least(p_observed_at, recorded_at)
      and received_at <= recorded_at - interval '5 seconds';
  return found;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.sos_communication_context(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='a7b647a0e5d42e777232071e52905ba3' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_communication_context(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  assigned_uid text;
  request public.citizen_sos_requests%rowtype;
  volunteer public.volunteer_applications%rowtype;
  citizen_profile jsonb;
  actor_role text;
  can_send boolean;
  partner_name text;
  partner_phone text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  select volunteer_firebase_uid into assigned_uid from public.sos_mission_assignments where sos_id = p_reference;
  select * into volunteer from public.volunteer_applications where firebase_uid = assigned_uid for share;
  select * into request from public.citizen_sos_requests where sos_id = p_reference for update;
  -- Recheck assignment while holding the mission's serialization lock.
  perform 1 from public.sos_mission_assignments where sos_id = p_reference and volunteer_firebase_uid = assigned_uid for share;
  if not found or request.sos_id is null or request.sos_status not in ('assigned','en_route','assistance_in_progress','completed') then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  if actor = request.citizen_firebase_uid then
    actor_role := 'citizen';
  elsif actor = assigned_uid and volunteer.application_status = 'approved' then
    actor_role := 'volunteer';
  else
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  can_send := request.sos_status in ('assigned','en_route','assistance_in_progress') and coalesce(volunteer.application_status = 'approved',false);
  if actor_role = 'citizen' then
    if jsonb_typeof(volunteer.profile_data->'fullName') = 'string' then partner_name := nullif(btrim(volunteer.profile_data->>'fullName'),''); end if;
    if jsonb_typeof(volunteer.profile_data->'phone') = 'string' then partner_phone := nullif(btrim(volunteer.profile_data->>'phone'),''); end if;
  else
    select profile_data into citizen_profile from public.citizen_profiles where firebase_uid = request.citizen_firebase_uid;
    if jsonb_typeof(request.original_report_data->'contact'->'fullName') = 'string' then partner_name := nullif(btrim(request.original_report_data->'contact'->>'fullName'),''); end if;
    if jsonb_typeof(request.original_report_data->'contact'->'phone') = 'string' then partner_phone := nullif(btrim(request.original_report_data->'contact'->>'phone'),''); end if;
    if partner_name is null and jsonb_typeof(citizen_profile->'fullName') = 'string' then partner_name := nullif(btrim(citizen_profile->>'fullName'),''); end if;
    if partner_phone is null and jsonb_typeof(citizen_profile->'phone') = 'string' then partner_phone := nullif(btrim(citizen_profile->>'phone'),''); end if;
  end if;
  return jsonb_build_object('reference',request.sos_id,'status',request.sos_status,'actorRole',actor_role,
    'canSend',can_send,'partner',jsonb_build_object('name',partner_name,'phone',case when can_send then partner_phone else null end));
end;
$function$
$definition$; elsif source_hash='3523fa84e5cf77f9d53c6e6704538fef' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_communication_context(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  assigned_uid text;
  request public.citizen_sos_requests%rowtype;
  volunteer public.volunteer_applications%rowtype;
  citizen_profile jsonb;
  actor_role text;
  can_send boolean;
  partner_name text;
  partner_phone text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  select volunteer_firebase_uid into assigned_uid from public.sos_mission_assignments where sos_id = p_reference;
  select * into volunteer from public.volunteer_applications where firebase_uid = assigned_uid for share;
  select * into request from public.citizen_sos_requests where sos_id = p_reference for update;
  -- Recheck assignment while holding the mission's serialization lock.
  perform 1 from public.sos_mission_assignments where sos_id = p_reference and volunteer_firebase_uid = assigned_uid for share;
  if not found or request.sos_id is null or request.sos_status not in ('assigned','en_route','assistance_in_progress','completed') then
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  if actor = request.citizen_firebase_uid then
    actor_role := 'citizen';
  elsif actor = assigned_uid and volunteer.application_status = 'approved' then
    actor_role := 'volunteer';
  else
    raise exception 'Conversation access denied.' using errcode = '42501';
  end if;
  can_send := request.sos_status in ('assigned','en_route','assistance_in_progress') and coalesce(volunteer.application_status = 'approved',false);
  if actor_role = 'citizen' then
    if jsonb_typeof(volunteer.profile_data->'fullName') = 'string' then partner_name := nullif(btrim(volunteer.profile_data->>'fullName'),''); end if;
    if jsonb_typeof(volunteer.profile_data->'phone') = 'string' then partner_phone := nullif(btrim(volunteer.profile_data->>'phone'),''); end if;
  else
    select profile_data into citizen_profile from public.citizen_profiles where firebase_uid = request.citizen_firebase_uid;
    if jsonb_typeof(request.original_report_data->'contact'->'fullName') = 'string' then partner_name := nullif(btrim(request.original_report_data->'contact'->>'fullName'),''); end if;
    if jsonb_typeof(request.original_report_data->'contact'->'phone') = 'string' then partner_phone := nullif(btrim(request.original_report_data->'contact'->>'phone'),''); end if;
    if partner_name is null and jsonb_typeof(citizen_profile->'fullName') = 'string' then partner_name := nullif(btrim(citizen_profile->>'fullName'),''); end if;
    if partner_phone is null and jsonb_typeof(citizen_profile->'phone') = 'string' then partner_phone := nullif(btrim(citizen_profile->>'phone'),''); end if;
  end if;
  return jsonb_build_object('reference',request.sos_id,'status',request.sos_status,'actorRole',actor_role,
    'canSend',can_send,'partner',jsonb_build_object('name',partner_name,'phone',case when can_send then partner_phone else null end));
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.sos_conversation(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='bbb1716b8f66ce55270031b4af76eea1' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_conversation(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare context jsonb; messages jsonb; has_older boolean;
begin
  context := public.sos_communication_context(p_reference);
  select coalesce(jsonb_agg(jsonb_build_object('id',message_id,'senderRole',sender_role,'text',message_text,'at',created_at) order by message_order),'[]'::jsonb)
    into messages from (select * from public.sos_messages where sos_id = p_reference order by message_order desc limit 100) latest;
  select exists(select 1 from public.sos_messages where sos_id = p_reference order by message_order desc offset 100 limit 1) into has_older;
  return context || jsonb_build_object('messages',messages,'hasOlder',has_older);
end;
$function$
$definition$; elsif source_hash='ba355ba84d0fb5d257582bd6b2ff6ce6' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_conversation(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare context jsonb; messages jsonb; has_older boolean;
begin
  context := public.sos_communication_context(p_reference);
  select coalesce(jsonb_agg(jsonb_build_object('id',message_id,'senderRole',sender_role,'text',message_text,'at',created_at) order by message_order),'[]'::jsonb)
    into messages from (select * from public.sos_messages where sos_id = p_reference order by message_order desc limit 100) latest;
  select exists(select 1 from public.sos_messages where sos_id = p_reference order by message_order desc offset 100 limit 1) into has_older;
  return context || jsonb_build_object('messages',messages,'hasOlder',has_older);
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.sos_priority_snapshot(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4c0a1c6985be8c53f25a8190fb720b6d' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_priority_snapshot(p_reference uuid)
 RETURNS TABLE(level text, reason text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  original_emergency text;
  assessment jsonb;
  signals text[];
  decision public.sos_review_decisions%rowtype;
begin
  if not public.can_review_citizen_sos() then return; end if;
  select * into decision from public.sos_review_decisions d where d.sos_id=p_reference;
  if found then
    return query select coalesce(decision.confirmed_priority,'unassessed'), coalesce(decision.priority_reason,'No priority was recorded for this decision.');
    return;
  end if;
  select r.original_report_data->>'emergency' into original_emergency from public.citizen_sos_requests r where r.sos_id=p_reference;
  if not found then return; end if;
  if original_emergency='Trapped by floodwater' then
    return query select 'high'::text, 'The Citizen selected “Trapped by floodwater”.'::text;
    return;
  end if;
  select a.assessment_data->'assessment' into assessment
    from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.sos_id=v.sos_id and j.input_version=v.input_version
      and j.original_report_hash=v.original_report_hash and j.job_status='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.job_id and a.sos_id=v.sos_id and a.input_version=v.input_version
    where v.sos_id=p_reference;
  if exists (select 1 from jsonb_array_elements(assessment->'conflicts') c where c->>'field'='urgency_signal') then
    return query select 'unassessed'::text, 'The reported urgency details conflict. Review the original message.'::text;
    return;
  end if;
  select array_agg(f->>'value') into signals from jsonb_array_elements(assessment->'reported_facts') f
    where f->>'field'='urgency_signal' and f->'evidence_ids' ? 'report:description'
      and jsonb_array_length(f->'excerpts') > 0;
  if signals && array['trapped_by_floodwater','rising_water_no_exit','serious_injury','breathing_difficulty'] then
    level := 'high';
    reason := case when 'trapped_by_floodwater'=any(signals) then 'The Citizen reports being trapped by floodwater.'
      when 'rising_water_no_exit'=any(signals) then 'The Citizen reports rising water with no exit.'
      when 'serious_injury'=any(signals) then 'The Citizen reports a serious injury.'
      else 'The Citizen reports breathing difficulty.' end;
  elsif signals @> array['assistance_needed','safe_waiting_place'] then
    level := 'medium'; reason := 'The Citizen needs assistance and reports a safe place to wait.';
  elsif signals @> array['explicitly_safe','nonurgent_support'] and not ('assistance_needed'=any(signals)) then
    level := 'low'; reason := 'The Citizen reports being safe and requests nonurgent support.';
  else
    level := 'unassessed'; reason := 'The available details do not establish urgency. Review the original report.';
  end if;
  return next;
end;
$function$
$definition$; elsif source_hash='86ecc07efe39c01b3efcda57fd23fd76' then execute $definition$CREATE OR REPLACE FUNCTION public.sos_priority_snapshot(p_reference uuid)
 RETURNS TABLE(level text, reason text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  original_emergency text;
  assessment jsonb;
  signals text[];
  decision public.sos_review_decisions%rowtype;
begin
  if not public.can_review_citizen_sos() then return; end if;
  select * into decision from public.sos_review_decisions d where d.sos_id=p_reference;
  if found then
    return query select coalesce(decision.confirmed_priority,'unassessed'), coalesce(decision.priority_reason,'No priority was recorded for this decision.');
    return;
  end if;
  select r.original_report_data->>'emergency' into original_emergency from public.citizen_sos_requests r where r.sos_id=p_reference;
  if not found then return; end if;
  if original_emergency='Trapped by floodwater' then
    return query select 'high'::text, 'The Citizen selected “Trapped by floodwater”.'::text;
    return;
  end if;
  select a.assessment_data->'assessment' into assessment
    from public.sos_ai_input_versions v
    join public.sos_ai_jobs j on j.sos_id=v.sos_id and j.input_version=v.input_version
      and j.original_report_hash=v.original_report_hash and j.job_status='succeeded'
    join public.sos_ai_assessments a on a.job_id=j.job_id and a.sos_id=v.sos_id and a.input_version=v.input_version
    where v.sos_id=p_reference;
  if exists (select 1 from jsonb_array_elements(assessment->'conflicts') c where c->>'field'='urgency_signal') then
    return query select 'unassessed'::text, 'The reported urgency details conflict. Review the original message.'::text;
    return;
  end if;
  select array_agg(f->>'value') into signals from jsonb_array_elements(assessment->'reported_facts') f
    where f->>'field'='urgency_signal' and f->'evidence_ids' ? 'report:description'
      and jsonb_array_length(f->'excerpts') > 0;
  if signals && array['trapped_by_floodwater','rising_water_no_exit','serious_injury','breathing_difficulty'] then
    level := 'high';
    reason := case when 'trapped_by_floodwater'=any(signals) then 'The Citizen reports being trapped by floodwater.'
      when 'rising_water_no_exit'=any(signals) then 'The Citizen reports rising water with no exit.'
      when 'serious_injury'=any(signals) then 'The Citizen reports a serious injury.'
      else 'The Citizen reports breathing difficulty.' end;
  elsif signals @> array['assistance_needed','safe_waiting_place'] then
    level := 'medium'; reason := 'The Citizen needs assistance and reports a safe place to wait.';
  elsif signals @> array['explicitly_safe','nonurgent_support'] and not ('assistance_needed'=any(signals)) then
    level := 'low'; reason := 'The Citizen reports being safe and requests nonurgent support.';
  else
    level := 'unassessed'; reason := 'The available details do not establish urgency. Review the original report.';
  end if;
  return next;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.stage_monitoring_snapshot(text,text,jsonb,jsonb,jsonb,boolean)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='ab29e66b533ca2b77e870d3a85328454' then execute $definition$CREATE OR REPLACE FUNCTION public.stage_monitoring_snapshot(p_uid text, p_kind text, p_payload jsonb, p_readings jsonb, p_report jsonb, p_complete boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.monitoring_snapshot_drafts%rowtype; prior public.monitoring_published_snapshots%rowtype;
 rows jsonb; oldrow jsonb; newrow jsonb; key text; field text; valid boolean; closure_time timestamptz;
begin
 if not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 perform public.validate_monitoring_payload(p_kind,p_payload);
 if jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400 or octet_length(p_readings::text)>262144
 or jsonb_typeof(p_report) is distinct from 'object' or octet_length(p_report::text)>16384 then raise exception 'Invalid monitoring draft.' using errcode='22023'; end if;
 select * into prior from public.monitoring_published_snapshots where source_type=p_kind;
 field:=case when p_kind='pps' then 'shelters' else 'stations' end;
 rows:=p_payload->field;
 -- Failed/older partial observations cannot replace a previously usable reading.
 for oldrow in select value from jsonb_array_elements(coalesce(prior.snapshot_data->field,'[]'::jsonb)) loop
 key:=case when p_kind='pps' then oldrow->>'id' else coalesce(oldrow->>'state','')||':'||(oldrow->>'historyKey') end;
 select r into newrow from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)=key;
 valid:=newrow is not null and public.monitoring_row_time(newrow,p_kind) is not null
 and public.monitoring_row_time(newrow,p_kind)<=clock_timestamp()
 and (public.monitoring_row_time(oldrow,p_kind) is null or public.monitoring_row_time(newrow,p_kind)>public.monitoring_row_time(oldrow,p_kind));
 if p_kind<>'pps' then valid:=valid and newrow->>'sourceStatus'='read' and jsonb_typeof(newrow->case when p_kind='water' then 'levelM' else 'oneHourMm' end)='number'; end if;
 closure_time:=null;
 if p_kind='pps' and p_complete is true and newrow is null then
 select public.monitoring_row_time(r,'pps') into closure_time from jsonb_array_elements(p_payload->'regions') r where r->>'state'=oldrow->>'state';
 end if;
 if not coalesce(valid,false) and not(coalesce(p_kind='pps' and p_complete is true and newrow is null and closure_time<=clock_timestamp() and closure_time>clock_timestamp()-interval '30 minutes' and closure_time>public.monitoring_row_time(oldrow,'pps'),false)) then
 select coalesce(jsonb_agg(r),'[]'::jsonb) into rows from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)<>key;
 rows:=rows||jsonb_build_array(oldrow);
 end if;
 end loop;
 p_payload:=jsonb_set(p_payload,array[field],rows);
 perform public.validate_monitoring_payload(p_kind,p_payload);
 insert into public.monitoring_snapshot_drafts(owner_firebase_uid,source_type,snapshot_data,observation_data,validation_report_data,is_complete_snapshot,base_revision)
 values(p_uid,p_kind,p_payload,p_readings,p_report,p_kind='pps' and coalesce(p_complete,false),coalesce(prior.snapshot_revision,0)) returning * into d;
 return jsonb_build_object('id',d.snapshot_draft_id,'kind',d.source_type,'payload',d.snapshot_data,'report',d.validation_report_data,'preparedAt',d.prepared_at,'baseRevision',d.base_revision);
end $function$
$definition$; elsif source_hash='66e93bf62adfb46e6247aa5820f33ca8' then execute $definition$CREATE OR REPLACE FUNCTION public.stage_monitoring_snapshot(p_uid text, p_kind text, p_payload jsonb, p_readings jsonb, p_report jsonb, p_complete boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d public.monitoring_snapshot_drafts%rowtype; prior public.monitoring_published_snapshots%rowtype;
 rows jsonb; oldrow jsonb; newrow jsonb; key text; field text; valid boolean; closure_time timestamptz;
begin
 if not exists(select 1 from public.sos_reviewers where firebase_uid=p_uid) then raise exception 'SOS reviewer access required.' using errcode='42501'; end if;
 perform public.validate_monitoring_payload(p_kind,p_payload);
 if jsonb_typeof(p_readings) is distinct from 'array' or jsonb_array_length(p_readings)>400 or octet_length(p_readings::text)>262144
 or jsonb_typeof(p_report) is distinct from 'object' or octet_length(p_report::text)>16384 then raise exception 'Invalid monitoring draft.' using errcode='22023'; end if;
 select * into prior from public.monitoring_published_snapshots where source_type=p_kind;
 field:=case when p_kind='pps' then 'shelters' else 'stations' end;
 rows:=p_payload->field;
 -- Failed/older partial observations cannot replace a previously usable reading.
 for oldrow in select value from jsonb_array_elements(coalesce(prior.snapshot_data->field,'[]'::jsonb)) loop
 key:=case when p_kind='pps' then oldrow->>'id' else coalesce(oldrow->>'state','')||':'||(oldrow->>'historyKey') end;
 select r into newrow from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)=key;
 valid:=newrow is not null and public.monitoring_row_time(newrow,p_kind) is not null
 and public.monitoring_row_time(newrow,p_kind)<=clock_timestamp()
 and (public.monitoring_row_time(oldrow,p_kind) is null or public.monitoring_row_time(newrow,p_kind)>public.monitoring_row_time(oldrow,p_kind));
 if p_kind<>'pps' then valid:=valid and newrow->>'sourceStatus'='read' and jsonb_typeof(newrow->case when p_kind='water' then 'levelM' else 'oneHourMm' end)='number'; end if;
 closure_time:=null;
 if p_kind='pps' and p_complete is true and newrow is null then
 select public.monitoring_row_time(r,'pps') into closure_time from jsonb_array_elements(p_payload->'regions') r where r->>'state'=oldrow->>'state';
 end if;
 if not coalesce(valid,false) and not(coalesce(p_kind='pps' and p_complete is true and newrow is null and closure_time<=clock_timestamp() and closure_time>clock_timestamp()-interval '30 minutes' and closure_time>public.monitoring_row_time(oldrow,'pps'),false)) then
 select coalesce(jsonb_agg(r),'[]'::jsonb) into rows from jsonb_array_elements(rows) r where (case when p_kind='pps' then r->>'id' else coalesce(r->>'state','')||':'||(r->>'historyKey') end)<>key;
 rows:=rows||jsonb_build_array(oldrow);
 end if;
 end loop;
 p_payload:=jsonb_set(p_payload,array[field],rows);
 perform public.validate_monitoring_payload(p_kind,p_payload);
 insert into public.monitoring_snapshot_drafts(owner_firebase_uid,source_type,snapshot_data,observation_data,validation_report_data,is_complete_snapshot,base_revision)
 values(p_uid,p_kind,p_payload,p_readings,p_report,p_kind='pps' and coalesce(p_complete,false),coalesce(prior.snapshot_revision,0)) returning * into d;
 return jsonb_build_object('id',d.snapshot_draft_id,'kind',d.source_type,'payload',d.snapshot_data,'report',d.validation_report_data,'preparedAt',d.prepared_at,'baseRevision',d.base_revision);
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.submit_citizen_sos(text,uuid,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6831cc2a21f6fe12b8acdb4dda393255' then execute $definition$CREATE OR REPLACE FUNCTION public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  owner_uid text := auth.jwt()->>'sub';
  saved public.citizen_sos_requests%rowtype;
  place jsonb := p_original->'location';
  point jsonb := place->'point';
  contact jsonb := p_original->'contact';
  people numeric;
begin
  if coalesce(owner_uid, '') = '' or owner_uid is distinct from p_expected_uid
    or not public.firebase_owner(owner_uid) then
    raise exception 'Sign in with your verified account before submitting.' using errcode = '42501';
  end if;

  if p_submission_key is null or jsonb_typeof(p_original) is distinct from 'object'
    or octet_length(p_original::text) > 16384 then
    raise exception 'Invalid rescue request.' using errcode = '22023';
  end if;
  if (p_original - array['location','emergency','waterLevel','reportedUrgency','people','extraHelp','description','contact']) <> '{}'::jsonb
    or jsonb_typeof(place) is distinct from 'object'
    or place->'confirmed' is distinct from 'true'::jsonb
    or jsonb_typeof(place->'address') is distinct from 'string'
    or length(place->>'address') > 1000
    or (place - array['point','confirmed','address','observedAt','accuracy']) <> '{}'::jsonb
    or jsonb_typeof(point) is distinct from 'object'
    or (point - array['lat','lng']) <> '{}'::jsonb
    or jsonb_typeof(point->'lat') is distinct from 'number'
    or jsonb_typeof(point->'lng') is distinct from 'number'
    or jsonb_typeof(p_original->'people') is distinct from 'number'
    or jsonb_typeof(p_original->'description') is distinct from 'string'
    or length(btrim(p_original->>'description')) not between 1 and 3000
    or coalesce(p_original->>'emergency', '') not in ('Trapped by floodwater','Medical help','Evacuation help','Other flood emergency')
    or coalesce(p_original->>'waterLevel', '') not in ('Ankle deep','Knee to waist','Above waist','Not sure')
    or coalesce(p_original->>'reportedUrgency', '') not in ('','Low','Moderate','High')
    or jsonb_typeof(p_original->'extraHelp') is distinct from 'array' then
    raise exception 'Check the rescue location and request details.' using errcode = '22023';
  end if;

  people := (p_original->>'people')::numeric;
  if abs((point->>'lat')::numeric) > 90 or abs((point->>'lng')::numeric) > 180
    or people < 1 or people > 2147483647 or people <> trunc(people)
    or jsonb_array_length(p_original->'extraHelp') > 4
    or not (p_original->'extraHelp' <@ '["Child","Older adult","Person with disability","Medical needs"]'::jsonb)
    or (contact is not null and (jsonb_typeof(contact) is distinct from 'object'
      or (contact - array['fullName','phone']) <> '{}'::jsonb
      or jsonb_typeof(contact->'fullName') is distinct from 'string'
      or jsonb_typeof(contact->'phone') is distinct from 'string'
      or length(btrim(contact->>'fullName')) not between 1 and 150
      or length(btrim(contact->>'phone')) not between 1 and 40)) then
    raise exception 'Check the coordinates, people count and contact details.' using errcode = '22023';
  end if;

  insert into public.citizen_sos_requests (citizen_firebase_uid, submission_key, original_report_data)
    values (owner_uid, p_submission_key, p_original)
    on conflict(citizen_firebase_uid,submission_key) do nothing
    returning * into saved;
  if not found then
    select * into strict saved from public.citizen_sos_requests
      where citizen_firebase_uid = owner_uid and submission_key = p_submission_key;
    if saved.original_report_data is distinct from p_original then
      raise exception 'This submission reference already belongs to a different request.' using errcode = '23505';
    end if;
  end if;
  return jsonb_build_object('reference', saved.sos_id, 'receivedAt', saved.received_at);
end;
$function$
$definition$; elsif source_hash='92b7069c951600e23427fed25d9e53e0' then execute $definition$CREATE OR REPLACE FUNCTION public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  owner_uid text := auth.jwt()->>'sub';
  saved public.citizen_sos_requests%rowtype;
  place jsonb := p_original->'location';
  point jsonb := place->'point';
  contact jsonb := p_original->'contact';
  people numeric;
begin
  if coalesce(owner_uid, '') = '' or owner_uid is distinct from p_expected_uid
    or not public.firebase_owner(owner_uid) then
    raise exception 'Sign in with your verified account before submitting.' using errcode = '42501';
  end if;

  if p_submission_key is null or jsonb_typeof(p_original) is distinct from 'object'
    or octet_length(p_original::text) > 16384 then
    raise exception 'Invalid rescue request.' using errcode = '22023';
  end if;
  if (p_original - array['location','emergency','waterLevel','reportedUrgency','people','extraHelp','description','contact']) <> '{}'::jsonb
    or jsonb_typeof(place) is distinct from 'object'
    or place->'confirmed' is distinct from 'true'::jsonb
    or jsonb_typeof(place->'address') is distinct from 'string'
    or length(place->>'address') > 1000
    or (place - array['point','confirmed','address','observedAt','accuracy']) <> '{}'::jsonb
    or jsonb_typeof(point) is distinct from 'object'
    or (point - array['lat','lng']) <> '{}'::jsonb
    or jsonb_typeof(point->'lat') is distinct from 'number'
    or jsonb_typeof(point->'lng') is distinct from 'number'
    or jsonb_typeof(p_original->'people') is distinct from 'number'
    or jsonb_typeof(p_original->'description') is distinct from 'string'
    or length(btrim(p_original->>'description')) not between 1 and 3000
    or coalesce(p_original->>'emergency', '') not in ('Trapped by floodwater','Medical help','Evacuation help','Other flood emergency')
    or coalesce(p_original->>'waterLevel', '') not in ('Ankle deep','Knee to waist','Above waist','Not sure')
    or coalesce(p_original->>'reportedUrgency', '') not in ('','Low','Moderate','High')
    or jsonb_typeof(p_original->'extraHelp') is distinct from 'array' then
    raise exception 'Check the rescue location and request details.' using errcode = '22023';
  end if;

  people := (p_original->>'people')::numeric;
  if abs((point->>'lat')::numeric) > 90 or abs((point->>'lng')::numeric) > 180
    or people < 1 or people > 2147483647 or people <> trunc(people)
    or jsonb_array_length(p_original->'extraHelp') > 4
    or not (p_original->'extraHelp' <@ '["Child","Older adult","Person with disability","Medical needs"]'::jsonb)
    or (contact is not null and (jsonb_typeof(contact) is distinct from 'object'
      or (contact - array['fullName','phone']) <> '{}'::jsonb
      or jsonb_typeof(contact->'fullName') is distinct from 'string'
      or jsonb_typeof(contact->'phone') is distinct from 'string'
      or length(btrim(contact->>'fullName')) not between 1 and 150
      or length(btrim(contact->>'phone')) not between 1 and 40)) then
    raise exception 'Check the coordinates, people count and contact details.' using errcode = '22023';
  end if;

  insert into public.citizen_sos_requests (citizen_firebase_uid, submission_key, original_report_data)
    values (owner_uid, p_submission_key, p_original)
    on conflict(citizen_firebase_uid,submission_key) do nothing
    returning * into saved;
  if not found then
    select * into strict saved from public.citizen_sos_requests
      where citizen_firebase_uid = owner_uid and submission_key = p_submission_key;
    if saved.original_report_data is distinct from p_original then
      raise exception 'This submission reference already belongs to a different request.' using errcode = '23505';
    end if;
  end if;
  return jsonb_build_object('reference', saved.sos_id, 'receivedAt', saved.received_at);
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.submit_citizen_sos(text,uuid,jsonb,jsonb)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='cb7b43d4f3293923fb5b86e6a5b33968' then execute $definition$CREATE OR REPLACE FUNCTION public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb, p_photos jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  receipt jsonb;
  request_id uuid;
  finalized boolean;
  photo jsonb;
  content bytea;
  existing jsonb;
begin
  receipt := public.submit_citizen_sos(p_expected_uid, p_submission_key, p_original);
  request_id := (receipt->>'reference')::uuid;
  if jsonb_typeof(p_photos) is distinct from 'array' or octet_length(p_photos::text) > 2800000 then
    raise exception 'Invalid rescue photos.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_photos) > 2 then
    raise exception 'Attach up to two photos.' using errcode = '22023';
  end if;

  select photos_finalized into strict finalized from public.citizen_sos_requests where sos_id = request_id for update;
  if finalized then
    select coalesce(jsonb_agg(jsonb_build_object('name', file_name, 'mime', mime_type, 'base64', image_base64) order by photo_sequence), '[]'::jsonb)
      into existing from public.citizen_sos_photos where sos_id = request_id;
    if existing is distinct from p_photos then
      raise exception 'This submission reference already belongs to a request with different photos.' using errcode = '23505';
    end if;
    return receipt;
  end if;

  for photo in select value from jsonb_array_elements(p_photos) loop
    if jsonb_typeof(photo) is distinct from 'object'
      or (photo - array['name','mime','base64']) <> '{}'::jsonb
      or jsonb_typeof(photo->'name') is distinct from 'string'
      or length(btrim(photo->>'name')) not between 1 and 200
      or coalesce(photo->>'mime','') not in ('image/jpeg','image/png')
      or jsonb_typeof(photo->'base64') is distinct from 'string'
      or length(photo->>'base64') not between 1 and 1398104 then
      raise exception 'Choose JPEG or PNG photos up to 1 MB each.' using errcode = '22023';
    end if;
    content := decode(photo->>'base64', 'base64');
    if octet_length(content) > 1048576
      or (photo->>'mime' = 'image/png' and substring(content from 1 for 8) <> decode('89504e470d0a1a0a', 'hex'))
      or (photo->>'mime' = 'image/jpeg' and substring(content from 1 for 3) <> decode('ffd8ff', 'hex')) then
      raise exception 'Choose a valid JPEG or PNG photo up to 1 MB.' using errcode = '22023';
    end if;
  end loop;

  insert into public.citizen_sos_photos(sos_id, photo_sequence, file_name, mime_type, image_base64)
    select request_id, position::smallint, value->>'name', value->>'mime', value->>'base64'
    from jsonb_array_elements(p_photos) with ordinality as attachments(value, position);
  update public.citizen_sos_requests set photos_finalized = true where sos_id = request_id;
  return receipt;
end;
$function$
$definition$; elsif source_hash='273eace35f3584230e2284b9b995f276' then execute $definition$CREATE OR REPLACE FUNCTION public.submit_citizen_sos(p_expected_uid text, p_submission_key uuid, p_original jsonb, p_photos jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  receipt jsonb;
  request_id uuid;
  finalized boolean;
  photo jsonb;
  content bytea;
  existing jsonb;
begin
  receipt := public.submit_citizen_sos(p_expected_uid, p_submission_key, p_original);
  request_id := (receipt->>'reference')::uuid;
  if jsonb_typeof(p_photos) is distinct from 'array' or octet_length(p_photos::text) > 2800000 then
    raise exception 'Invalid rescue photos.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_photos) > 2 then
    raise exception 'Attach up to two photos.' using errcode = '22023';
  end if;

  select photos_finalized into strict finalized from public.citizen_sos_requests where sos_id = request_id for update;
  if finalized then
    select coalesce(jsonb_agg(jsonb_build_object('name', file_name, 'mime', mime_type, 'base64', image_base64) order by photo_sequence), '[]'::jsonb)
      into existing from public.citizen_sos_photos where sos_id = request_id;
    if existing is distinct from p_photos then
      raise exception 'This submission reference already belongs to a request with different photos.' using errcode = '23505';
    end if;
    return receipt;
  end if;

  for photo in select value from jsonb_array_elements(p_photos) loop
    if jsonb_typeof(photo) is distinct from 'object'
      or (photo - array['name','mime','base64']) <> '{}'::jsonb
      or jsonb_typeof(photo->'name') is distinct from 'string'
      or length(btrim(photo->>'name')) not between 1 and 200
      or coalesce(photo->>'mime','') not in ('image/jpeg','image/png')
      or jsonb_typeof(photo->'base64') is distinct from 'string'
      or length(photo->>'base64') not between 1 and 1398104 then
      raise exception 'Choose JPEG or PNG photos up to 1 MB each.' using errcode = '22023';
    end if;
    content := decode(photo->>'base64', 'base64');
    if octet_length(content) > 1048576
      or (photo->>'mime' = 'image/png' and substring(content from 1 for 8) <> decode('89504e470d0a1a0a', 'hex'))
      or (photo->>'mime' = 'image/jpeg' and substring(content from 1 for 3) <> decode('ffd8ff', 'hex')) then
      raise exception 'Choose a valid JPEG or PNG photo up to 1 MB.' using errcode = '22023';
    end if;
  end loop;

  insert into public.citizen_sos_photos(sos_id, photo_sequence, file_name, mime_type, image_base64)
    select request_id, position::smallint, value->>'name', value->>'mime', value->>'base64'
    from jsonb_array_elements(p_photos) with ordinality as attachments(value, position);
  update public.citizen_sos_requests set photos_finalized = true where sos_id = request_id;
  return receipt;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.track_saved_sos_ai_submission()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6ef7d4849387b01ee99d0ff6f5ee58b8' then execute $definition$CREATE OR REPLACE FUNCTION public.track_saved_sos_ai_submission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op='UPDATE' and old.original_report_data is not distinct from new.original_report_data then return new; end if;
  if new.sos_status='under_review' then perform public.queue_saved_sos_ai(new.sos_id); end if;
  return new;
end $function$
$definition$; elsif source_hash='f82e52345d85a90a00e6b49e8930e207' then execute $definition$CREATE OR REPLACE FUNCTION public.track_saved_sos_ai_submission()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op='UPDATE' and old.original_report_data is not distinct from new.original_report_data then return new; end if;
  if new.sos_status='under_review' then perform public.queue_saved_sos_ai(new.sos_id); end if;
  return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.track_sos_ai_input_version()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0ee98711276f9a059c633aa84837503d' then execute $definition$CREATE OR REPLACE FUNCTION public.track_sos_ai_input_version()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if tg_op='INSERT' then
  insert into public.sos_ai_input_versions(sos_id,original_report_hash)
   values(new.sos_id,encode(sha256(convert_to(new.original_report_data::text,'UTF8')),'hex'));
 elsif old.original_report_data is distinct from new.original_report_data then
  insert into public.sos_ai_input_versions(sos_id,input_version,original_report_hash)
   values(new.sos_id,2,encode(sha256(convert_to(new.original_report_data::text,'UTF8')),'hex'))
   on conflict(sos_id) do update set input_version=public.sos_ai_input_versions.input_version+1,
    original_report_hash=excluded.original_report_hash,updated_at=clock_timestamp();
  update public.sos_ai_jobs set job_status='failed',error_code='original_changed',lease_expires_at=null,updated_at=clock_timestamp()
   where sos_id=new.sos_id and job_status in ('queued','processing');
 end if;
 return new;
end $function$
$definition$; elsif source_hash='6f14ae82a54d82343c6c7ea7de758918' then execute $definition$CREATE OR REPLACE FUNCTION public.track_sos_ai_input_version()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if tg_op='INSERT' then
  insert into public.sos_ai_input_versions(sos_id,original_report_hash)
   values(new.sos_id,encode(sha256(convert_to(new.original_report_data::text,'UTF8')),'hex'));
 elsif old.original_report_data is distinct from new.original_report_data then
  insert into public.sos_ai_input_versions(sos_id,input_version,original_report_hash)
   values(new.sos_id,2,encode(sha256(convert_to(new.original_report_data::text,'UTF8')),'hex'))
   on conflict(sos_id) do update set input_version=public.sos_ai_input_versions.input_version+1,
    original_report_hash=excluded.original_report_hash,updated_at=clock_timestamp();
  update public.sos_ai_jobs set job_status='failed',error_code='original_changed',lease_expires_at=null,updated_at=clock_timestamp()
   where sos_id=new.sos_id and job_status in ('queued','processing');
 end if;
 return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.trigger_sos_ai_cloud_runtime()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='6c0c30152010a09479c7aa0e3313f32b' then execute $definition$CREATE OR REPLACE FUNCTION public.trigger_sos_ai_cloud_runtime()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.job_origin='submission' and new.job_status='queued' then perform public.wake_sos_ai_cloud_runtime(); end if;
  return new;
exception when others then return new;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.update_sos_mission_progress(uuid,text)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='0eceb9f88ec3c9652061e703d688fc33' then execute $definition$CREATE OR REPLACE FUNCTION public.update_sos_mission_progress(p_reference uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  next_status text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('en_route', 'assistance_in_progress', 'completed') then
    raise exception 'Invalid progress status.' using errcode = '22023';
  end if;
  select r.sos_status into current_status
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.sos_id = r.sos_id
    where r.sos_id = p_reference and a.volunteer_firebase_uid = actor for update of r;
  if not found then
    raise exception 'Only the assigned Volunteer can update this mission.' using errcode = '42501';
  end if;
  if current_status = p_status then return; end if;
  next_status := case current_status
    when 'assigned' then 'en_route'
    when 'en_route' then 'assistance_in_progress'
    when 'assistance_in_progress' then 'completed'
  end;
  if p_status is distinct from next_status then
    raise exception 'This progress update is out of order. Refresh the mission.' using errcode = 'PT409';
  end if;
  update public.citizen_sos_requests
    set sos_status = p_status, mission_progress = mission_progress || jsonb_build_object(p_status, clock_timestamp())
    where sos_id = p_reference;
end;
$function$
$definition$; elsif source_hash='383f6ed3b029cecc0fa368de138393cd' then execute $definition$CREATE OR REPLACE FUNCTION public.update_sos_mission_progress(p_reference uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  current_status text;
  next_status text;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  perform 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('en_route', 'assistance_in_progress', 'completed') then
    raise exception 'Invalid progress status.' using errcode = '22023';
  end if;
  select r.sos_status into current_status
    from public.citizen_sos_requests r
    join public.sos_mission_assignments a on a.sos_id = r.sos_id
    where r.sos_id = p_reference and a.volunteer_firebase_uid = actor for update of r;
  if not found then
    raise exception 'Only the assigned Volunteer can update this mission.' using errcode = '42501';
  end if;
  if current_status = p_status then return; end if;
  next_status := case current_status
    when 'assigned' then 'en_route'
    when 'en_route' then 'assistance_in_progress'
    when 'assistance_in_progress' then 'completed'
  end;
  if p_status is distinct from next_status then
    raise exception 'This progress update is out of order. Refresh the mission.' using errcode = 'PT409';
  end if;
  update public.citizen_sos_requests
    set sos_status = p_status, mission_progress = mission_progress || jsonb_build_object(p_status, clock_timestamp())
    where sos_id = p_reference;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.volunteer_case_map(integer,integer)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='a59646481a29201f1629f7cd062e106f' then execute $definition$CREATE OR REPLACE FUNCTION public.volunteer_case_map(p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  result jsonb;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  -- Hold eligibility until this command finishes, including concurrent revocation.
  perform 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 200
    or p_offset is null or p_offset not between 0 and 100000 then
    raise exception 'Invalid map pagination.' using errcode = '22023';
  end if;
  with permitted as materialized (
    select r.sos_id as reference, r.received_at, r.sos_status as status,
      r.original_report_data->>'emergency' as emergency, r.original_report_data->'people' as people,
      coalesce(a.volunteer_firebase_uid=actor and r.sos_status in ('assigned','en_route','assistance_in_progress'),false) as own,
      r.original_report_data#>'{location,point}' as point
    from public.citizen_sos_requests r
    left join public.sos_mission_assignments a on a.sos_id=r.sos_id
    where r.sos_status in ('approved','assigned','en_route','assistance_in_progress')
  ), page as (
    select * from permitted order by own desc, received_at desc, reference limit p_limit offset p_offset
  ), coordinates as (
    select *,
      case when jsonb_typeof(point->'lat')='number' then (point->>'lat')::numeric end as lat,
      case when jsonb_typeof(point->'lng')='number' then (point->>'lng')::numeric end as lng
    from page
  )
  select jsonb_build_object('records',coalesce((
    select jsonb_agg(jsonb_build_object(
      'reference',reference,'receivedAt',received_at,'status',status,
      'emergency',emergency,'people',people,'isOwnAssignment',own,'approximate',not own,
      'position',case when lat between -90 and 90 and lng between -180 and 180
        then jsonb_build_object('lat',case when own then lat else round(lat,2) end,
          'lng',case when own then lng else round(lng,2) end) else null end
    ) order by own desc,received_at desc,reference) from coordinates
  ),'[]'::jsonb),'total',(select count(*) from permitted),'limit',p_limit,'offset',p_offset) into result;
  return result;
end;
$function$
$definition$; elsif source_hash='70793a5478342c9c7cbf4e1726c4d114' then execute $definition$CREATE OR REPLACE FUNCTION public.volunteer_case_map(p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  result jsonb;
begin
  if not public.firebase_owner(actor) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  -- Hold eligibility until this command finishes, including concurrent revocation.
  perform 1 from public.volunteer_applications where firebase_uid=actor and application_status='approved' for share;
  if not found then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  if p_limit is null or p_limit not between 1 and 200
    or p_offset is null or p_offset not between 0 and 100000 then
    raise exception 'Invalid map pagination.' using errcode = '22023';
  end if;
  with permitted as materialized (
    select r.sos_id as reference, r.received_at, r.sos_status as status,
      r.original_report_data->>'emergency' as emergency, r.original_report_data->'people' as people,
      coalesce(a.volunteer_firebase_uid=actor and r.sos_status in ('assigned','en_route','assistance_in_progress'),false) as own,
      r.original_report_data#>'{location,point}' as point
    from public.citizen_sos_requests r
    left join public.sos_mission_assignments a on a.sos_id=r.sos_id
    where r.sos_status in ('approved','assigned','en_route','assistance_in_progress')
  ), page as (
    select * from permitted order by own desc, received_at desc, reference limit p_limit offset p_offset
  ), coordinates as (
    select *,
      case when jsonb_typeof(point->'lat')='number' then (point->>'lat')::numeric end as lat,
      case when jsonb_typeof(point->'lng')='number' then (point->>'lng')::numeric end as lng
    from page
  )
  select jsonb_build_object('records',coalesce((
    select jsonb_agg(jsonb_build_object(
      'reference',reference,'receivedAt',received_at,'status',status,
      'emergency',emergency,'people',people,'isOwnAssignment',own,'approximate',not own,
      'position',case when lat between -90 and 90 and lng between -180 and 180
        then jsonb_build_object('lat',case when own then lat else round(lat,2) end,
          'lng',case when own then lng else round(lng,2) end) else null end
    ) order by own desc,received_at desc,reference) from coordinates
  ),'[]'::jsonb),'total',(select count(*) from permitted),'limit',p_limit,'offset',p_offset) into result;
  return result;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.volunteer_sos_missions(uuid)'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='f2113005b37405e59ecbf8198216140e' then execute $definition$CREATE OR REPLACE FUNCTION public.volunteer_sos_missions(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  missions jsonb;
begin
  if not public.firebase_owner(actor) or not exists (
    select 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved'
  ) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(mission order by received_at desc, sos_id), '[]'::jsonb) into missions
    from (
      select r.sos_id, r.received_at, jsonb_build_object(
        'reference', r.sos_id, 'receivedAt', r.received_at, 'status', r.sos_status,
        'emergency', r.original_report_data->>'emergency', 'people', r.original_report_data->'people'
      ) || case when p_reference is not null or a.volunteer_firebase_uid = actor then jsonb_build_object(
        'location', r.original_report_data->'location', 'description', r.original_report_data->>'description',
        'waterLevel', r.original_report_data->>'waterLevel', 'reportedUrgency', r.original_report_data->>'reportedUrgency',
        'extraHelp', r.original_report_data->'extraHelp'
      ) else '{}'::jsonb end as mission
      from public.citizen_sos_requests r
      left join public.sos_mission_assignments a on a.sos_id = r.sos_id
      where (p_reference is null or r.sos_id = p_reference)
        and (r.sos_status = 'approved' or (
          a.volunteer_firebase_uid = actor and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress', 'completed')
        ))
      order by r.received_at desc, r.sos_id limit 100
    ) permitted;
  return missions;
end;
$function$
$definition$; elsif source_hash='086a8e1688bb96821529942b47f042d7' then execute $definition$CREATE OR REPLACE FUNCTION public.volunteer_sos_missions(p_reference uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor text := auth.jwt()->>'sub';
  missions jsonb;
begin
  if not public.firebase_owner(actor) or not exists (
    select 1 from public.volunteer_applications where firebase_uid = actor and application_status = 'approved'
  ) then
    raise exception 'An approved Volunteer application is required.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(mission order by received_at desc, sos_id), '[]'::jsonb) into missions
    from (
      select r.sos_id, r.received_at, jsonb_build_object(
        'reference', r.sos_id, 'receivedAt', r.received_at, 'status', r.sos_status,
        'emergency', r.original_report_data->>'emergency', 'people', r.original_report_data->'people'
      ) || case when a.volunteer_firebase_uid = actor then jsonb_build_object(
        'location', r.original_report_data->'location', 'description', r.original_report_data->>'description'
      ) else '{}'::jsonb end as mission
      from public.citizen_sos_requests r
      left join public.sos_mission_assignments a on a.sos_id = r.sos_id
      where (p_reference is null or r.sos_id = p_reference)
        and (r.sos_status = 'approved' or (
          a.volunteer_firebase_uid = actor and r.sos_status in ('assigned', 'en_route', 'assistance_in_progress', 'completed')
        ))
      order by r.received_at desc, r.sos_id limit 100
    ) permitted;
  return missions;
end;
$function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

do $routine$ declare routine_id regprocedure := to_regprocedure('public.wake_sos_ai_cloud_runtime()'); source_hash text; begin if routine_id is not null then select md5(prosrc) into source_hash from pg_proc where oid=routine_id; if source_hash='4984f014b6fab9c0c6440369aa365be9' then execute $definition$CREATE OR REPLACE FUNCTION public.wake_sos_ai_cloud_runtime()
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare config public.sos_ai_cloud_wake_settings%rowtype; endpoint text; token text; request_id bigint;
  project_ref text; encoded_payload text; claims jsonb;
begin
  select * into config from public.sos_ai_cloud_wake_settings where singleton_key for update skip locked;
  if not found or not config.is_enabled or config.budget_id is null
    or config.endpoint_secret_name is null or config.public_anon_jwt_secret_name is null
    or (config.last_wake_at is not null and config.last_wake_at>clock_timestamp()-interval '5 seconds')
    or not coalesce((select is_enabled from public.sos_ai_submission_settings where singleton_key),false)
    or not (public.read_sos_ai_runtime_budget(config.budget_id)->>'available')::boolean then return null; end if;
  if not exists(select 1 from public.sos_ai_jobs j
    join public.citizen_sos_requests r on r.sos_id=j.sos_id
    join public.sos_ai_input_versions v on v.sos_id=j.sos_id
    where j.job_origin='submission' and r.sos_status='under_review'
      and j.input_version=v.input_version and j.original_report_hash=v.original_report_hash
      and (j.job_status='queued' or (j.job_status='processing' and j.lease_expires_at<=clock_timestamp()))) then return null; end if;
  if to_regclass('net.http_request_queue') is null or to_regclass('vault.decrypted_secrets') is null then return null; end if;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=$1' into endpoint using config.endpoint_secret_name;
  execute 'select decrypted_secret from vault.decrypted_secrets where name=$1' into token using config.public_anon_jwt_secret_name;
  if endpoint is null or endpoint !~ '^https://[a-z0-9]{20}[.]supabase[.]co/functions/v1/sos-ai-wake$'
    or token is null or length(token) not between 32 and 4096
    or token !~ '^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$' then return null; end if;
  project_ref=substring(endpoint from '^https://([a-z0-9]{20})[.]supabase[.]co/');
  encoded_payload=split_part(token,'.',2);
  claims=convert_from(decode(translate(encoded_payload,'-_','+/') ||
    repeat('=',(4-length(encoded_payload)%4)%4),'base64'),'UTF8')::jsonb;
  if jsonb_typeof(claims) is distinct from 'object' or claims->>'role' is distinct from 'anon'
    or claims->>'ref' is distinct from project_ref then return null; end if;
  -- Payload inspection prevents accidentally placing a private credential in
  -- pg_net's transport queue. The Edge gateway verifies the JWT signature;
  -- this public anon token is not private Cloud Run authentication.
  -- Leave extension-owned ACLs untouched: the queue contains only this public
  -- credential, a fixed Edge URL and {}. No SOS/identity/location data is sent.
  -- pg_net sends only after transaction commit.
  execute 'select net.http_post(url := $1, headers := $2, body := $3, timeout_milliseconds := 120000)'
    into request_id using endpoint,jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||token),'{}'::jsonb;
  update public.sos_ai_cloud_wake_settings set last_wake_at=clock_timestamp() where singleton_key;
  return request_id;
exception when others then
  -- Wake is supplementary: never lose the durable original or expose secrets.
  return null;
end $function$
$definition$; else raise exception 'Unexpected routine revision during column rename: %', routine_id; end if; end if; end $routine$;

notify pgrst, 'reload schema';

commit;
