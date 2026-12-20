# Automatic Hosting deployment

- Workflow: `.github/workflows/ci.yml`, `deploy-hosting` job.
- Gate: successful offline builds/tests, push to `main` only. PRs and manual runs do not deploy.
- Separate production build; never publishes the offline CI placeholder configuration.
- Deploy command explicitly selects Hosting only. No database, functions, rules or AI calls.
- Serial deployments; main runs are not cancelled halfway through publishing.
- Intended identity: keyless GitHub OIDC, restricted to this repository ID, owner ID, main push and this workflow. Firebase Hosting Admin + Service Usage Consumer only.
- Required repository variables: `HOSTING_PUBLIC_CONFIG` (four public Vite settings), `FIREBASE_WORKLOAD_IDENTITY_PROVIDER`.
- Local verification: workflow YAML parsed; main/CI gates checked; missing config rejected; valid public config accepted; five Hosting assembly tests passed.
- Owner approved the keyless Hosting account, its two roles and GitHub public variables. Main push activates the gated deployment; branch CI passed before activation.
- Verify the main Actions run for the actual production deployment outcome. Firebase release rollback remains available.
