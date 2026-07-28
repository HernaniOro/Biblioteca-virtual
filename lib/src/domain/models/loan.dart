enum LoanStatus {
  active,
  returned,
  overdue,
}

class Loan {
  const Loan({
    required this.id,
    required this.bookId,
    required this.borrowerId,
    required this.loanedAt,
    required this.dueAt,
    this.returnedAt,
  });

  final String id;
  final String bookId;
  final String borrowerId;
  final DateTime loanedAt;
  final DateTime dueAt;
  final DateTime? returnedAt;

  LoanStatus statusAt(DateTime date) {
    if (returnedAt != null) {
      return LoanStatus.returned;
    }

    return date.isAfter(dueAt) ? LoanStatus.overdue : LoanStatus.active;
  }
}
