import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'auth_draft.dart';
import 'auth_layout.dart';

class OtpPage extends ConsumerStatefulWidget {
  const OtpPage({super.key, required this.role});
  final AuthRole role;
  @override
  ConsumerState<OtpPage> createState() => _OtpPageState();
}

class _OtpPageState extends ConsumerState<OtpPage> {
  final form = GlobalKey<FormState>();
  final code = TextEditingController();
  @override
  void dispose() {
    code.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(registrationDraftProvider)[widget.role];
    return AuthLayout(
      role: widget.role,
      title: 'Enter OTP',
      step: 'Step 2 of 3',
      backPath: '${widget.role.path}/signup',
      description: draft == null
          ? 'Start with your registration details to preview this step.'
          : 'Preview phone verification for ${draft.phone}. No SMS has been sent. Enter any four digits to continue.',
      child: draft == null
          ? FilledButton(
              onPressed: () => context.go('${widget.role.path}/signup'),
              child: const Text('Start signup'),
            )
          : Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextFormField(
                    controller: code,
                    keyboardType: TextInputType.number,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(4),
                    ],
                    decoration: const InputDecoration(
                      labelText: '4-digit code',
                    ),
                    validator: (value) =>
                        RegExp(r'^\d{4}$').hasMatch(value ?? '')
                        ? null
                        : 'Enter four digits.',
                  ),
                  const SizedBox(height: 28),
                  FilledButton(
                    onPressed: () {
                      if (form.currentState!.validate()) {
                        FocusScope.of(context).unfocus();
                        context.push(
                          '${widget.role.path}/${widget.role == AuthRole.citizen ? 'password' : 'documents'}',
                        );
                      }
                    },
                    child: const Text('Continue preview'),
                  ),
                  TextButton(
                    onPressed: () => showPreviewNotice(
                      context,
                      'SMS resend is not connected in this preview.',
                    ),
                    child: const Text('Resend code'),
                  ),
                ],
              ),
            ),
    );
  }
}

class PasswordSetupPage extends ConsumerStatefulWidget {
  const PasswordSetupPage({super.key});
  @override
  ConsumerState<PasswordSetupPage> createState() => _PasswordSetupPageState();
}

class _PasswordSetupPageState extends ConsumerState<PasswordSetupPage> {
  final form = GlobalKey<FormState>();
  final password = TextEditingController(), confirm = TextEditingController();
  @override
  void dispose() {
    password.dispose();
    confirm.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final started = ref
        .watch(registrationDraftProvider)
        .containsKey(AuthRole.citizen);
    return AuthLayout(
      role: AuthRole.citizen,
      title: 'Set password',
      step: 'Step 3 of 3',
      backPath: '/citizen/signup',
      description:
          'Choose a password for your account. This preview does not save passwords or create an account.',
      child: !started
          ? FilledButton(
              onPressed: () => context.go('/citizen/signup'),
              child: const Text('Start signup'),
            )
          : Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  PasswordField(
                    controller: password,
                    validator: (value) => (value ?? '').length < 8
                        ? 'Use at least 8 characters for this preview.'
                        : null,
                  ),
                  const SizedBox(height: 20),
                  PasswordField(
                    controller: confirm,
                    label: 'Confirm password',
                    validator: (value) =>
                        value != password.text || (value ?? '').isEmpty
                        ? 'Passwords must match.'
                        : null,
                  ),
                  const SizedBox(height: 28),
                  FilledButton(
                    onPressed: () {
                      if (form.currentState!.validate()) {
                        ref
                            .read(registrationDraftProvider.notifier)
                            .clear(AuthRole.citizen);
                        context.go('/citizen/signup-preview');
                      }
                    },
                    child: const Text('Complete preview'),
                  ),
                ],
              ),
            ),
    );
  }
}

class SignupPreviewPage extends StatelessWidget {
  const SignupPreviewPage({super.key, required this.role});
  final AuthRole role;
  @override
  Widget build(BuildContext context) => AuthLayout(
    role: role,
    title: role == AuthRole.citizen
        ? 'Citizen signup preview complete'
        : 'Volunteer application preview complete',
    description: 'No account was created.',
    backPath: '${role.path}/login',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          role == AuthRole.citizen
              ? 'You have reached the end of the Citizen registration preview.'
              : 'No documents were uploaded and no application was submitted. Once connected, applications will require administrator approval before a Volunteer ID is issued.',
          style: Theme.of(context).textTheme.bodyLarge,
        ),
        const SizedBox(height: 28),
        FilledButton(
          onPressed: () => context.go('${role.path}/login'),
          child: const Text('Return to login'),
        ),
      ],
    ),
  );
}
