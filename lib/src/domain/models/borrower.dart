enum BorrowerType {
  internal,
  external,
}

class Borrower {
  const Borrower({
    required this.id,
    required this.name,
    required this.type,
    this.email,
    this.organization,
  });

  final String id;
  final String name;
  final BorrowerType type;
  final String? email;
  final String? organization;
}
