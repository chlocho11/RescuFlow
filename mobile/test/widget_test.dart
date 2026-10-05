import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rescuflow/app.dart';
import 'package:rescuflow/core/routing/app_router.dart';

void main() {
  for (final role in ['Citizen', 'Volunteer']) {
    testWidgets('$role selection opens its login route and can return', (
      tester,
    ) async {
      await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Continue as $role'));
      await tester.pumpAndSettle();
      final container = ProviderScope.containerOf(
        tester.element(find.byType(RescuFlowApp)),
      );
      expect(
        container.read(appRouterProvider).state.uri.path,
        '/${role.toLowerCase()}/login',
      );
      expect(find.text('$role login'), findsOneWidget);
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      expect(find.text('Continue as Citizen'), findsOneWidget);
      expect(find.text('Continue as Volunteer'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets(
    'role selection remains usable on a small screen with large text',
    (tester) async {
      tester.view.physicalSize = const Size(320, 568);
      tester.view.devicePixelRatio = 1;
      tester.platformDispatcher.textScaleFactorTestValue = 2;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Continue as Volunteer'));
      await tester.tap(find.text('Continue as Volunteer'));
      await tester.pumpAndSettle();
      expect(find.text('Volunteer login'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('an unknown route can recover to role selection', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
    await tester.pumpAndSettle();
    final container = ProviderScope.containerOf(
      tester.element(find.byType(RescuFlowApp)),
    );
    final router = container.read(appRouterProvider);
    router.go('/unknown');
    await tester.pumpAndSettle();
    expect(find.text('Page not found'), findsOneWidget);
    await tester.tap(find.text('Back to role selection'));
    await tester.pumpAndSettle();
    expect(find.text('Continue as Citizen'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
