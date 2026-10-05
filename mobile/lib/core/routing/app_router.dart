import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/bootstrap/bootstrap_page.dart';

/// Riverpod owns the router so rebuilds do not recreate navigation state.
final appRouterProvider = Provider<GoRouter>((ref) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(path: '/', builder: (context, state) => const BootstrapPage()),
    ],
    errorBuilder: (context, state) => const Scaffold(
      body: SafeArea(child: Center(child: Text('Page not found'))),
    ),
  );
  ref.onDispose(router.dispose);
  return router;
});
