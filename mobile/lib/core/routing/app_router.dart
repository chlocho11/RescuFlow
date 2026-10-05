import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/role_selection_page.dart';
import '../../features/auth/login_placeholder_page.dart';

/// Riverpod owns the router so rebuilds do not recreate navigation state.
final appRouterProvider = Provider<GoRouter>((ref) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        builder: (context, state) => const RoleSelectionPage(),
      ),
      GoRoute(
        path: '/citizen/login',
        builder: (context, state) =>
            const LoginPlaceholderPage(role: 'Citizen'),
      ),
      GoRoute(
        path: '/volunteer/login',
        builder: (context, state) =>
            const LoginPlaceholderPage(role: 'Volunteer'),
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
