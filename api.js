import { UNKNOWN_AUTHOR } from './shelf.js';

const SEARCH_URL = 'https://openlibrary.org/search.json';
const TIMEOUT_MS = 12000;

function readBook(entry) {
  if (!entry) return null;
  if (typeof entry.key !== 'string') return null;
  if (entry.key.trim() === '') return null;
  if (typeof entry.title !== 'string') return null;
  const title = entry.title.trim();
  if (title === '') return null;

  let author = UNKNOWN_AUTHOR;
  if (Array.isArray(entry.author_name)) {
    const names = entry.author_name.filter(name => typeof name === 'string' && name.trim() !== '');
    if (names.length > 0) author = names.join(', ');
  }
  return { id: entry.key, title, author };
}

export async function searchBooks(query, request = fetch) {
  const url = new URL(SEARCH_URL);
  url.searchParams.set('q', query);
  url.searchParams.set('lang', 'ru');
  url.searchParams.set('fields', 'key,title,author_name');
  url.searchParams.set('limit', '12');

  const response = await request(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error('Каталог вернул ошибку.');
  const data = await response.json();
  if (!Array.isArray(data?.docs)) throw new Error('Не удалось прочитать список книг.');

  let books = [];
  for (const entry of data.docs) {
    const book = readBook(entry);
    if (!book) continue;
    if (books.some(saved => saved.id === book.id)) continue;
    books = [...books, book];
  }
  return books;
}
