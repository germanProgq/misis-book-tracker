import { STATUS_LABELS } from './shelf.js';

export const STORAGE_KEY = 'book-tracker.shelf.v1';

function isSavedBook(book) {
  if (!book) return false;
  if (typeof book.id !== 'string') return false;
  if (!book.id.trim()) return false;
  if (typeof book.title !== 'string') return false;
  if (!book.title.trim()) return false;
  if (typeof book.author !== 'string') return false;
  if (!book.author.trim()) return false;
  return Object.hasOwn(STATUS_LABELS, book.status);
}

export function loadShelf(storage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { books: [], warning: '' };
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) throw new Error('Неверный формат полки.');
    const validBooks = saved.filter(isSavedBook);
    const byId = new Map(validBooks.map(book => [book.id, book]));
    const books = Array.from(byId.values());
    let warning = '';
    if (books.length < saved.length) warning = 'Часть записей пропущена из-за ошибки в данных.';
    return { books, warning };
  } catch {
    return { books: [], warning: 'Не удалось прочитать сохранённую полку.' };
  }
}

export function saveShelf(storage, books) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch {
    throw new Error('Не удалось сохранить изменения. Проверьте доступ к хранилищу браузера.');
  }
}
