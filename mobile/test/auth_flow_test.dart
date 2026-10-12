import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rescuflow/app.dart';
import 'package:rescuflow/core/routing/app_router.dart';

Future<void> openRoute(WidgetTester tester, String path) async {
  await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
  await tester.pumpAndSettle();
  final container = ProviderScope.containerOf(
    tester.element(find.byType(RescuFlowApp)),
  );
  container.read(appRouterProvider).go(path);
  await tester.pumpAndSettle();
}

Future<void> tapAction(WidgetTester tester, String text) async {
  final target = find.widgetWithText(FilledButton, text);
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester.pumpAndSettle();
}

Future<void> fillDetails(WidgetTester tester) async {
  await tester.enterText(
    find.widgetWithText(TextFormField, 'Full name per IC'),
    'Chloe Chong',
  );
  await tester.enterText(
    find.widgetWithText(TextFormField, 'Mobile number'),
    '0123456789',
  );
  await tester.enterText(
    find.widgetWithText(TextFormField, 'NRIC'),
    '001010101010',
  );
  tester.testTextInput.hide();
}

void main() {
  testWidgets('signup validates required details before opening OTP', (
    tester,
  ) async {
    await openRoute(tester, '/citizen/signup');
    await tapAction(tester, 'Next');
    expect(find.text('Enter your full name.'), findsOneWidget);
    expect(find.text('Enter a valid Malaysian mobile number.'), findsOneWidget);
    expect(find.text('Enter a 12-digit NRIC.'), findsOneWidget);
  });

  testWidgets(
    'citizen preview validates OTP and matching passwords without creating an account',
    (tester) async {
      await openRoute(tester, '/citizen/signup');
      await fillDetails(tester);
      await tapAction(tester, 'Next');
      expect(find.text('Enter OTP'), findsOneWidget);
      await tapAction(tester, 'Continue preview');
      expect(find.text('Enter four digits.'), findsOneWidget);
      await tester.enterText(
        find.widgetWithText(TextFormField, '4-digit code'),
        '1234',
      );
      await tapAction(tester, 'Continue preview');
      expect(find.text('Set password'), findsOneWidget);
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Password'),
        'password123',
      );
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Confirm password'),
        'different123',
      );
      await tapAction(tester, 'Complete preview');
      expect(find.text('Passwords must match.'), findsOneWidget);
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Confirm password'),
        'password123',
      );
      await tapAction(tester, 'Complete preview');
      expect(find.text('Citizen signup preview complete'), findsOneWidget);
      expect(find.text('No account was created.'), findsOneWidget);
    },
  );

  testWidgets(
    'volunteer signup reaches documents and requires identification and certificates',
    (tester) async {
      await openRoute(tester, '/volunteer/signup');
      await fillDetails(tester);
      await tapAction(tester, 'Next');
      await tester.enterText(
        find.widgetWithText(TextFormField, '4-digit code'),
        '1234',
      );
      await tapAction(tester, 'Continue preview');
      expect(find.text('Volunteer documents'), findsOneWidget);
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Email'),
        'not-an-email',
      );
      await tapAction(tester, 'Preview submission');
      expect(find.text('Enter a valid email address.'), findsOneWidget);
      expect(find.text('Select your IC document.'), findsOneWidget);
      expect(find.text('Select at least one certificate.'), findsOneWidget);
    },
  );
}
