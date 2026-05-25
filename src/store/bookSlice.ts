import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Book, BookState, SortKey, SortOrder } from './types';

const initialBooks: Book[] = [
  ['1', '三体（全集）', 99, 8.5, ['科幻'], '刘慈欣所著的科幻小说三部曲，讲述人类与三体文明的兴衰历程。'],
  ['2', '人类简史', 68, 9, ['历史'], '尤瓦尔·赫拉利讲述人类从远古石器时代走向21世纪的史诗般历程。'],
  ['3', 'JavaScript高级程序设计（第4版）', 129, undefined, ['计算机'], '前端开发者的“红宝书”，深入理解 JavaScript 核心技术的经典著作。'],
  ['4', '设计模式：可复用面向对象软件的基础', 89, undefined, ['计算机'], '软件开发领域的经典之作，系统介绍 23 个经典设计模式。'],
  ['5', '百年孤独', 55, 7.8, ['文学'], '加西亚·马尔克斯的魔幻现实主义代表作，展现布恩迪亚家族七代人的传奇故事。'],
  ['6', '瓦尔登湖', 38, 8, ['文学', '哲学'], '梭罗独居瓦尔登湖畔的思考记录，倡导回归自然与极简生活。'],
  ['7', '艺术的故事', 150, 7.5, ['艺术', '历史'], '贡布里希撰写的艺术史名著，通俗易懂地梳理了从史前到现代的艺术演进。'],
  ['8', '江村经济', 45, undefined, ['社会学', '人类学'], '费孝通的社会人类学里程碑之作，深入剖析中国乡村的社会与经济结构。'],
].map(([id, name, price, discount, categories, description]) => ({
  id,
  name,
  price,
  discount,
  categories,
  description,
} as Book));

const makeId = () => `book_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
const actualPrice = (book: Book) => book.discount ? book.price * book.discount / 10 : book.price;

const sortInPlace = (books: Book[], key: SortKey, order: SortOrder) => {
  books.sort((a, b) => {
    const value = key === 'price'
      ? actualPrice(a) - actualPrice(b)
      : a.name.localeCompare(b.name, 'zh-CN');
    return order === 'asc' ? value : -value;
  });
};

const applySort = (state: BookState) => {
  if (state.sortConfig) sortInPlace(state.books, state.sortConfig.key, state.sortConfig.order);
};

const toast = (state: BookState, type: BookState['toasts'][number]['type'], message: string, showUndo = false) => {
  state.toasts.push({ id: `toast_${++state.toastCounter}`, type, message, showUndo });
};

const loadBooks = () => {
  try {
    const cached = JSON.parse(localStorage.getItem('books_data') || 'null') as Book[] | null;
    if (!cached) return initialBooks;
    const cachedIds = new Set(cached.map(book => book.id));
    return [...cached, ...initialBooks.filter(book => !cachedIds.has(book.id))];
  } catch {
    return initialBooks;
  }
};

const initialState: BookState = {
  books: loadBooks(),
  sortConfig: null,
  toasts: [],
  toastCounter: 0,
  lastDeletedBooks: [],
};

const bookSlice = createSlice({
  name: 'books',
  initialState,
  reducers: {
    addBook: {
      reducer: (state, action: PayloadAction<Book>) => {
        state.books.push(action.payload);
        applySort(state);
        toast(state, 'success', `成功收录《${action.payload.name}》`);
      },
      prepare: (book: Omit<Book, 'id'>) => ({ payload: { ...book, id: makeId() } }),
    },
    updateBook: (state, action: PayloadAction<Book>) => {
      const index = state.books.findIndex(book => book.id === action.payload.id);
      if (index < 0) return;
      state.books[index] = action.payload;
      applySort(state);
      toast(state, 'success', `已保存对《${action.payload.name}》的修改`);
    },
    deleteBook: (state, action: PayloadAction<string>) => {
      const index = state.books.findIndex(book => book.id === action.payload);
      if (index < 0) return;
      const [deleted] = state.books.splice(index, 1);
      state.lastDeletedBooks = [{ ...deleted }];
      toast(state, 'info', `已将《${deleted.name}》移出书架`, true);
    },
    deleteBooks: (state, action: PayloadAction<string[]>) => {
      const ids = new Set(action.payload);
      const deleted = state.books.filter(book => ids.has(book.id));
      if (!deleted.length) return;
      state.books = state.books.filter(book => !ids.has(book.id));
      state.lastDeletedBooks = deleted;
      toast(state, 'info', `已成功批量移除 ${deleted.length} 本图书`, true);
    },
    undoDelete: (state) => {
      if (!state.lastDeletedBooks.length) return;
      const count = state.lastDeletedBooks.length;
      state.books.push(...state.lastDeletedBooks);
      state.lastDeletedBooks = [];
      applySort(state);
      toast(state, 'success', count === 1 ? '已撤销删除' : `已成功恢复 ${count} 本图书`);
    },
    importBooks: (state, action: PayloadAction<Book[]>) => {
      state.books = action.payload;
      applySort(state);
      toast(state, 'success', `成功导入 ${action.payload.length} 本图书`);
    },
    sortBooks: (state, action: PayloadAction<{ key: SortKey; order: SortOrder }>) => {
      state.sortConfig = action.payload;
      sortInPlace(state.books, action.payload.key, action.payload.order);
      toast(state, 'info', `图书列表已按${action.payload.key === 'price' ? '价格' : '书名'}${action.payload.order === 'asc' ? '升序' : '降序'}排列`);
    },
    clearSort: (state) => {
      state.sortConfig = null;
      toast(state, 'info', '已重置排序规则');
    },
    removeToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter(item => item.id !== action.payload);
    },
  },
});

export const { addBook, updateBook, deleteBook, deleteBooks, undoDelete, importBooks, sortBooks, clearSort, removeToast } = bookSlice.actions;
export default bookSlice.reducer;
