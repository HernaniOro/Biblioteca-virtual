import 'physical_stack.dart';

enum BookAvailability {
  available,
  loaned,
  unavailable,
}

class Book {
  const Book({
    required this.id,
    required this.title,
    required this.author,
    required this.physicalStackId,
    this.isbn,
    this.tags = const [],
    this.availability = BookAvailability.available,
    this.notes,
  });

  final String id;
  final String title;
  final String author;
  final String physicalStackId;
  final String? isbn;

  /// Tag identifiers are independent from the physical stack location.
  final List<String> tags;
  final BookAvailability availability;
  final String? notes;

  bool belongsToStack(PhysicalStack stack) => physicalStackId == stack.id;
}
