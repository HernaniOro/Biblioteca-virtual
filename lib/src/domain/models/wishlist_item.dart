enum WishlistPriority {
  low,
  medium,
  high,
}

class WishlistItem {
  const WishlistItem({
    required this.id,
    required this.title,
    required this.requestedBy,
    this.author,
    this.reason,
    this.priority = WishlistPriority.medium,
  });

  final String id;
  final String title;
  final String? author;
  final String requestedBy;
  final String? reason;
  final WishlistPriority priority;
}
