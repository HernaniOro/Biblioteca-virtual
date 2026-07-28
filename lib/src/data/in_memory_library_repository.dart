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

  factory InMemoryLibraryRepository.seeded() {
    final now = DateTime.now();

    return InMemoryLibraryRepository(
      stacks: const [
        PhysicalStack(
          id: 'stack-product',
          name: 'Produto e Estrategia',
          location: 'Estante A / Prateleira 1',
          suggestedThemes: ['produto', 'discovery', 'estrategia'],
        ),
        PhysicalStack(
          id: 'stack-engineering',
          name: 'Engenharia',
          location: 'Estante B / Prateleira 2',
          suggestedThemes: ['arquitetura', 'software', 'dados'],
        ),
        PhysicalStack(
          id: 'stack-culture',
          name: 'Cultura e Gestao',
          location: 'Estante C / Prateleira 1',
          suggestedThemes: ['lideranca', 'pessoas', 'operacoes'],
        ),
      ],
      books: const [
        Book(
          id: 'book-inspired',
          title: 'Inspired',
          author: 'Marty Cagan',
          physicalStackId: 'stack-product',
          tags: ['produto', 'discovery'],
        ),
        Book(
          id: 'book-clean-architecture',
          title: 'Clean Architecture',
          author: 'Robert C. Martin',
          physicalStackId: 'stack-engineering',
          tags: ['arquitetura', 'software'],
          availability: BookAvailability.loaned,
        ),
        Book(
          id: 'book-team-topologies',
          title: 'Team Topologies',
          author: 'Matthew Skelton e Manuel Pais',
          physicalStackId: 'stack-culture',
          tags: ['times', 'organizacao'],
        ),
      ],
      tags: const [
        Tag(
          id: 'tag-product',
          name: 'Produto',
        ),
        Tag(
          id: 'tag-software',
          name: 'Software',
        ),
        Tag(
          id: 'tag-leadership',
          name: 'Lideranca',
        ),
      ],
      borrowers: const [
        Borrower(
          id: 'borrower-internal',
          name: 'Pessoa interna Tissage',
          type: BorrowerType.internal,
          email: 'interno@tissage.com.br',
          organization: 'Tissage',
        ),
        Borrower(
          id: 'borrower-external',
          name: 'Pessoa parceira externa',
          type: BorrowerType.external,
          organization: 'Parceiro',
        ),
      ],
      loans: [
        Loan(
          id: 'loan-clean-architecture',
          bookId: 'book-clean-architecture',
          borrowerId: 'borrower-internal',
          loanedAt: now.subtract(const Duration(days: 7)),
          dueAt: now.add(const Duration(days: 7)),
        ),
      ],
      wishlist: const [
        WishlistItem(
          id: 'wishlist-ai-engineering',
          title: 'AI Engineering',
          author: 'Chip Huyen',
          requestedBy: 'Time de Produto',
          reason: 'Apoiar evolucao futura de sugestoes por IA.',
          priority: WishlistPriority.high,
        ),
      ],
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
