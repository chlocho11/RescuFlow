import 'package:flutter/material.dart';

/// Temporary startup destination until the approved CP1 screens are provided.
class BootstrapPage extends StatelessWidget {
  const BootstrapPage({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: SafeArea(child: Center(child: Text('RescuFlow'))),
    );
  }
}
