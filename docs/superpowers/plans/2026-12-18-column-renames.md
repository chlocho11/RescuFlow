# Descriptive database columns

Implement the owner-approved column mapping in `supabase/column-renames.json` on main. Preserve stored values, table names, types, constraints, policies, relationships, JSONB members, RPC inputs and public output contracts.

1. Capture hosted schema/routine definitions read-only and inspect outstanding edits.
2. Rehearse a transactional forward migration with existing records in disposable PostgreSQL. Update existing routine bodies while retaining public signatures, JSON keys and role checks. Handle optional historical tables and deployed routine variants explicitly.
3. Update direct database consumers in frontend, Edge Functions, Python stores and operational scripts. Keep boundary aliases for existing application models.
4. Test schema/data invariants and representative security, SOS, review, assignment, message, monitoring, notification, AI and routing workflows. Run application builds and relevant regressions.
5. Commit only the reviewed increment on main. Coordinate database, Edge, AI worker and web rollout. Verify deployed schema, routine definitions, endpoints and built assets. Record exact remaining live acceptance limits.

File ownership for parallel work: SQL agent owns the new migration and database tests. Frontend/Edge agent owns user-web, admin-web and supabase/functions changes. AI agent owns ai-service persistence changes. Lead owns manifest, scripts, integration, status and deployment. Existing migrations are immutable. Runtime data and provider allowances are preserved.
