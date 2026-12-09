import test from 'node:test';
import assert from 'node:assert/strict';
import { loadShelf, saveShelf, STORAGE_KEY } from '../storage.js';

const book = { id: 'OL1W', title: 'Эдем', author: 'Станислав Лем', status: 'reading' };
function storageWith(value) {
  return { getItem: key => key === STORAGE_KEY ? value : null };
}

test('Запись и восстановление полки после перезагрузки', () => {
  const memory = new Map();
  const storage = {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value)
  };
  assert.deepEqual(loadShelf(storage), { books: [], warning: '' });
  saveShelf(storage, [book]);
  assert.deepEqual(loadShelf(storage), { books: [book], warning: '' });
});

test('Повреждённый JSON, недоступное хранилище и записи с ошибками', () => {
  for (const value of ['{', '{}', 'null']) {
    assert.ok(loadShelf(storageWith(value)).warning);
  }
  const bad = [null, {}, { ...book, id: '' }, { ...book, title: '' },
    { ...book, author: 5 }, { ...book, status: 'ошибка' }, book, book];
  const recovered = loadShelf(storageWith(JSON.stringify(bad)));
  assert.deepEqual(recovered.books, [book]);
  assert.ok(recovered.warning);
  assert.ok(loadShelf(null).warning);
  assert.throws(() => saveShelf(null, [book]), /сохранить/);
});

test('Большая полка сохраняет порядок и все десять тысяч записей', () => {
  const books = Array.from({ length: 10000 }, (_, index) => ({
    ...book, id: 'книга-' + index
  }));
  const restored = loadShelf(storageWith(JSON.stringify(books)));
  assert.equal(restored.warning, '');
  assert.deepEqual(restored.books, books);
});
