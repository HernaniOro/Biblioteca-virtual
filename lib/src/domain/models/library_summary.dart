class LibrarySummary {
  const LibrarySummary({
    required this.totalBooks,
    required this.availableBooks,
    required this.loanedBooks,
    required this.totalStacks,
    required this.totalTags,
    required this.activeLoans,
    required this.wishlistItems,
  });

  final int totalBooks;
  final int availableBooks;
  final int loanedBooks;
  final int totalStacks;
  final int totalTags;
  final int activeLoans;
  final int wishlistItems;
}
