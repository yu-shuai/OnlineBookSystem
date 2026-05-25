import { ChangeEvent, FormEvent, ReactNode, useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { addBook, deleteBook, updateBook } from '../store/bookSlice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { Book } from '../store/types';

type FormState = Record<'name' | 'price' | 'discount' | 'category' | 'description', string>;

const emptyForm: FormState = { name: '', price: '', discount: '', category: '', description: '' };
const inputClass = 'w-full px-4 py-3 bg-[#F9F6F0]/40 border border-[#EFECE6] rounded-xl text-sm text-[#2C2A29] focus:outline-none focus:border-[#2C2A29] focus:bg-white transition-apple';

export const BookModal = ({ isOpen, onClose, bookToEdit }: {
  isOpen: boolean;
  onClose: () => void;
  bookToEdit: Book | null;
}) => {
  const dispatch = useAppDispatch();
  const books = useAppSelector(state => state.books.books);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const isEdit = Boolean(bookToEdit);

  useEffect(() => {
    setForm(bookToEdit ? {
      name: bookToEdit.name,
      price: String(bookToEdit.price),
      discount: bookToEdit.discount ? String(bookToEdit.discount) : '',
      category: bookToEdit.categories.join(', '),
      description: bookToEdit.description,
    } : emptyForm);
    setError('');
  }, [bookToEdit, isOpen]);

  if (!isOpen) return null;

  const setField = (key: keyof FormState) => (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm({ ...form, [key]: event.target.value });

  const currentCategory = form.category.split(/[,，]/).pop()?.trim().toLowerCase() || '';
  const suggestions = Array.from(new Set(books.flatMap(book => book.categories).map(item => item.trim()).filter(Boolean)))
    .filter(item => currentCategory && item.toLowerCase().includes(currentCategory) && item.toLowerCase() !== currentCategory);

  const pickCategory = (item: string) => {
    const prefix = form.category.slice(0, Math.max(form.category.lastIndexOf(','), form.category.lastIndexOf('，')) + 1);
    setForm({ ...form, category: `${prefix}${prefix ? ' ' : ''}${item}, ` });
    setShowSuggestions(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const price = Number(form.price);
    const discount = form.discount.trim() ? Number(form.discount) : undefined;
    const categories = form.category.split(/[,，]/).map(item => item.trim()).filter(Boolean);

    if (!form.name.trim()) return setError('请输入书名');
    if (!Number.isFinite(price) || price < 0) return setError('请输入有效的价格（不小于0）');
    if (discount !== undefined && (!Number.isFinite(discount) || discount < 0.1 || discount > 9.9)) {
      return setError('折扣必须是 0.1 到 9.9 之间的数字（例如 8.5 表示 8.5折）');
    }
    if (!categories.length) return setError('请输入至少一个书籍分类');

    const book = {
      name: form.name.trim(),
      price,
      discount,
      categories,
      description: form.description.trim(),
    };

    dispatch(bookToEdit ? updateBook({ ...book, id: bookToEdit.id }) : addBook(book));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2C2A29]/10 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-visible bg-[#FBFBFA] border border-[#EFECE6] rounded-3xl p-8 apple-shadow flex flex-col gap-6">
        <button onClick={onClose} className="absolute top-5 right-5 p-1.5 rounded-full text-[#7C7A75] hover:bg-[#F9F6F0] hover:text-[#2C2A29]" aria-label="关闭弹窗">
          <X size={18} />
        </button>

        <div>
          <h2 className="text-xl font-medium tracking-tight text-[#2C2A29] font-serif-zen">{isEdit ? '编辑书籍信息' : '添加全新书籍'}</h2>
          <p className="text-xs text-[#7C7A75] mt-1">{isEdit ? '修改下方信息并保存，或直接移除该书' : '填写图书的各项明细以将其收录至系统'}</p>
        </div>

        {error && <div className="text-xs text-red-600 bg-red-50/20 border border-red-100/60 rounded-xl px-4 py-2.5">{error}</div>}

        <form onSubmit={submit} className="flex flex-col gap-5">
          <Field label="书名">
            <input value={form.name} onChange={setField('name')} placeholder="例如：三体（全集）" className={inputClass} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="价格 (¥)">
              <input type="number" step="0.01" value={form.price} onChange={setField('price')} placeholder="0.00" className={inputClass} />
            </Field>
            <Field label="折扣 (折)">
              <input type="number" step="0.1" min="0.1" max="9.9" value={form.discount} onChange={setField('discount')} placeholder="无折扣留空" className={inputClass} />
            </Field>
          </div>

          <Field label="分类 (逗号分隔)" className="relative">
            <input
              value={form.category}
              onChange={(event) => {
                setField('category')(event);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="例如：科幻, 历史"
              className={inputClass}
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 w-full mt-1 bg-white border border-[#EFECE6] rounded-2xl shadow-[0_12px_30px_rgba(44,42,41,0.06)] z-50 p-1.5 flex flex-col gap-0.5 max-h-40 overflow-y-auto">
                {suggestions.map(item => (
                  <button key={item} type="button" onMouseDown={() => pickCategory(item)} className="w-full text-left px-3 py-2 text-xs text-[#2C2A29] hover:bg-[#F9F6F0] rounded-xl">
                    {item}
                  </button>
                ))}
              </div>
            )}
          </Field>

          <Field label="描述">
            <textarea rows={3} value={form.description} onChange={setField('description')} placeholder="简要介绍一下这本书..." className={`${inputClass} resize-none`} />
          </Field>

          <div className={`flex gap-3 mt-4 ${isEdit ? 'justify-between' : 'justify-end'}`}>
            {bookToEdit && (
              <button type="button" onClick={() => { dispatch(deleteBook(bookToEdit.id)); onClose(); }} className="flex items-center gap-1.5 px-4 py-3 text-red-500 hover:bg-red-50/40 rounded-xl text-sm font-medium">
                <Trash2 size={16} /> 删除图书
              </button>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-5 py-3 bg-[#EFECE6]/50 hover:bg-[#EFECE6] text-[#7C7A75] rounded-xl text-sm font-medium">取消</button>
              <button type="submit" className="px-6 py-3 bg-[#2C2A29] hover:bg-[#3D3A38] text-[#FBFBFA] rounded-xl text-sm font-medium shadow-sm">{isEdit ? '保存修改' : '确认添加'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

const Field = ({ label, className = '', children }: {
  label: string;
  className?: string;
  children: ReactNode;
}) => (
  <label className={`flex flex-col gap-1.5 ${className}`}>
    <span className="text-xs font-medium text-[#7C7A75]">{label}</span>
    {children}
  </label>
);
