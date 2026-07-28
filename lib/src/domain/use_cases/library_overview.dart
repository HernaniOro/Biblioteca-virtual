import '../models/book.dart';
import '../models/library_summary.dart';
import '../models/loan.dart';
import '../repositories/library_repository.dart';

class LibraryOverview {
  const LibraryOverview(this._repository);

  final LibraryRepository _repository;

  Future<LibrarySummary> loadSummary({DateTime? at}) async {
    final books = await _repository.listBooks();
    final stacks = await _repository.listStacks();
    final tags = await _repository.listTags();
    final loans = await _repository.listLoans();
    final wishlist = await _repository.listWishlist();
    final referenceDate = at ?? DateTime.now();

    final activeLoans = loans
        .where((loan) => loan.statusAt(referenceDate) != LoanStatus.returned)
        .length;

    return LibrarySummary(
      totalBooks: books.length,
      availableBooks: books
          .where((book) => book.availability == BookAvailability.available)
          .length,
      loanedBooks: books
          .where((book) => book.availability == BookAvailability.loaned)
          .length,
      totalStacks: stacks.length,
      totalTags: tags.length,
      activeLoans: activeLoans,
      wishlistItems: wishlist.length,
    );
  }
}
