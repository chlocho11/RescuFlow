import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Routing placeholder only. Authentication will be implemented separately.
class LoginPlaceholderPage extends StatelessWidget {
  const LoginPlaceholderPage({super.key, required this.role});

  final String role;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'Back',
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/');
            }
          },
        ),
        title: Text('$role login'),
      ),
      body: const SafeArea(
        child: Center(
          child: Padding(
            padding: EdgeInsets.all(24),
            child: Text('Login is not available yet.'),
          ),
        ),
      ),
    );
  }
}
