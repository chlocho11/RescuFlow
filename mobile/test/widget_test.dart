import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rescuflow/app.dart';
import 'package:rescuflow/core/routing/app_router.dart';

void main() {
  testWidgets('startup displays the application shell', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
    await tester.pumpAndSettle();
    expect(find.text('RescuFlow'), findsOneWidget);
    expect(find.byType(FloatingActionButton), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('an unknown route can recover to the startup route', (
    tester,
  ) async {
    await tester.pumpWidget(const ProviderScope(child: RescuFlowApp()));
    await tester.pumpAndSettle();
    final container = ProviderScope.containerOf(
      tester.element(find.byType(RescuFlowApp)),
    );
    final router = container.read(appRouterProvider);
    router.go('/unknown');
    await tester.pumpAndSettle();
    expect(find.text('Page not found'), findsOneWidget);
    expect(find.text('RescuFlow'), findsNothing);
    router.go('/');
    await tester.pumpAndSettle();
    expect(find.text('RescuFlow'), findsOneWidget);
    expect(find.text('Page not found'), findsNothing);
    expect(tester.takeException(), isNull);
  });
}
