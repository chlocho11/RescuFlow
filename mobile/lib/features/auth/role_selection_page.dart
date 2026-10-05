import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_theme.dart';

class RoleSelectionPage extends StatelessWidget {
  const RoleSelectionPage({super.key});

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 32, 24, 32),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('RescuFlow', style: textTheme.titleLarge),
                    const SizedBox(height: 48),
                    Semantics(
                      header: true,
                      child: Text(
                        'Choose how you’ll use RescuFlow',
                        style: textTheme.headlineLarge,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Select a role to continue.',
                      style: textTheme.bodyLarge,
                    ),
                    const SizedBox(height: 32),
                    _RoleAction(
                      title: 'Continue as Citizen',
                      description: 'Flood information and rescue requests',
                      icon: Icons.person_outline_rounded,
                      color: AppColors.citizen,
                      onPressed: () => context.push('/citizen/login'),
                    ),
                    const SizedBox(height: 16),
                    _RoleAction(
                      title: 'Continue as Volunteer',
                      description: 'Rescue missions and coordination',
                      icon: Icons.volunteer_activism_outlined,
                      color: AppColors.volunteer,
                      onPressed: () => context.push('/volunteer/login'),
                    ),
                    const SizedBox(height: 24),
                    Text(
                      'Volunteer accounts require approval.',
                      style: textTheme.bodyLarge,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _RoleAction extends StatelessWidget {
  const _RoleAction({
    required this.title,
    required this.description,
    required this.icon,
    required this.color,
    required this.onPressed,
  });

  final String title;
  final String description;
  final IconData icon;
  final Color color;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return SizedBox(
      width: double.infinity,
      child: FilledButton(
        onPressed: onPressed,
        style: FilledButton.styleFrom(
          backgroundColor: color,
          foregroundColor: Colors.white,
          padding: const EdgeInsets.all(24),
          alignment: Alignment.centerLeft,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ExcludeSemantics(child: Icon(icon, size: 30)),
            const SizedBox(height: 16),
            Text(
              title,
              style: textTheme.titleMedium?.copyWith(color: Colors.white),
            ),
            const SizedBox(height: 6),
            Text(
              description,
              style: textTheme.bodyLarge?.copyWith(color: Colors.white),
            ),
          ],
        ),
      ),
    );
  }
}
