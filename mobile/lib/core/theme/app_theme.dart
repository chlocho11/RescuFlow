import 'package:flutter/material.dart';

abstract final class AppColors {
  static const background = Color(0xFFF6F8FA);
  static const ink = Color(0xFF182B3A);
  static const secondary = Color(0xFF526271);
  static const citizen = Color(0xFFB44343);
  static const volunteer = Color(0xFF244F80);
  static const border = Color(0xFFD9E1E5);
}

ThemeData buildAppTheme() {
  final base = ThemeData(
    useMaterial3: true,
    fontFamily: 'SourceSans3',
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.volunteer,
      primary: AppColors.volunteer,
      surface: AppColors.background,
      onSurface: AppColors.ink,
      onSurfaceVariant: AppColors.secondary,
      outlineVariant: AppColors.border,
    ),
    scaffoldBackgroundColor: AppColors.background,
  );
  return base.copyWith(
    textTheme: base.textTheme.copyWith(
      headlineLarge: const TextStyle(
        fontFamily: 'SourceSans3',
        fontSize: 32,
        height: 1.15,
        fontWeight: FontWeight.w600,
        color: AppColors.ink,
      ),
      titleLarge: const TextStyle(
        fontFamily: 'SourceSans3',
        fontSize: 24,
        height: 1.2,
        fontWeight: FontWeight.w600,
        color: AppColors.ink,
      ),
      titleMedium: const TextStyle(
        fontFamily: 'SourceSans3',
        fontSize: 18,
        height: 1.3,
        fontWeight: FontWeight.w600,
        color: AppColors.ink,
      ),
      bodyLarge: const TextStyle(
        fontFamily: 'SourceSans3',
        fontSize: 16,
        height: 1.45,
        color: AppColors.secondary,
      ),
    ),
  );
}
