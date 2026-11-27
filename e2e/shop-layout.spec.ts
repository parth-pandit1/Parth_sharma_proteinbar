import { expect, test } from '@playwright/test';
import path from 'node:path';

async function inspectShopAtViewport(
  page: import('@playwright/test').Page,
  width: number,
  height: number,
  shotName?: string
) {
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await expect(page.getByText(/LOADING PACKS/i)).toBeHidden({ timeout: 15_000 });

  // Scroll Shop section directly to top of viewport (simulating Nav click / scroll stop)
  await page.getByRole('button', { name: 'Shop' }).click();
  await page.waitForTimeout(1400);

  const section = page.locator('#shop-section');
  const heading = section.locator('h2');
  const cards = section.locator('article');
  const count = await cards.count();
  expect(count).toBe(5);

  const sectionBox = await section.boundingBox();
  const headingBox = await heading.boundingBox();
  expect(sectionBox).not.toBeNull();
  expect(headingBox).not.toBeNull();

  if (width >= 900 && sectionBox) {
    // Heading + card row together must fit within one viewport height
    expect(sectionBox.height).toBeLessThanOrEqual(height);
  }

  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const img = card.locator('img');
    const cardBox = await card.boundingBox();
    const imgBox = await img.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(imgBox).not.toBeNull();
    if (cardBox && imgBox) {
      // Aspect ratio ~0.68
      const ratio = cardBox.width / cardBox.height;
      expect(ratio).toBeGreaterThan(0.66);
      expect(ratio).toBeLessThan(0.70);

      // Whole pack fully visible inside each card (no cropping)
      expect(imgBox.y).toBeGreaterThanOrEqual(cardBox.y - 1);
      expect(imgBox.y + imgBox.height).toBeLessThanOrEqual(cardBox.y + cardBox.height + 1);
      expect(imgBox.x).toBeGreaterThanOrEqual(cardBox.x - 1);
      expect(imgBox.x + imgBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 1);

      // Desktop: first card fits left, 5th card partly cut off at right edge
      if (width >= 900 && i === 4) {
        expect(cardBox.x).toBeLessThan(width);
        expect(cardBox.x + cardBox.width).toBeGreaterThan(width - 20);
      }
      // Mobile: 62vw card width
      if (width < 900 && i === 0) {
        expect(cardBox.width).toBeCloseTo(width * 0.62, 0);
      }
    }
  }

  if (shotName && process.env.SHOP_SHOT_DIR) {
    await page.screenshot({
      path: path.join(process.env.SHOP_SHOT_DIR, shotName),
      fullPage: false,
    });
  }
}

test('Shop section fits one viewport at 1440x800, 1920x1080, and mobile <900px without cropping packs', async ({
  page,
}) => {
  await inspectShopAtViewport(page, 1440, 800, 'shop-1440x800.png');
  await inspectShopAtViewport(page, 1920, 1080, 'shop-1920x1080.png');
  await inspectShopAtViewport(page, 390, 844, 'shop-390x844.png');
});
