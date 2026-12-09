// Запускайте при работающем локальном сервере. Подробности — в README.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { expect } = require('playwright/test');
const address = process.env.BOOK_TRACKER_URL || 'http://127.0.0.1:8000';
const catalog = 'https://openlibrary.org/search.json*';

const book = {
  key: '/works/OL123W',
  title: 'Солярис',
  author_name: ['Станислав Лем']
};

async function search(page, query) {
  await page.locator('#query').fill(query);
  await page.locator('#query').press('Enter');
}

async function openManualForm(page) {
  const title = page.locator('#manual-title');
  if (await title.isHidden()) {
    await page.locator('details summary').click();
  }
}

async function checkCatalog(page) {
  // Удерживаем ответ до проверки сообщения о загрузке.
  const responseGate = Promise.withResolvers();
  let requestCount = 0;
  await page.route(catalog, async route => {
    requestCount += 1;
    assert.equal(new URL(route.request().url()).searchParams.get('q'), 'Солярис');
    await responseGate.promise;
    await route.fulfill({ json: { docs: [book] } });
  });

  await search(page, ' ');
  await expect(page.locator('#search-message')).toContainText(/введите|символ/i);
  assert.equal(requestCount, 0);

  await search(page, 'Солярис');
  await expect(page.locator('#search-message')).toContainText(/ищем|поиск|загруз/i);
  responseGate.resolve();
  const result = page.locator('#results li').filter({ hasText: 'Солярис' });
  await expect(result).toContainText('Станислав Лем');
  await result.getByRole('button').click();
  await expect(result.getByRole('button')).toBeDisabled();
  await search(page, 'Солярис');
  await expect(result).toBeVisible();
  assert.equal(requestCount, 1);
  await page.unroute(catalog);
}

async function checkShelf(page) {
  const shelf = page.locator('#shelf');
  const row = shelf.locator('li').filter({ hasText: 'Солярис' });
  await row.getByRole('combobox').selectOption('read');
  await page.locator('#filter').selectOption('planned');
  await expect(row).toHaveCount(0);
  await page.locator('#filter').selectOption('all');
  await page.reload();
  await expect(row.getByRole('combobox')).toHaveValue('read');
  await row.getByRole('button', { name: /Удалить/ }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(row).toHaveCount(0);
}

async function checkSearchErrors(page) {
  await page.route(catalog, route => route.fulfill({ json: { docs: [] } }));
  await search(page, 'Несуществующая книга');
  await expect(page.locator('#search-message')).toContainText(/не найден|ничего|не нашли/i);
  await page.unroute(catalog);

  await page.route(catalog, route => route.fulfill({ status: 503, body: '' }));
  await search(page, 'Недоступный каталог');
  await expect(page.locator('#search-message')).toContainText(/не удалось|недоступ|ошибк/i);
  await expect(page.locator('#results li')).toHaveCount(0);
}

async function checkManualEntry(page) {
  await openManualForm(page);
  const title = page.locator('#manual-title');
  const submit = page.locator('#manual-form').getByRole('button');
  await title.fill('   ');
  await submit.click();
  await expect(page.locator('#manual-message')).toContainText(/название/i);

  const markedTitle = '<b>Книга</b>';
  await title.fill(markedTitle);
  await page.locator('#manual-author').fill('  Автор  ');
  await submit.click();
  const row = page.locator('#shelf li').filter({ hasText: markedTitle });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Автор');
  await expect(row.locator('b')).toHaveCount(0);
  await page.reload();
  await expect(row).toBeVisible();
}

async function checkNarrowScreen(page) {
  await page.setViewportSize({ width: 375, height: 812 });
  const hasHorizontalScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  assert.equal(hasHorizontalScroll, false, 'Страница шире экрана телефона');
  await page.locator('#query').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#search-form button')).toBeFocused();
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(address);
  await checkCatalog(page);
  await checkShelf(page);
  await checkSearchErrors(page);
  await checkManualEntry(page);
  await checkNarrowScreen(page);
  assert.deepEqual(errors, []);
  process.stdout.write('Браузерные проверки пройдены.\n');
} finally {
  await browser.close();
}
