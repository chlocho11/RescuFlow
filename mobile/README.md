# RescuFlow Mobile

Flutter application for Citizen and Volunteer roles. Current UI increment includes
role selection and CP1 authentication flows as explicitly labelled previews.

## Structure

- `main.dart` creates the Riverpod scope; `app.dart` applies theme and routing.
- `core/routing/app_router.dart` owns role selection and role-specific auth routes.
- `core/theme/app_theme.dart` defines the approved colours and local Source Sans 3.
- `features/auth/auth_entry_page.dart` contains login and registration details.
- `features/auth/auth_draft.dart` keeps separate role drafts in memory only.
- `features/auth/auth_layout.dart` provides responsive layout and password fields.
- `features/auth/registration_steps.dart` provides OTP, password and completion previews.
- `features/auth/volunteer_documents_page.dart` selects local IC/certificate filenames.
- `features/auth/role_selection_page.dart` remains the application entry point.

Citizen: phone/password login; signup details → OTP preview → password setup.
Volunteer: Volunteer ID/password login; signup details → OTP preview → documents.
Volunteer approval and issuance of an ID remain future backend work.

## Preview limits

No Firebase, SMS, password recovery, sign-in, uploads or account creation is connected.
Any four digits advance the OTP preview; this is not phone verification.
The 8-character password check is a preview rule, not a final security policy.
Form drafts are not persisted. Passwords and OTPs are not stored in Riverpod.
Selected file contents are never read or uploaded. Leaving documents clears selections.
Refreshing/restarting loses drafts. Entering later signup routes without a draft
shows a Start signup action. Role selection never grants authorization.

## Development

```powershell
flutter pub get
flutter analyze
flutter test
flutter run -d chrome
```

Use Chrome DevTools device mode at 390 × 844 for routine UI previews.
Android remains the mobile deployment target and requires subsequent device validation.
Tests cover routing, registration validation, citizen preview completion, required
volunteer documents, and narrow layouts with enlarged text.
