import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { setImmediate as finishEvents } from 'node:timers/promises';
import { STORAGE_KEY } from '../storage.js';

const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/' });
const originalFetch = globalThis.fetch;
const document = dom.window.document;
const field = selector => document.querySelector(selector);

function submit(formId) {
  field(formId).dispatchEvent(new dom.window.Event('submit', { cancelable: true }));
}

function select(control, value) {
  control.value = value;
  control.dispatchEvent(new dom.window.Event('change'));
}

function search(text) {
  field('#query').value = text;
  submit('#search-form');
}

before(async () => {
  globalThis.window = dom.window;
  globalThis.document = document;
  await import('../app.js');
});

after(() => {
  globalThis.fetch = originalFetch;
  delete globalThis.document;
  delete globalThis.window;
  dom.window.close();
});

test('Ручной ввод, безопасный текст, фильтр и управление с клавиатуры', () => {
  submit('#manual-form');
  assert.match(field('#manual-message').textContent, /Введите название/);
  field('#manual-title').value = '<b>Эдем</b>';
  submit('#manual-form');
  assert.equal(field('.book-title').textContent, '<b>Эдем</b>');
  assert.equal(field('#shelf b'), null);
  field('#manual-title').value = '<b>Эдем</b>';
  submit('#manual-form');
  assert.match(field('#manual-message').textContent, /уже/);
  const menu = field('.book-status');
  menu.focus();
  select(menu, 'reading');
  assert.equal(field('.book-status').value, 'reading');
  assert.equal(document.activeElement, field('.book-status'));
  select(field('#filter'), 'read');
  assert.match(field('#shelf-message').textContent, /таким статусом/);
  select(field('#filter'), 'all');
  field('.remove-button').click();
  assert.equal(field('#shelf-count').textContent, '0');
  assert.equal(document.activeElement, field('#filter'));
});

test('Каталог показывает загрузку и пропускает повторные запросы', async () => {
  let calls = 0;
  const pending = Promise.withResolvers();
  globalThis.fetch = () => { calls += 1; return pending.promise; };
  search('я');
  assert.match(field('#search-message').textContent, /два символа/);
  search('Эдем');
  search('ЭДЕМ');
  assert.match(field('#search-message').textContent, /Идёт поиск/);
  pending.resolve(Response.json({ docs: [{ key: 'OL1W', title: 'Эдем' }] }));
  await finishEvents();
  field('#results button').click();
  assert.equal(field('#results button').disabled, true);
  assert.match(field('#search-message').textContent, /добавлена/);
  search(' Эдем ');
  assert.equal(calls, 1);
  assert.equal(field('#results .book-title').textContent, 'Эдем');
});

test('Поздний ответ не заменяет актуальный, после ошибки можно повторить запрос', async () => {
  const old = Promise.withResolvers();
  globalThis.fetch = () => old.promise;
  search('Первый');
  globalThis.fetch = async () => Response.error();
  search('Второй');
  await finishEvents();
  assert.match(field('#search-message').textContent, /Не удалось/);
  globalThis.fetch = async () => Response.json({ docs: [] });
  search('Второй');
  await finishEvents();
  assert.match(field('#search-message').textContent, /не найдены/);
  old.resolve(Response.json({ docs: [{ key: 'OL4W', title: 'Старый ответ' }] }));
  await finishEvents();
  assert.equal(field('#results').children.length, 0);
});

test('Событие другой вкладки восстанавливает полку, ошибка записи не удаляет книгу', t => {
  const book = { id: 'семь', title: 'Остров', author: 'Анна', status: 'read' };
  dom.window.localStorage.setItem(STORAGE_KEY, JSON.stringify([book]));
  dom.window.dispatchEvent(new dom.window.StorageEvent('storage', { key: STORAGE_KEY }));
  assert.equal(field('#shelf .book-title').textContent, 'Остров');
  t.mock.method(dom.window.Storage.prototype, 'setItem', () => { throw new Error(); });
  field('.remove-button').click();
  assert.match(field('#storage-message').textContent, /Не удалось сохранить/);
  assert.equal(field('#shelf .book-title').textContent, 'Остров');
});
