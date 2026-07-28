import 'package:biblioteca_virtual/src/data/in_memory_library_repository.dart';
import 'package:biblioteca_virtual/src/domain/use_cases/library_overview.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('loads summary from seeded library data', () async {
    final repository = InMemoryLibraryRepository.seeded();
    final overview = LibraryOverview(repository);

    final summary = await overview.loadSummary(
      at: DateTime(2026, 7, 28),
    );

    expect(summary.totalBooks, 3);
    expect(summary.availableBooks, 2);
    expect(summary.loanedBooks, 1);
    expect(summary.totalStacks, 3);
    expect(summary.totalTags, 3);
    expect(summary.activeLoans, 1);
    expect(summary.wishlistItems, 1);
  });
}
