import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_theme.dart';

enum AuthRole {
  citizen('Citizen', AppColors.citizen),
  volunteer('Volunteer', AppColors.volunteer);

  const AuthRole(this.label, this.color);
  final String label;
  final Color color;
  String get path => '/$name';
}

/// Preview details live only in this ProviderScope; no credentials are stored.
class RegistrationDraft {
  const RegistrationDraft({this.name = '', this.phone = '', this.nric = ''});
  final String name;
  final String phone;
  final String nric;
}

class RegistrationDrafts extends Notifier<Map<AuthRole, RegistrationDraft>> {
  @override
  Map<AuthRole, RegistrationDraft> build() => {};
  void save(AuthRole role, RegistrationDraft draft) =>
      state = {...state, role: draft};
  void clear(AuthRole role) => state = {...state}..remove(role);
}

final registrationDraftProvider =
    NotifierProvider<RegistrationDrafts, Map<AuthRole, RegistrationDraft>>(
      RegistrationDrafts.new,
    );
String? validatePhone(String? value) =>
    RegExp(
      r'^(?:\+?60|0)1\d{8,9}$',
    ).hasMatch((value ?? '').replaceAll(RegExp(r'[\s-]'), ''))
    ? null
    : 'Enter a valid Malaysian mobile number.';
