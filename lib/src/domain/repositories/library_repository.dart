import '../models/book.dart';
import '../models/borrower.dart';
import '../models/loan.dart';
import '../models/physical_stack.dart';
import '../models/tag.dart';
import '../models/wishlist_item.dart';

abstract interface class LibraryRepository {
  Future<List<Book>> listBooks();

  Future<List<PhysicalStack>> listStacks();

  Future<List<Tag>> listTags();

  Future<List<Loan>> listLoans();

  Future<List<Borrower>> listBorrowers();

  Future<List<WishlistItem>> listWishlist();
}
