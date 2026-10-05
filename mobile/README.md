# RescuFlow Mobile

Flutter application for Citizen and Volunteer roles. Current Sprint 0 progress:
role selection, Riverpod application scope, go_router navigation, and login placeholders.

## Structure

```text
lib/
  main.dart
  app.dart
  core/
    routing/app_router.dart
    theme/app_theme.dart
  features/
    auth/
      role_selection_page.dart
      login_placeholder_page.dart
assets/fonts/
```

`main.dart` creates the Riverpod scope. `app.dart` applies the theme and router.
The router owns `/`, `/citizen/login`, and `/volunteer/login`. Riverpod disposes
it when its scope ends. Auth feature widgets stay together; no empty shared layers
or backend services are created.

`app_theme.dart` contains the initial colour and typography direction.
Source Sans 3 Regular and Semibold are bundled locally with Adobe's SIL OFL licence.
No runtime font downloads are required.

Role selection uses direct actions and scrolls for small screens or large text.
Login destinations are explicitly placeholders; no login fields, Firebase,
authorization, or volunteer approval logic is implemented. Selecting a role does
not grant permissions.

## Development

```powershell
flutter pub get
flutter analyze
flutter test
flutter devices
flutter run -d emulator-5554
```

Use the device ID returned by `flutter devices`. Tests verify each role's route,
back navigation, unknown-route recovery, and a small viewport with enlarged text.
