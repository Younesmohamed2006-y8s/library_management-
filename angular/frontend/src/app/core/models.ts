export interface Book {
  id: number;
  title: string;
  author: string | null;
  isbn: string | null;
  category: string | null;
  totalCopies: number;
  availableCopies: number;
}

export interface BookInput {
  title: string;
  author: string | null;
  isbn: string | null;
  category: string | null;
  totalCopies: number;
}

export interface Member {
  id: number;
  name: string;
  email: string;
  phone: string | null;
}

export interface MemberInput {
  name: string;
  email: string;
  phone: string | null;
}

export interface Loan {
  id: number;
  bookId: number;
  memberId: number;
  loanDate: string;
  dueDate: string;
  returnDate: string | null;
}

export interface LoanInput {
  bookId: number;
  memberId: number;
  dueDate: string | null;
}

export type LoanStatus = 'all' | 'active' | 'overdue' | 'returned';

export interface Stats {
  books: number;
  copies: number;
  members: number;
  active: number;
  overdue: number;
}

/** Error response returned by Spring Boot's default error handler. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message?: string;
  path: string;
  errors?: { defaultMessage?: string }[];
}
