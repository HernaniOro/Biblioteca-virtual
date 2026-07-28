import 'package:flutter/material.dart';

import '../data/in_memory_library_repository.dart';
import '../domain/use_cases/library_overview.dart';
import '../features/home/library_home_page.dart';
import 'app_theme.dart';

class BibliotecaVirtualApp extends StatelessWidget {
  const BibliotecaVirtualApp({super.key});

  @override
  Widget build(BuildContext context) {
    final repository = InMemoryLibraryRepository.seeded();
    final overview = LibraryOverview(repository);

    return MaterialApp(
      title: 'Biblioteca Virtual',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      home: LibraryHomePage(overview: overview),
    );
  }
}
