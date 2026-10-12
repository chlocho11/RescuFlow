import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/auth/role_selection_page.dart';
import '../../features/auth/auth_draft.dart';
import '../../features/auth/auth_entry_page.dart';
import '../../features/auth/registration_steps.dart';
import '../../features/auth/volunteer_documents_page.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        builder: (context, state) => const RoleSelectionPage(),
      ),
      for (final role in AuthRole.values) ...[
        GoRoute(
          path: '${role.path}/login',
          builder: (context, state) =>
              AuthEntryPage(key: ValueKey('${role.name}-login'), role: role),
        ),
        GoRoute(
          path: '${role.path}/signup',
          builder: (context, state) => AuthEntryPage(
            key: ValueKey('${role.name}-signup'),
            role: role,
            signup: true,
          ),
        ),
        GoRoute(
          path: '${role.path}/otp',
          builder: (context, state) => OtpPage(role: role),
        ),
        GoRoute(
          path: '${role.path}/signup-preview',
          builder: (context, state) => SignupPreviewPage(role: role),
        ),
      ],
      GoRoute(
        path: '/citizen/password',
        builder: (context, state) => const PasswordSetupPage(),
      ),
      GoRoute(
        path: '/volunteer/documents',
        builder: (context, state) => const VolunteerDocumentsPage(),
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      body: SafeArea(
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Page not found'),
              TextButton(
                onPressed: () => context.go('/'),
                child: const Text('Back to role selection'),
              ),
            ],
          ),
        ),
      ),
    ),
  );
  ref.onDispose(router.dispose);
  return router;
});
