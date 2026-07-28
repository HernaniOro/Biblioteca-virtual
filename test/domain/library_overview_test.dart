import 'package:biblioteca_virtual/src/data/in_memory_library_repository.dart';
import 'package:biblioteca_virtual/src/domain/use_cases/library_overview.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('loads empty summary when the user has not registered data yet', () async {
    final repository = InMemoryLibraryRepository.empty();
    final overview = LibraryOverview(repository);

    final summary = await overview.loadSummary(
      at: DateTime(2026, 7, 28),
    );

    expect(summary.totalBooks, 0);
    expect(summary.availableBooks, 0);
    expect(summary.loanedBooks, 0);
    expect(summary.totalStacks, 0);
    expect(summary.totalTags, 0);
    expect(summary.activeLoans, 0);
    expect(summary.wishlistItems, 0);
  });
}
