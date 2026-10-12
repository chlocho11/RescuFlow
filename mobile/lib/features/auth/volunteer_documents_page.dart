import 'package:file_selector/file_selector.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'auth_draft.dart';
import 'auth_layout.dart';

class VolunteerDocumentsPage extends ConsumerStatefulWidget {
  const VolunteerDocumentsPage({super.key});
  @override
  ConsumerState<VolunteerDocumentsPage> createState() =>
      _VolunteerDocumentsPageState();
}

class _VolunteerDocumentsPageState
    extends ConsumerState<VolunteerDocumentsPage> {
  final form = GlobalKey<FormState>();
  final email = TextEditingController();
  final icField = GlobalKey<FormFieldState<String>>();
  final certificatesField = GlobalKey<FormFieldState<List<String>>>();
  bool selecting = false;
  static const types = [
    XTypeGroup(
      label: 'PDF or image',
      extensions: ['pdf', 'jpg', 'jpeg', 'png'],
      mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
      uniformTypeIdentifiers: ['com.adobe.pdf', 'public.jpeg', 'public.png'],
    ),
  ];
  @override
  void dispose() {
    email.dispose();
    super.dispose();
  }

  Future<void> select(bool identification) async {
    setState(() => selecting = true);
    try {
      if (identification) {
        final file = await openFile(acceptedTypeGroups: types);
        if (mounted && file != null) icField.currentState!.didChange(file.name);
      } else {
        final files = await openFiles(acceptedTypeGroups: types);
        if (mounted && files.isNotEmpty) {
          certificatesField.currentState!.didChange(
            files.map((file) => file.name).toList(),
          );
        }
      }
    } catch (_) {
      if (mounted) {
        showPreviewNotice(
          context,
          'Could not open the file picker. Please try again.',
        );
      }
    } finally {
      if (mounted) setState(() => selecting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final started = ref
        .watch(registrationDraftProvider)
        .containsKey(AuthRole.volunteer);
    return AuthLayout(
      role: AuthRole.volunteer,
      title: 'Volunteer documents',
      step: 'Step 3 of 3',
      backPath: '/volunteer/signup',
      description:
          'Provide your email, identification and relevant certificates. Files stay on your device in this preview.',
      child: !started
          ? FilledButton(
              onPressed: () => context.go('/volunteer/signup'),
              child: const Text('Start signup'),
            )
          : Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextFormField(
                    controller: email,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(labelText: 'Email'),
                    validator: (value) =>
                        RegExp(
                          r'^[^\s@]+@[^\s@]+\.[^\s@]+$',
                        ).hasMatch((value ?? '').trim())
                        ? null
                        : 'Enter a valid email address.',
                  ),
                  const SizedBox(height: 24),
                  FormField<String>(
                    key: icField,
                    validator: (value) =>
                        value == null ? 'Select your IC document.' : null,
                    builder: (field) => documentSection(
                      'IC document',
                      field.value == null ? [] : [field.value!],
                      field.errorText,
                      () => select(true),
                      () => field.didChange(null),
                    ),
                  ),
                  const SizedBox(height: 24),
                  FormField<List<String>>(
                    key: certificatesField,
                    validator: (value) => value == null || value.isEmpty
                        ? 'Select at least one certificate.'
                        : null,
                    builder: (field) => documentSection(
                      'Certificates',
                      field.value ?? [],
                      field.errorText,
                      () => select(false),
                      () => field.didChange(null),
                    ),
                  ),
                  const SizedBox(height: 28),
                  FilledButton(
                    onPressed: selecting
                        ? null
                        : () {
                            if (form.currentState!.validate()) {
                              ref
                                  .read(registrationDraftProvider.notifier)
                                  .clear(AuthRole.volunteer);
                              context.go('/volunteer/signup-preview');
                            }
                          },
                    child: const Text('Preview submission'),
                  ),
                ],
              ),
            ),
    );
  }

  Widget documentSection(
    String title,
    List<String> names,
    String? error,
    VoidCallback browse,
    VoidCallback remove,
  ) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Text(title, style: Theme.of(context).textTheme.titleMedium),
      const SizedBox(height: 8),
      const Text('PDF, JPG or PNG'),
      for (final name in names)
        Padding(padding: const EdgeInsets.only(top: 8), child: Text(name)),
      const SizedBox(height: 8),
      OutlinedButton.icon(
        onPressed: selecting ? null : browse,
        icon: const Icon(Icons.attach_file),
        label: Text('Select ${title.toLowerCase()}'),
      ),
      if (names.isNotEmpty)
        TextButton(
          onPressed: selecting ? null : remove,
          child: const Text('Remove selection'),
        ),
      if (error != null)
        Text(
          error,
          style: TextStyle(color: Theme.of(context).colorScheme.error),
        ),
    ],
  );
}
