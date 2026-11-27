import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __openedWhatsAppUrls?: string[];
  }
}

test('adds 2 bars + 1 bundle, persists across reload, and builds valid WhatsApp order URL', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto('/');

  // Wait for preloader to finish
  await expect(page.getByText(/LOADING PACKS/i)).toBeHidden({ timeout: 15_000 });

  // Navigate to Shop and add 2 different single bars (₹120 each)
  await page.getByRole('button', { name: 'Shop' }).click();
  await expect(page.getByRole('heading', { name: /GRAB\s+A BAG/i })).toBeVisible();

  await page.getByRole('button', { name: 'Add PEANUT COCOA bar to basket' }).click();
  await page.getByRole('button', { name: 'Add SALTED CARAMEL bar to basket' }).click();

  // Drawer opens automatically after adding
  const drawer = page.getByRole('dialog', { name: 'Shopping cart' });
  await expect(drawer).toBeVisible({ timeout: 5_000 });
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();

  // Navigate to Range and build a 3-pack bundle (₹300)
  await page.getByRole('button', { name: 'Range' }).click();
  await expect(page.getByRole('heading', { name: /BUILD YOUR/i })).toBeVisible();

  await page.getByRole('button', { name: /Add BERRY OAT to 3-pack/i }).click();
  await page.getByRole('button', { name: /Add MINT CHIP to 3-pack/i }).click();
  await page.getByRole('button', { name: /Add STRAWBERRY to 3-pack/i }).click();
  await page.getByRole('button', { name: /Add to cart/i }).click();

  // Badge must show 5 (2 single bars + 1 bundle of 3 bars)
  const basketBtn = page.locator('#nav-basket-btn');
  await expect(basketBtn).toContainText('5');

  // Drawer opens after adding the bundle; verify totals
  await expect(drawer).toBeVisible({ timeout: 5_000 });
  await expect(drawer).toContainText('Peanut Cocoa');
  await expect(drawer).toContainText('Salted Caramel');
  await expect(drawer).toContainText('3-Pack: Berry Oat, Mint Chip, Strawberry');
  await expect(drawer).toContainText('Saved ₹60');
  await expect(drawer).toContainText('₹540');

  // Reload page and confirm cart persists in localStorage
  await page.reload();
  await expect(page.getByText(/LOADING PACKS/i)).toBeHidden({ timeout: 15_000 });
  await expect(page.locator('#nav-basket-btn')).toContainText('5');

  await page.locator('#nav-basket-btn').click();
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText('₹540');

  // Fill delivery details (no phone field asked)
  await expect(drawer.getByLabel(/Phone/i)).toHaveCount(0);
  await drawer.getByLabel(/Full name/i).fill('Aarav Mehta');
  await drawer.getByLabel(/Delivery address/i).fill('42 Indiranagar, 100 Feet Road, Bengaluru');
  await drawer.getByLabel(/Pincode/i).fill('560038');
  await drawer.getByLabel(/Notes/i).fill('Ring bell twice');

  // Intercept window.open cleanly
  await page.evaluate(() => {
    window.__openedWhatsAppUrls = [];
    window.open = (url?: string | URL) => {
      if (url) window.__openedWhatsAppUrls?.push(String(url));
      return {} as Window;
    };
  });

  await drawer.getByRole('button', { name: /Order on WhatsApp/i }).click();

  const openedUrls = await page.evaluate(() => window.__openedWhatsAppUrls ?? []);
  expect(openedUrls).toHaveLength(1);
  const waUrl = openedUrls[0];
  expect(waUrl.startsWith('https://wa.me/919876543210?text=')).toBe(true);

  const decoded = decodeURIComponent(waUrl.split('?text=')[1]);
  expect(decoded).toContain('Peanut Cocoa x1 = ₹120');
  expect(decoded).toContain('Salted Caramel x1 = ₹120');
  expect(decoded).toContain('3-Pack (Berry Oat, Mint Chip, Strawberry) x1 = ₹300');
  expect(decoded).toContain('Total: ₹540');
  expect(decoded).toContain('Name: Aarav Mehta');
  expect(decoded).toContain('Address: 42 Indiranagar, 100 Feet Road, Bengaluru, Pincode: 560038');
  expect(decoded).toContain('Notes: Ring bell twice');

  await expect(drawer.getByText(/PRESS SEND IN WHATSAPP TO PLACE YOUR ORDER/i)).toBeVisible();
  expect(pageErrors).toEqual([]);
});
