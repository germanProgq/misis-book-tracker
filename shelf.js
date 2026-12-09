export const STATUS_LABELS = Object.freeze({
  planned: 'В планах',
  reading: 'Читаю',
  read: 'Прочитано'
});

export const UNKNOWN_AUTHOR = 'Автор не указан';

export function validateQuery(value) {
  if (typeof value !== 'string') throw new Error('Введите поисковый запрос.');
  const query = value.trim();
  if (query.length === 0) throw new Error('Введите название книги или имя автора.');
  if (query.length < 2) throw new Error('Введите хотя бы два символа.');
  if (query.length > 120) throw new Error('Сократите запрос до 120 символов.');
  return query;
}

export function createManualBook(titleValue, authorValue) {
  if (typeof titleValue !== 'string') throw new Error('Введите название книги.');
  const title = titleValue.trim();
  if (title.length === 0) throw new Error('Введите название книги.');
  if (title.length > 200) throw new Error('Название должно быть не длиннее 200 символов.');

  if (typeof authorValue !== 'string') throw new Error('Проверьте имя автора.');
  const author = authorValue.trim();
  if (author.length > 120) throw new Error('Имя автора должно быть не длиннее 120 символов.');
  const id = 'manual-' + JSON.stringify([title, author]);
  return { id, title, author: author || UNKNOWN_AUTHOR };
}

export function hasBook(shelf, book) {
  for (const entry of shelf) {
    if (entry.id === book.id) return true;
    const sameTitle = entry.title.toLowerCase() === book.title.toLowerCase();
    const sameAuthor = entry.author.toLowerCase() === book.author.toLowerCase();
    if (sameTitle && sameAuthor) return true;
  }
  return false;
}

export function addBook(shelf, book) {
  if (hasBook(shelf, book)) throw new Error('Эта книга уже на полке.');
  return [...shelf, { ...book, status: 'planned' }];
}

export function changeStatus(shelf, id, status) {
  if (!Object.hasOwn(STATUS_LABELS, status)) throw new Error('Выберите статус из списка.');
  return shelf.map(book => {
    if (book.id === id) return { ...book, status };
    return book;
  });
}

export function removeBook(shelf, id) {
  return shelf.filter(book => book.id !== id);
}

export function filterShelf(shelf, filter) {
  if (filter === 'all') return shelf;
  return shelf.filter(book => book.status === filter);
}
