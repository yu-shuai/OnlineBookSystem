import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import bookReducer from './bookSlice';

export const store = configureStore({
  reducer: { books: bookReducer },
});

store.subscribe(() => {
  try {
    localStorage.setItem('books_data', JSON.stringify(store.getState().books.books));
  } catch (e) {
    console.error('Failed to save books to localStorage:', e);
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
