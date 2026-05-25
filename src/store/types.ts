export interface Book {
  id: string;
  name: string;
  price: number;
  discount?: number;
  categories: string[];
  description: string;
}

export type SortKey = 'price' | 'name';
export type SortOrder = 'asc' | 'desc';

export interface BookSortConfig {
  key: SortKey;
  order: SortOrder;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
  showUndo?: boolean;
}

export interface BookState {
  books: Book[];
  sortConfig: BookSortConfig | null;
  toasts: ToastMessage[];
  toastCounter: number;
  lastDeletedBooks: Book[];
}
