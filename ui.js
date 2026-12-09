import { hasBook, STATUS_LABELS } from './shelf.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function bookRow(book) {
  const row = element('li', 'book-row', '');
  const info = element('div', 'book-info', '');
  info.append(element('h3', 'book-title', book.title));
  info.append(element('p', 'book-author', book.author));
  row.append(info);
  return row;
}

function button(text, onClick) {
  const control = element('button', 'book-button', text);
  control.type = 'button';
  control.addEventListener('click', onClick);
  return control;
}

export function showResults(container, results, shelf, onAdd) {
  container.replaceChildren();
  for (const book of results) {
    const row = bookRow(book);
    const add = button('На полку', () => onAdd(book));
    if (hasBook(shelf, book)) {
      add.textContent = 'На полке';
      add.disabled = true;
    }
    row.append(add);
    container.append(row);
  }
}

function statusMenu(book, onChange) {
  const menu = element('select', 'book-status', '');
  menu.dataset.bookId = book.id;
  menu.setAttribute('aria-label', 'Статус книги „' + book.title + '“');
  for (const [value, label] of Object.entries(STATUS_LABELS)) {
    const option = element('option', '', label);
    option.value = value;
    menu.append(option);
  }
  menu.value = book.status;
  menu.addEventListener('change', () => onChange(book.id, menu.value));
  return menu;
}

export function showShelf(container, books, onChange, onRemove) {
  container.replaceChildren();
  for (const book of books) {
    const row = bookRow(book);
    const controls = element('div', 'book-actions', '');
    const remove = button('Удалить', () => onRemove(book.id));
    remove.classList.add('remove-button');
    remove.setAttribute('aria-label', 'Удалить книгу „' + book.title + '“');
    controls.append(statusMenu(book, onChange), remove);
    row.append(controls);
    container.append(row);
  }
}
