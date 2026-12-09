import test from 'node:test';
import assert from 'node:assert/strict';
import { createManualBook, validateQuery, addBook, changeStatus, removeBook, filterShelf } from '../shelf.js';

const book = { id: 'manual-1', title: 'Солярис', author: 'Станислав Лем' };

test('Ручной ввод удаляет пробелы и сохраняет текст буквально', () => {
  const entry = createManualBook(' <b>Книга</b> ', ' Автор ');
  assert.equal(entry.title, '<b>Книга</b>');
  assert.equal(entry.author, 'Автор');
  assert.ok(entry.id);
  assert.equal(createManualBook('Книга', '').author, 'Автор не указан');
});

test('Проверка длины запроса, названия и автора', () => {
  for (const query of [null, ' ', 'я', 'я'.repeat(121)]) {
    assert.throws(() => validateQuery(query));
  }
  assert.equal(validateQuery('  аи  '), 'аи');
  assert.equal(validateQuery('я'.repeat(120)).length, 120);
  assert.throws(() => createManualBook('  ', 'А'));
  assert.throws(() => createManualBook(null, 'А'));
  assert.throws(() => createManualBook('я'.repeat(201), 'А'));
  assert.throws(() => createManualBook('А', 'я'.repeat(121)));
  assert.throws(() => createManualBook('А', null));
  assert.equal(createManualBook('я'.repeat(200), 'я'.repeat(120)).author.length, 120);
});

test('Добавление, смена статуса, фильтрация и удаление сохраняют исходный массив', () => {
  const original = Object.freeze([]);
  const shelf = addBook(original, book);
  const second = addBook(shelf, { ...book, id: 'manual-2', title: 'Эдем' });
  assert.equal(shelf.length, 1);
  assert.equal(shelf[0].status, 'planned');
  assert.throws(() => addBook(shelf, book), /уже/);
  assert.throws(() => addBook(shelf, { ...book, id: 'manual-3', title: 'СОЛЯРИС' }), /уже/);
  assert.throws(() => changeStatus(shelf, book.id, 'другое'));
  const updated = changeStatus(second, book.id, 'read');
  assert.equal(shelf[0].status, 'planned');
  assert.deepEqual(filterShelf(updated, 'read').map(entry => entry.id), [book.id]);
  assert.equal(filterShelf(updated, 'reading').length, 0);
  assert.equal(filterShelf(updated, 'all').length, 2);
  assert.equal(removeBook(updated, book.id).length, 1);
  assert.equal(updated.length, 2);
});
