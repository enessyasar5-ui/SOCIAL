import { expect, test } from '@playwright/test';
import { login, USERS } from './helpers';

/**
 * Demo verisinde yolcu.bayrakli'nin driver800 rotasında onaylı, aktif bir yolculuğu var.
 * Paylaşım linki, girişsiz izleme sayfası ve sürücünün PIN girişi gerçek tarayıcıda sınanır.
 */
test.describe('Yolculuk güvenliği', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('yolcu yolculuğunu paylaşır; link girişsiz açılır ve kişisel bilgi göstermez', async ({ page, browser }) => {
    // Paylaşım menüsü yerine panoya kopyalama yolunu kullan (her ortamda aynı davranış)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await login(page, USERS.passengerBayrakli);
    await page.goto('/transport');

    await page.getByRole('button', { name: 'Yolculuğu paylaş' }).click();
    await expect(page.getByText('İzleme linki kopyalandı. Yakınına gönder.')).toBeVisible();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toMatch(/\/izle\/[A-Za-z0-9_-]{30,}$/);

    // Yakını: hiç giriş yapmamış, ayrı bir tarayıcı
    const stranger = await browser.newContext();
    const watch = await stranger.newPage();
    await watch.goto(new URL(link).pathname);
    await expect(watch.getByText(/geçerli\. Sayfa kendini yeniler/)).toBeVisible();
    const text = await watch.locator('main').innerText();
    expect(text).not.toMatch(/@|05\d{9}/); // e-posta ya da telefon yok
    await stranger.close();
  });

  test('geçersiz izleme linki bilgi sızdırmadan reddedilir', async ({ page }) => {
    await page.goto('/izle/bu-link-yok-' + 'x'.repeat(24));
    await expect(page.getByText('Bu izleme linki süresi dolmuş ya da yolculuk tamamlanmış.')).toBeVisible();
  });

  test('acil durum butonu kısa dokunuşta tetiklenmez (yalnızca 3 sn basılı tutunca)', async ({ page }) => {
    await login(page, USERS.passengerBayrakli);
    await page.goto('/transport');
    const sos = page.getByRole('button', { name: 'Acil durum: 3 saniye basılı tut, 112 aranır' });
    await sos.click(); // kısa dokunuş
    await expect(page).toHaveURL(/\/transport$/); // tel:112'ye gidilmedi
  });

  test('sürücü yanlış PIN girince binişi onaylayamaz', async ({ page }) => {
    await login(page, USERS.driver800);
    await page.goto('/transport');
    const pin = page.getByLabel('Yolcunun biniş PIN kodu').first();
    await pin.fill('0000');
    await page.getByRole('button', { name: 'Bindi' }).first().click();
    await expect(page.getByText(/PIN yanlış|PIN doğrulanamadı/)).toBeVisible();
  });
});
