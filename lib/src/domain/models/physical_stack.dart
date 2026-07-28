class PhysicalStack {
  const PhysicalStack({
    required this.id,
    required this.name,
    required this.location,
    this.description,
    this.suggestedThemes = const [],
  });

  final String id;
  final String name;
  final String location;
  final String? description;
  final List<String> suggestedThemes;
}
