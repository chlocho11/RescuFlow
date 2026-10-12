import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'auth_draft.dart';
import 'auth_layout.dart';

class AuthEntryPage extends ConsumerStatefulWidget {
  const AuthEntryPage({super.key, required this.role, this.signup = false});
  final AuthRole role;
  final bool signup;
  @override
  ConsumerState<AuthEntryPage> createState() => _AuthEntryPageState();
}

class _AuthEntryPageState extends ConsumerState<AuthEntryPage> {
  final form = GlobalKey<FormState>();
  final name = TextEditingController(),
      phone = TextEditingController(),
      nric = TextEditingController(),
      password = TextEditingController();
  @override
  void initState() {
    super.initState();
    final draft = ref.read(registrationDraftProvider)[widget.role];
    if (widget.signup && draft != null) {
      name.text = draft.name;
      phone.text = draft.phone;
      nric.text = draft.nric;
    }
  }

  @override
  void dispose() {
    name.dispose();
    phone.dispose();
    nric.dispose();
    password.dispose();
    super.dispose();
  }

  void submit() {
    if (!form.currentState!.validate()) return;
    FocusScope.of(context).unfocus();
    if (widget.signup) {
      ref
          .read(registrationDraftProvider.notifier)
          .save(
            widget.role,
            RegistrationDraft(
              name: name.text.trim(),
              phone: phone.text.trim(),
              nric: nric.text.trim(),
            ),
          );
      context.push('${widget.role.path}/otp');
    } else {
      showPreviewNotice(
        context,
        'Login is not connected. No sign-in was attempted.',
      );
    }
  }

  @override
  Widget build(BuildContext context) => AuthLayout(
    role: widget.role,
    title: '${widget.role.label} ${widget.signup ? 'signup' : 'login'}',
    description: widget.signup
        ? 'Start with your details as shown on your IC.'
        : widget.role == AuthRole.citizen
        ? 'Access your flood information and rescue requests.'
        : 'Sign in with the Volunteer ID issued after approval.',
    child: Form(
      key: form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Wrap(
            spacing: 12,
            runSpacing: 8,
            children: [
              for (final signup in [false, true])
                Semantics(
                  selected: widget.signup == signup,
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      backgroundColor: widget.signup == signup
                          ? widget.role.color.withValues(alpha: 0.1)
                          : null,
                    ),
                    onPressed: () => context.go(
                      '${widget.role.path}/${signup ? 'signup' : 'login'}',
                    ),
                    child: Text(signup ? 'Sign up' : 'Log in'),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 28),
          if (widget.signup) ...[
            TextFormField(
              controller: name,
              textCapitalization: TextCapitalization.words,
              decoration: const InputDecoration(labelText: 'Full name per IC'),
              validator: (value) => value == null || value.trim().isEmpty
                  ? 'Enter your full name.'
                  : null,
            ),
            const SizedBox(height: 20),
          ],
          TextFormField(
            controller: phone,
            keyboardType: !widget.signup && widget.role == AuthRole.volunteer
                ? TextInputType.text
                : TextInputType.phone,
            decoration: InputDecoration(
              labelText: !widget.signup && widget.role == AuthRole.volunteer
                  ? 'Volunteer ID'
                  : 'Mobile number',
            ),
            validator: !widget.signup && widget.role == AuthRole.volunteer
                ? (value) => value == null || value.trim().isEmpty
                      ? 'Enter your Volunteer ID.'
                      : null
                : validatePhone,
          ),
          const SizedBox(height: 20),
          if (widget.signup)
            TextFormField(
              controller: nric,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'NRIC',
                helperText: '12 digits, without dashes',
              ),
              validator: (value) => RegExp(r'^\d{12}$').hasMatch(value ?? '')
                  ? null
                  : 'Enter a 12-digit NRIC.',
            )
          else ...[
            PasswordField(
              controller: password,
              validator: (value) => value == null || value.isEmpty
                  ? 'Enter your password.'
                  : null,
            ),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () => showPreviewNotice(
                  context,
                  'Password recovery will be available when authentication is connected.',
                ),
                child: const Text('Forgot password?'),
              ),
            ),
          ],
          const SizedBox(height: 28),
          FilledButton(
            onPressed: submit,
            child: Text(widget.signup ? 'Next' : 'Log in'),
          ),
          const SizedBox(height: 12),
          TextButton(
            onPressed: () => context.go(
              '${widget.role.path}/${widget.signup ? 'login' : 'signup'}',
            ),
            child: Text(
              widget.signup
                  ? 'Have an account? Log in'
                  : 'New to RescuFlow? Sign up',
            ),
          ),
        ],
      ),
    ),
  );
}
