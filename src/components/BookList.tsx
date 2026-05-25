import { ChangeEvent, MouseEvent, useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, Download, Info, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { clearSort, deleteBook, deleteBooks, importBooks, removeToast, sortBooks, undoDelete } from '../store/bookSlice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { Book, SortKey, SortOrder, ToastMessage } from '../store/types';
import { BookModal } from './BookModal';

type ImportBook = Partial<Book> & { category?: string };

const shades = ['bg-[#2C2A29]', 'bg-[#7C7A75]', 'bg-[#A6A39E]', 'bg-[#C8C5C0]', 'bg-[#EFECE6]'];
const cardClass = 'bg-white border border-[#EFECE6] rounded-2xl shadow-[0_2px_12px_rgba(44,42,41,0.015)]';
const sortOptions: [SortKey, SortOrder, string][] = [
  ['price', 'asc', '价格：从低到高'],
  ['price', 'desc', '价格：从高到低'],
  ['name', 'asc', '书名：字母升序 (A-Z)'],
  ['name', 'desc', '书名：字母降序 (Z-A)'],
];

const actualPrice = (book: Book) => book.discount ? book.price * book.discount / 10 : book.price;
const makeId = () => `book_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const normalizeBook = (raw: unknown): Book | null => {
  if (!raw || typeof raw !== 'object') return null;
  const book = raw as ImportBook;
  const categories = Array.isArray(book.categories) ? book.categories : book.category ? [book.category] : [];
  if (!book.name || typeof book.price !== 'number' || !categories.length) return null;
  return {
    id: book.id || makeId(),
    name: book.name,
    price: book.price,
    discount: typeof book.discount === 'number' && book.discount > 0 && book.discount < 10 ? book.discount : undefined,
    categories,
    description: book.description || '',
  };
};

const ToastItem = ({ toast }: { toast: ToastMessage }) => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const timer = setTimeout(() => dispatch(removeToast(toast.id)), 4500);
    return () => clearTimeout(timer);
  }, [dispatch, toast.id]);

  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200/60 bg-white/95 text-xs font-medium shadow-[0_8px_30px_rgb(0,0,0,0.04)] backdrop-blur-md animate-slide-in">
      {toast.type === 'success' ? <CheckCircle2 size={14} className="text-gray-900 shrink-0" /> : <Info size={14} className="text-gray-500 shrink-0" />}
      <span className="text-gray-700">{toast.message}</span>
      {toast.showUndo && <button onClick={() => { dispatch(undoDelete()); dispatch(removeToast(toast.id)); }} className="text-gray-900 font-bold hover:underline px-1">撤销</button>}
      <button onClick={() => dispatch(removeToast(toast.id))} className="p-0.5 ml-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"><X size={12} /></button>
    </div>
  );
};

export const BookList = () => {
  const dispatch = useAppDispatch();
  const { books, sortConfig, toasts } = useAppSelector(state => state.books);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortOpen, setSortOpen] = useState(false);
  const [activeBook, setActiveBook] = useState<Book | null>();
  const [confirmDelete, setConfirmDelete] = useState<{ type: 'single' | 'batch'; id?: string; title?: string } | null>(null);

  const filteredBooks = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return books.filter(book => {
      const inCategory = !category || book.categories.includes(category);
      const inSearch = !keyword || [book.name, book.description, ...book.categories].some(text => text.toLowerCase().includes(keyword));
      return inCategory && inSearch;
    });
  }, [books, category, query]);

  const categoryStats = useMemo(() => {
    const counts = books.reduce<Record<string, number>>((map, book) => {
      (book.categories.length ? book.categories : ['未分类']).forEach(item => { map[item] = (map[item] || 0) + 1; });
      return map;
    }, {});
    const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count, percentage: total ? count / total * 100 : 0 }))
      .sort((a, b) => b.count - a.count);
  }, [books]);

  useEffect(() => {
    const ids = new Set(books.map(book => book.id));
    setSelectedIds(prev => prev.filter(id => ids.has(id)));
  }, [books]);

  const filteredIds = filteredBooks.map(book => book.id);
  const allSelected = filteredIds.length > 0 && filteredIds.every(id => selectedIds.includes(id));
  const totalValue = books.reduce((sum, book) => sum + actualPrice(book), 0);
  const stats = [
    ['总藏书量', books.length, '本'],
    ['总资产估值', totalValue.toFixed(2), '¥'],
    ['平均单价', (books.length ? totalValue / books.length : 0).toFixed(2), '¥'],
  ];

  const toggle = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  const toggleAll = () => setSelectedIds(prev => allSelected ? prev.filter(id => !filteredIds.includes(id)) : Array.from(new Set([...prev, ...filteredIds])));
  const openEdit = (book: Book, event: MouseEvent) => {
    if ((event.target as HTMLElement).closest('.no-row-click')) return;
    setActiveBook(book);
  };
  const chooseSort = (key: SortKey, order: SortOrder) => {
    dispatch(sortBooks({ key, order }));
    setSortOpen(false);
  };

  const exportData = () => {
    const link = document.createElement('a');
    link.href = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(books, null, 2))}`;
    link.download = `books_backup_${Date.now()}.json`;
    link.click();
  };

  const importData = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error();
        const normalized = parsed.map(normalizeBook).filter((book): book is Book => Boolean(book));
        normalized.length ? dispatch(importBooks(normalized)) : alert('未能在 JSON 中解析到符合规范的图书列表');
      } catch {
        alert('读取或解析 JSON 文件失败');
      }
      event.target.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  };

  const requestDelete = (book: Book) => setConfirmDelete({ type: 'single', id: book.id, title: book.name });
  const confirm = () => {
    if (!confirmDelete) return;
    confirmDelete.type === 'single' && confirmDelete.id ? dispatch(deleteBook(confirmDelete.id)) : dispatch(deleteBooks(selectedIds));
    if (confirmDelete.type === 'batch') setSelectedIds([]);
    setConfirmDelete(null);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-12 flex flex-col gap-8">
      <div className="fixed top-6 right-6 z-50 flex flex-col gap-2 max-w-sm">{toasts.map(toast => <ToastItem key={toast.id} toast={toast} />)}</div>

      {selectedIds.length > 0 && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40 bg-[#2C2A29] text-[#FBFBFA] px-6 py-3 rounded-full shadow-[0_12px_30px_rgba(44,42,41,0.15)] flex items-center gap-5 border border-[#3D3A38] animate-slide-down">
          <span className="text-xs font-medium">已选择 <b>{selectedIds.length}</b> 本图书</span>
          <button onClick={() => setConfirmDelete({ type: 'batch' })} className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 font-semibold"><Trash2 size={13} />批量删除</button>
          <button onClick={() => setSelectedIds([])} className="text-xs text-[#A6A39E] hover:text-[#FBFBFA]">取消</button>
        </div>
      )}

      <h1 className="text-4xl sm:text-5xl font-light tracking-tight text-[#2C2A29] font-serif-zen select-none">MyBookshelf</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {stats.map(([label, value, unit]) => (
          <div key={label} className={`${cardClass} p-5 flex flex-col gap-1.5`}>
            <span className="text-[10px] font-semibold text-[#7C7A75] uppercase tracking-wider">{label}</span>
            <div className="flex items-baseline gap-1">
              {unit === '¥' && <span className="text-xs text-[#7C7A75] font-semibold">¥</span>}
              <span className="text-2xl font-light tracking-tight text-[#2C2A29] tabular-nums">{value}</span>
              {unit !== '¥' && <span className="text-xs text-[#7C7A75]">{unit}</span>}
            </div>
          </div>
        ))}
      </div>

      {books.length > 0 && (
        <div className={`${cardClass} p-5 flex flex-col gap-4`}>
          <div className="flex justify-between items-center text-[10px] font-semibold text-[#7C7A75] uppercase tracking-wider">
            <span>各分类图书分布占比</span><span>共 {categoryStats.length} 个分类</span>
          </div>
          <div className="w-full h-1.5 bg-[#F9F6F0] rounded-full overflow-hidden flex">
            {categoryStats.map((item, index) => <div key={item.name} className={`${shades[index % shades.length]} h-full`} style={{ width: `${item.percentage}%` }} title={`${item.name}: ${item.count}本 (${item.percentage.toFixed(1)}%)`} />)}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {categoryStats.map((item, index) => (
              <button key={item.name} onClick={() => { setCategory(item.name); setQuery(''); }} className="flex items-center gap-1.5 hover:bg-[#F9F6F0] px-2 py-0.5 rounded-md text-left" title="点击筛选此分类">
                <span className={`w-1.5 h-1.5 rounded-full ${shades[index % shades.length]}`} />
                <span className="text-[10px] font-medium text-[#7C7A75]">{item.name}</span>
                <span className="text-[9px] text-[#A6A39E] tabular-nums">{item.percentage.toFixed(0)}%</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className={`relative z-30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/60 backdrop-blur-md p-4 ${cardClass}`}>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="relative flex items-center w-full sm:w-80">
            <Search size={14} className="absolute left-3.5 text-[#7C7A75]" />
            <div className="w-full flex items-center gap-1.5 pl-9 pr-8 py-1.5 bg-[#F9F6F0]/40 border border-[#EFECE6] rounded-full min-h-[34px] focus-within:border-[#2C2A29] focus-within:bg-white">
              {category && (
                <span className="inline-flex items-center gap-1 bg-[#2C2A29] text-white text-[10px] font-semibold rounded-full px-2.5 py-0.5 shrink-0">
                  分类: {category}<button onClick={() => setCategory(null)} title="清除分类筛选"><X size={8} /></button>
                </span>
              )}
              <input value={query} onChange={event => setQuery(event.target.value)} placeholder={category ? '在当前分类下搜索...' : '搜索书名、分类或描述...'} className="w-full bg-transparent focus:outline-none text-[#2C2A29] text-xs" />
              {query && <button onClick={() => setQuery('')} className="absolute right-3 p-0.5 rounded-full hover:bg-[#F9F6F0] text-[#7C7A75]"><X size={12} /></button>}
            </div>
          </div>
          <div className="flex items-center gap-0.5 border-l border-[#EFECE6] pl-3 shrink-0">
            <button onClick={exportData} className="p-1.5 text-[#7C7A75] hover:text-[#2C2A29] hover:bg-[#F9F6F0]/60 rounded-full" title="导出备份数据 (JSON)"><Download size={14} /></button>
            <label className="p-1.5 text-[#7C7A75] hover:text-[#2C2A29] hover:bg-[#F9F6F0]/60 rounded-full cursor-pointer" title="导入备份数据 (JSON)">
              <Upload size={14} /><input type="file" accept=".json" onChange={importData} className="hidden" />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          <div className="relative">
            <button onClick={() => setSortOpen(!sortOpen)} className="flex items-center gap-1.5 px-4 py-2 bg-white border border-[#EFECE6] hover:bg-[#F9F6F0] text-[#7C7A75] rounded-full text-xs font-semibold">
              <span className="font-normal">排序方式：</span><span className="text-[#2C2A29]">{sortConfig ? `${sortConfig.key === 'price' ? '价格' : '书名'} (${sortConfig.order === 'asc' ? '升序' : '降序'})` : '默认排序'}</span>
              <ChevronDown size={11} className={sortOpen ? 'rotate-180' : ''} />
            </button>
            {sortOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white border border-[#EFECE6] rounded-2xl shadow-[0_8px_30px_rgba(44,42,41,0.05)] p-1.5 z-50 flex flex-col gap-0.5">
                  {sortOptions.map(([key, order, label]) => (
                    <button key={`${key}-${order}`} onClick={() => chooseSort(key, order)} className="flex items-center justify-between px-3 py-2 text-xs text-[#2C2A29] hover:bg-[#F9F6F0] rounded-xl text-left">
                      {label}{sortConfig?.key === key && sortConfig.order === order && <Check size={12} />}
                    </button>
                  ))}
                  {sortConfig && <button onClick={() => { dispatch(clearSort()); setSortOpen(false); }} className="border-t border-[#EFECE6] mt-1 px-3 py-2 text-xs text-red-500 hover:bg-red-50 rounded-xl text-left font-medium">重置排序</button>}
                </div>
              </>
            )}
          </div>
          <button onClick={() => setActiveBook(null)} className="flex items-center gap-1.5 px-5 py-2 bg-[#2C2A29] hover:bg-[#3D3A38] text-[#FBFBFA] rounded-full text-xs font-semibold">
            <Plus size={13} />添加书籍
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3.5">
        {filteredBooks.length > 0 && (
          <div className="flex items-center justify-between px-5 py-1 text-[11px] text-[#7C7A75] font-semibold tracking-wider uppercase select-none">
            <button onClick={toggleAll} className="flex items-center gap-2.5 no-row-click">
              <span className={`w-4 h-4 flex items-center justify-center rounded border ${allSelected ? 'border-[#2C2A29] bg-[#2C2A29] text-[#FBFBFA]' : selectedIds.length ? 'border-[#2C2A29] bg-[#F9F6F0] text-[#2C2A29]' : 'border-[#EFECE6] bg-white'}`}>
                {allSelected ? <Check size={10} strokeWidth={3} /> : selectedIds.length ? <span className="w-1.5 h-0.5 bg-[#2C2A29] rounded-full" /> : null}
              </span>
              全选
            </button>
            <span>共 {filteredBooks.length} 项</span>
          </div>
        )}

        {filteredBooks.length ? filteredBooks.map(book => <BookRow key={book.id} book={book} selected={selectedIds.includes(book.id)} onToggle={toggle} onEdit={openEdit} onDelete={requestDelete} onCategory={item => { setCategory(item); setQuery(''); }} />) : (
          <div className={`${cardClass} rounded-3xl p-16 text-center`}>
            <h3 className="text-sm font-semibold text-[#2C2A29]">未找到相关图书</h3>
            <p className="text-xs text-[#7C7A75] mt-1">请尝试修改搜索词或点击右上角创建新书籍。</p>
          </div>
        )}
      </div>

      <BookModal isOpen={activeBook !== undefined} onClose={() => setActiveBook(undefined)} bookToEdit={activeBook ?? null} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#2C2A29]/10 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FBFBFA] border border-[#EFECE6] rounded-2xl max-w-sm w-full p-6 shadow-[0_12px_40px_rgba(44,42,41,0.08)] animate-slide-in flex flex-col gap-5">
            <div className="flex flex-col gap-2 text-center">
              <h3 className="font-serif-zen text-[15px] font-semibold text-[#2C2A29]">{confirmDelete.type === 'single' ? '确认删除书籍' : '确认批量删除'}</h3>
              <p className="text-xs text-[#7C7A75] leading-relaxed">
                {confirmDelete.type === 'single' ? <>您确定要删除书籍 <b className="text-[#2C2A29]">《{confirmDelete.title}》</b> 吗？删除后此操作无法撤销。</> : <>您确定要删除选中的 <b className="text-[#2C2A29]">{selectedIds.length}</b> 本书籍吗？删除后此操作无法撤销。</>}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-grow py-2 px-4 rounded-full border border-[#EFECE6] hover:bg-[#F9F6F0] text-[#7C7A75] text-xs font-semibold">取消</button>
              <button onClick={confirm} className="flex-grow py-2 px-4 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-semibold">确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const BookRow = ({ book, selected, onToggle, onEdit, onDelete, onCategory }: {
  book: Book;
  selected: boolean;
  onToggle: (id: string) => void;
  onEdit: (book: Book, event: MouseEvent) => void;
  onDelete: (book: Book) => void;
  onCategory: (category: string) => void;
}) => (
  <div onClick={event => onEdit(book, event)} className={`group relative bg-white border rounded-2xl p-5 flex items-center justify-between shadow-[0_2px_12px_rgba(44,42,41,0.015)] hover:bg-[#F9F6F0]/40 cursor-pointer ${selected ? 'border-[#2C2A29] bg-[#F9F6F0]/20' : 'border-[#EFECE6]'}`}>
    <div className="flex items-center gap-4">
      <button onClick={() => onToggle(book.id)} className={`no-row-click w-5 h-5 flex items-center justify-center rounded-md border ${selected ? 'border-[#2C2A29] bg-[#2C2A29] text-[#FBFBFA]' : 'border-[#EFECE6] bg-white hover:border-[#7C7A75]'}`}>
        {selected && <Check size={11} strokeWidth={3} />}
      </button>
      <div>
        <div className="flex items-center flex-wrap gap-2.5">
          <h3 className="text-sm font-serif-zen font-medium text-[#2C2A29]">{book.name}</h3>
          {book.categories.map(item => (
            <button key={item} onClick={(event) => { event.stopPropagation(); onCategory(item); }} className="border border-[#EFECE6] text-[#7C7A75] text-[10px] rounded-sm px-2 py-0.5 hover:border-[#2C2A29] hover:text-[#2C2A29]" title={`点击筛选分类：${item}`}>
              {item}
            </button>
          ))}
        </div>
        <p className={`text-xs mt-1 font-normal ${book.description ? 'text-[#7C7A75] line-clamp-1 max-w-lg sm:max-w-xl' : 'text-[#C8C5C0] italic select-none'}`}>{book.description || '暂无相关描述'}</p>
      </div>
    </div>
    <div className="flex items-center gap-4 no-row-click shrink-0">
      {book.discount ? (
        <div className="flex flex-col items-end gap-0.5">
          <div className="flex items-center gap-1.5"><span className="text-[10px] text-[#7C7A75] border border-[#EFECE6] px-1.5 py-0.5 rounded">{book.discount}折</span><Price value={actualPrice(book)} /></div>
          <span className="line-through text-[11px] text-[#A6A39E] tabular-nums">¥{book.price.toFixed(2)}</span>
        </div>
      ) : <Price value={book.price} />}
      <span className="text-[10px] font-medium text-[#C8C5C0] opacity-0 group-hover:opacity-100">点击编辑</span>
      <button onClick={() => onDelete(book)} className="p-1.5 text-[#7C7A75] hover:text-red-500 rounded-full hover:bg-[#F9F6F0] opacity-0 group-hover:opacity-100 focus:opacity-100" title="删除此书">
        <Trash2 size={13} />
      </button>
    </div>
  </div>
);

const Price = ({ value }: { value: number }) => <span className="text-sm font-light text-[#2C2A29] tabular-nums tracking-tight">¥{value.toFixed(2)}</span>;
