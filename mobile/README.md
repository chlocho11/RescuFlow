# RescuFlow Mobile

Sprint 0 foundation for the Citizen and Volunteer Flutter application.

## Current structure

```text
lib/
  main.dart
  app.dart
  core/
    routing/
      app_router.dart
  features/
    bootstrap/
      bootstrap_page.dart
```

- `main.dart` starts Flutter inside Riverpod's `ProviderScope`.
- `app.dart` configures `MaterialApp.router` and reads the router provider.
- `core/routing/app_router.dart` defines the root route and unknown-route fallback. Riverpod owns and disposes the router.
- `features/bootstrap/bootstrap_page.dart` is a temporary startup destination, not an approved Citizen or Volunteer design.

New features will be grouped under `features/` when implemented. A `shared/` folder will be added when reusable models or widgets exist; empty layers are intentionally omitted.

Only `/` is registered. Role screens, authentication guards, Firebase, and application state are not implemented yet. No final design tokens have been selected.

## Development

From this directory, with Flutter on PATH:

```powershell
flutter pub get
flutter analyze
flutter test
flutter devices
flutter run -d emulator-5554
```

Replace the device ID with the Android device listed by `flutter devices`.

The widget tests cover startup and recovery from an unknown route to `/`.
