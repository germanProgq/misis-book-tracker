import test from 'node:test';
import assert from 'node:assert/strict';
import { searchBooks } from '../api.js';

test('Запрос передаёт строку поиска и выбирает пригодные записи каталога', async () => {
  async function request(url) {
    const address = new URL(url);
    assert.equal(address.origin, 'https://openlibrary.org');
    assert.equal(address.pathname, '/search.json');
    assert.equal(address.searchParams.get('q'), 'роман & море');
    assert.equal(address.searchParams.get('lang'), 'ru');
    const entry = { key: '/works/OL1W', title: ' Море ', author_name: ['Иван', 'Анна'] };
    const books = [null, {}, { key: 11, title: 'Чужая' }, {key: 'ok', title: '   '}, entry, entry,
      {key: 'OL2W', title: 'Без автора'}];
    return Response.json({ docs: books });
  }
  const result = await searchBooks('роман & море', request);
  assert.deepEqual(result, [
    { id: '/works/OL1W', title: 'Море', author: 'Иван, Анна' },
    { id: 'OL2W', title: 'Без автора', author: 'Автор не указан' }
  ]);
});

test('Пустой ответ и ошибки сети, HTTP и формата', async () => {
  assert.deepEqual(await searchBooks('пусто', async () => Response.json({ docs: [] })), []);
  await assert.rejects(searchBooks('ошибка', async () => Response.error()));
  await assert.rejects(searchBooks('ошибка', async () => Response.json({})));
  await assert.rejects(searchBooks('ошибка', async () => new Response('???')));
  await assert.rejects(searchBooks('ошибка', async () => { throw new Error('Нет сети'); }));
});
