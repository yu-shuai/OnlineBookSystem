import { Provider } from 'react-redux';
import { store } from './store/store';
import { BookList } from './components/BookList';

const App = () => (
  <Provider store={store}>
    <main className="min-h-screen w-full bg-transparent py-8 selection:bg-neutral-200">
      <BookList />
    </main>
  </Provider>
);

export default App;
