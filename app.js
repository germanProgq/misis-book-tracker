import { searchBooks } from './api.js';
import { addBook, changeStatus, createManualBook, filterShelf, removeBook, validateQuery } from './shelf.js';
import { loadShelf, saveShelf, STORAGE_KEY } from './storage.js';
import { showResults, showShelf } from './ui.js';

const searchForm = document.querySelector('#search-form');
const queryField = document.querySelector('#query');
const searchMessage = document.querySelector('#search-message');
const resultsList = document.querySelector('#results');
const manualForm = document.querySelector('#manual-form');
const titleField = document.querySelector('#manual-title');
const authorField = document.querySelector('#manual-author');
const manualMessage = document.querySelector('#manual-message');
const shelfList = document.querySelector('#shelf');
const shelfCount = document.querySelector('#shelf-count');
const shelfMessage = document.querySelector('#shelf-message');
const storageMessage = document.querySelector('#storage-message');
const filter = document.querySelector('#filter');

let shelf = [];
let results = [];
let cachedSearch = null;
let activeQuery = '';
let searchNumber = 0;

function displayShelf() {
  const visible = filterShelf(shelf, filter.value);
  showShelf(shelfList, visible, updateStatus, deleteBook);
  shelfCount.textContent = String(shelf.length);
  shelfMessage.textContent = '';
  if (shelf.length === 0) {
    shelfMessage.textContent = 'Полка пока пуста. Найдите книгу в каталоге или добавьте её вручную.';
  } else if (visible.length === 0) {
    shelfMessage.textContent = 'Книг с таким статусом пока нет.';
  }
}

function displayResults() {
  showResults(resultsList, results, shelf, addFromSearch);
}

function restoreShelf() {
  try {
    const saved = loadShelf(window.localStorage);
    shelf = saved.books;
    storageMessage.textContent = saved.warning;
  } catch {
    storageMessage.textContent = 'Браузер закрыл доступ к локальному хранилищу.';
  }
  displayShelf();
  displayResults();
}

function persist(nextShelf) {
  try {
    saveShelf(window.localStorage, nextShelf);
  } catch {
    storageMessage.textContent = 'Не удалось сохранить изменения. Проверьте доступ к хранилищу браузера.';
    displayShelf();
    return false;
  }
  shelf = nextShelf;
  storageMessage.textContent = '';
  displayShelf();
  return true;
}

function updateStatus(id, status) {
  const updated = changeStatus(shelf, id, status);
  persist(updated);
  // После обновления списка вернём фокус к статусу этой же книги.
  for (const menu of shelfList.querySelectorAll('.book-status')) {
    if (menu.dataset.bookId === id) {
      menu.focus();
      return;
    }
  }
  filter.focus();
}

function deleteBook(id) {
  const updated = removeBook(shelf, id);
  if (persist(updated)) displayResults();
  filter.focus();
}

function addFromSearch(book) {
  try {
    const updated = addBook(shelf, book);
    if (!persist(updated)) return;
    displayResults();
    searchMessage.textContent = 'На полку добавлена книга «' + book.title + '».';
  } catch (error) {
    searchMessage.textContent = error.message;
  }
}

function submitManual(event) {
  event.preventDefault();
  manualMessage.textContent = '';
  try {
    const book = createManualBook(titleField.value, authorField.value);
    const updated = addBook(shelf, book);
    if (!persist(updated)) return;
    manualForm.reset();
    displayResults();
    manualMessage.textContent = 'На полку добавлена книга «' + book.title + '».';
  } catch (error) {
    manualMessage.textContent = error.message;
  }
}

function finishSearch(books) {
  results = books;
  displayResults();
  searchMessage.textContent = 'Найдено в подборке: ' + books.length + '.';
  if (books.length === 0) searchMessage.textContent = 'Книги не найдены. Попробуйте другой запрос.';
}

async function submitSearch(event) {
  event.preventDefault();
  let query;
  try {
    query = validateQuery(queryField.value);
  } catch (error) {
    searchNumber += 1;
    activeQuery = '';
    results = [];
    displayResults();
    searchMessage.textContent = error.message;
    return;
  }

  const key = query.toLowerCase();
  if (activeQuery === key) return;
  searchNumber += 1;
  const currentSearch = searchNumber;
  activeQuery = '';
  if (cachedSearch?.key === key) {
    finishSearch(cachedSearch.books);
    return;
  }

  activeQuery = key;
  results = [];
  displayResults();
  searchMessage.textContent = 'Идёт поиск книг…';
  try {
    const books = await searchBooks(query);
    if (currentSearch !== searchNumber) return;
    cachedSearch = { key, books };
    finishSearch(books);
  } catch {
    if (currentSearch !== searchNumber) return;
    searchMessage.textContent = 'Не удалось загрузить каталог. Попробуйте ещё раз или добавьте книгу вручную.';
  } finally {
    if (currentSearch === searchNumber) activeQuery = '';
  }
}

searchForm.addEventListener('submit', submitSearch);
manualForm.addEventListener('submit', submitManual);
filter.addEventListener('change', displayShelf);
window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY || event.key === null) restoreShelf();
});
restoreShelf();
