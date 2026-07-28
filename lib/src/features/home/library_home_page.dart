import 'package:flutter/material.dart';

import '../../domain/models/library_summary.dart';
import '../../domain/use_cases/library_overview.dart';

class LibraryHomePage extends StatelessWidget {
  const LibraryHomePage({
    required this.overview,
    super.key,
  });

  final LibraryOverview overview;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Biblioteca Virtual'),
      ),
      body: FutureBuilder<LibrarySummary>(
        future: overview.loadSummary(),
        builder: (context, snapshot) {
          if (!snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }

          return _LibraryOverview(summary: snapshot.requireData);
        },
      ),
    );
  }
}

class _LibraryOverview extends StatelessWidget {
  const _LibraryOverview({required this.summary});

  final LibrarySummary summary;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final columns = width >= 980
        ? 3
        : width >= 640
            ? 2
            : 1;

    return CustomScrollView(
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 20, 24, 12),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 1120),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Controle inicial',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Catalogo, pilhas fisicas, emprestimos e wishlist prontos para evoluir para um backend separado.',
                    style: Theme.of(context).textTheme.bodyLarge,
                  ),
                ],
              ),
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.all(24),
          sliver: SliverGrid.count(
            crossAxisCount: columns,
            mainAxisSpacing: 16,
            crossAxisSpacing: 16,
            childAspectRatio: columns == 1 ? 2.8 : 2.2,
            children: [
              _MetricCard(
                label: 'Livros cadastrados',
                value: summary.totalBooks.toString(),
                icon: Icons.menu_book_outlined,
              ),
              _MetricCard(
                label: 'Disponiveis',
                value: summary.availableBooks.toString(),
                icon: Icons.check_circle_outline,
              ),
              _MetricCard(
                label: 'Emprestados',
                value: summary.loanedBooks.toString(),
                icon: Icons.assignment_return_outlined,
              ),
              _MetricCard(
                label: 'Pilhas fisicas',
                value: summary.totalStacks.toString(),
                icon: Icons.inventory_2_outlined,
              ),
              _MetricCard(
                label: 'Tags independentes',
                value: summary.totalTags.toString(),
                icon: Icons.label_outline,
              ),
              _MetricCard(
                label: 'Emprestimos ativos',
                value: summary.activeLoans.toString(),
                icon: Icons.people_alt_outlined,
              ),
              _MetricCard(
                label: 'Wishlist',
                value: summary.wishlistItems.toString(),
                icon: Icons.bookmark_add_outlined,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.label,
    required this.value,
    required this.icon,
  });

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            Icon(icon, size: 32, color: colorScheme.primary),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    value,
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
