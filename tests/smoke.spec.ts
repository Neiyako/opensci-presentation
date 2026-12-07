import { expect, test } from '@playwright/test';

type Deck = { id: string; path: string; minSlides: number };

const decks: Deck[] = [
  { id: 'scientific', path: '/examples/scientific/', minSlides: 10 },
  { id: 'robotics', path: '/examples/robotics/', minSlides: 10 },
  { id: 'product', path: '/examples/product/', minSlides: 9 },
];

async function openDeck(page: import('@playwright/test').Page, deck: Deck): Promise<number> {
  await page.goto(deck.path);
  await expect(page.locator('.deck[data-ready="true"]')).toBeVisible();
  const count = await page.evaluate(
    () => window.__OPENSCI_DECK__?.options.slides.length ?? 0,
  );
  expect(count).toBeGreaterThanOrEqual(deck.minSlides);
  return count;
}

for (const deck of decks) {
  test(`${deck.id}: every slide renders on the 1600×900 canvas`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('favicon')) {
        errors.push(message.text());
      }
    });
    page.on('pageerror', (error) => errors.push(error.message));

    const count = await openDeck(page, deck);

    for (let index = 0; index < count; index += 1) {
      const id = await page.evaluate(async (target) => {
        const api = window.__OPENSCI_DECK__;
        const slideId = api?.options.slides[target]?.id ?? '';
        await api?.go(target);
        return slideId;
      }, index);

      await expect(page.locator('.deck-canvas')).toHaveAttribute('data-slide', id);
      const box = await page.locator('.deck-canvas').boundingBox();
      expect(box?.width).toBeGreaterThan(100);
      expect(box?.height).toBeGreaterThan(100);
    }

    expect(errors).toEqual([]);
  });

  test(`${deck.id}: keyboard navigation, overview, notes and hash restore`, async ({ page }) => {
    await openDeck(page, deck);
    const first = await page.evaluate(() => window.__OPENSCI_DECK__?.options.slides[0]?.id);

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.deck-canvas')).not.toHaveAttribute('data-slide', first ?? '');

    await page.keyboard.press('End');
    const lastId = await page.evaluate(() => {
      const api = window.__OPENSCI_DECK__;
      return api?.options.slides[api.options.slides.length - 1]?.id ?? '';
    });
    await expect(page.locator('.deck-canvas')).toHaveAttribute('data-slide', lastId);

    await page.keyboard.press('g');
    await expect(page.locator('.deck-overview')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.deck-overview')).toBeHidden();

    await page.keyboard.press('s');
    await expect(page.locator('.deck-notes')).toBeVisible();
    await page.keyboard.press('Escape');

    const hashBefore = await page.evaluate(() => location.hash);
    await page.reload();
    await expect(page.locator('.deck[data-ready="true"]')).toBeVisible();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(hashBefore);
  });
}

test('landing: index loads and preview tabs switch', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toContainText('演示不是');
  await expect(page.locator('[data-plate="scientific"]')).toBeVisible();

  const tabs = page.locator('[data-plate="scientific"] .plate__tabs button');
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-plate="scientific"] .plate__img[data-view="1"]')).toHaveClass(
    /is-active/,
  );

  await expect(page.locator('.spec__list li')).toHaveCount(9);
  await expect(page.locator('.skills__list .skill')).toHaveCount(22);
});

test('landing: no horizontal overflow at desktop and mobile widths', async ({ page }) => {
  for (const width of [1600, 1280, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(2);
  }
});

test('editorial: responsive report loads, cards render, tabs work', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/examples/editorial/');
  await expect(page.locator('h1')).toContainText('图像的证词');
  await expect(page.locator('[data-card]')).toHaveCount(10);
  await expect(page.locator('[data-bg-system]')).toHaveCount(6);

  await page.locator('#tab-1543').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-1843')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('[data-panel-year]')).toHaveText('1843');

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.reload();
    await expect(page.locator('h1')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `editorial horizontal overflow at ${width}px`).toBeLessThanOrEqual(2);
  }

  expect(errors).toEqual([]);
});
