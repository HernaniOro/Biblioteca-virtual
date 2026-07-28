import '../domain/models/book.dart';
import '../domain/models/borrower.dart';
import '../domain/models/loan.dart';
import '../domain/models/physical_stack.dart';
import '../domain/models/tag.dart';
import '../domain/models/wishlist_item.dart';
import '../domain/repositories/library_repository.dart';

class InMemoryLibraryRepository implements LibraryRepository {
  const InMemoryLibraryRepository({
    required List<Book> books,
    required List<PhysicalStack> stacks,
    required List<Tag> tags,
    required List<Loan> loans,
    required List<Borrower> borrowers,
    required List<WishlistItem> wishlist,
  })  : _books = books,
        _stacks = stacks,
        _tags = tags,
        _loans = loans,
        _borrowers = borrowers,
        _wishlist = wishlist;

  factory InMemoryLibraryRepository.empty() {
    return const InMemoryLibraryRepository(
      books: [],
      stacks: [],
      tags: [],
      loans: [],
      borrowers: [],
      wishlist: [],
    );
  }

  final List<Book> _books;
  final List<PhysicalStack> _stacks;
  final List<Tag> _tags;
  final List<Loan> _loans;
  final List<Borrower> _borrowers;
  final List<WishlistItem> _wishlist;

  @override
  Future<List<Book>> listBooks() async => List.unmodifiable(_books);

  @override
  Future<List<Borrower>> listBorrowers() async => List.unmodifiable(_borrowers);

  @override
  Future<List<Loan>> listLoans() async => List.unmodifiable(_loans);

  @override
  Future<List<PhysicalStack>> listStacks() async => List.unmodifiable(_stacks);

  @override
  Future<List<Tag>> listTags() async => List.unmodifiable(_tags);

  @override
  Future<List<WishlistItem>> listWishlist() async =>
      List.unmodifiable(_wishlist);
}
