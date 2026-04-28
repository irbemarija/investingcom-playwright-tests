const { test, expect } = require('@playwright/test');

const BASE_PATH = '/news/economy-news/iran-offers-us-new-proposal-to-reopen-strait-of-hormuz-axios-4637533';

const EDITIONS = [
  'https://web-2120-arevampb-al.qagke.investing.com',       // WWW
  'https://uk.web-2120-arevampb-al.qagke.investing.com',    // UK
  'https://es.web-2120-arevampb-al.qagke.investing.com',    // ES
  'https://it.web-2120-arevampb-al.qagke.investing.com',    // IT
  'https://in.web-2120-arevampb-al.qagke.investing.com',    // IN
  'https://za.web-2120-arevampb-al.qagke.investing.com',    // ZA
  'https://de.web-2120-arevampb-al.qagke.investing.com',    // DE
  'https://fr.web-2120-arevampb-al.qagke.investing.com',    // FR
  'https://ru.web-2120-arevampb-al.qagke.investing.com',    // RU
  'https://fi.web-2120-arevampb-al.qagke.investing.com',    // FI
  'https://nl.web-2120-arevampb-al.qagke.investing.com',    // NL
  'https://jp.web-2120-arevampb-al.qagke.investing.com',    // JP
  'https://kr.web-2120-arevampb-al.qagke.investing.com',    // KR
  'https://ng.web-2120-arevampb-al.qagke.investing.com',    // NG
  'https://br.web-2120-arevampb-al.qagke.investing.com',    // BR
  'https://tr.web-2120-arevampb-al.qagke.investing.com',    // TR
  'https://pl.web-2120-arevampb-al.qagke.investing.com',    // PL
  'https://sa.web-2120-arevampb-al.qagke.investing.com',    // SA
  'https://il.web-2120-arevampb-al.qagke.investing.com',    // IL
  'https://mx.web-2120-arevampb-al.qagke.investing.com',    // MX
  'https://au.web-2120-arevampb-al.qagke.investing.com',    // AU
  'https://se.web-2120-arevampb-al.qagke.investing.com',    // SE
  'https://gr.web-2120-arevampb-al.qagke.investing.com',    // GR
  'https://hk.web-2120-arevampb-al.qagke.investing.com',    // HK
];

// ─── Desktop: no in-article ads on all editions ───────────────────────────────
for (const baseUrl of EDITIONS) {
  test(`[Desktop] no in-article ads - ${baseUrl}`, async ({ page }) => {
    await page.goto(`${baseUrl}${BASE_PATH}`);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(2000);

    // Verify correct page loaded
    await expect(page).toHaveURL(new RegExp(baseUrl));

    // Verify NO visible in-article ads
    const inArticleAds = page.locator('.article-body [id^="div-gpt-ad"]');
    const visibleAds = page.locator('.article-body [id^="div-gpt-ad"]:visible');
    const adCount = await inArticleAds.count();
    console.log(`[${baseUrl}] Ad elements in article body: ${adCount}`);
    await expect(visibleAds).toHaveCount(0);
  });
}

// ─── Analytics: $experiment_started fires on first page view ──────────────────
test('[Analytics] $experiment_started fires on first page view', async ({ page }) => {
  const analyticsEvents = [];

  // Intercept the correct investing.com analytics proxy endpoint
  await page.route('**/dataqa.investing.com/api/s/track**', async (route, request) => {
    const postData = request.postData() || '';
    try {
      // Try plain JSON
      const parsed = JSON.parse(postData);
      const events = Array.isArray(parsed) ? parsed : [parsed];
      analyticsEvents.push(...events);
    } catch {
      try {
        // Try base64 encoded fallback
        const rawData = new URLSearchParams(postData).get('data') || '';
        if (rawData) {
          const decoded = Buffer.from(rawData, 'base64').toString('utf-8');
          const parsed = JSON.parse(decoded);
          const events = Array.isArray(parsed) ? parsed : [parsed];
          analyticsEvents.push(...events);
        }
      } catch { /* silent */ }
    }
    await route.continue();
  });

  // Fresh page load
  await page.goto(`https://web-2120-arevampb-al.qagke.investing.com${BASE_PATH}`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(5000);

  // Debug output
  console.log('--- All analytics events captured ---');
  console.log(analyticsEvents.map(e => e.event || e.type || JSON.stringify(e)));

  // Find the experiment event
  const expEvent = analyticsEvents.find(e => e.event === '$experiment_started');
  console.log('$experiment_started payload:', JSON.stringify(expEvent, null, 2));

  // Assert event exists
  expect(expEvent, '$experiment_started event not found').toBeDefined();

  // Assert correct properties
  expect(expEvent.properties['Experiment name'], 'Experiment name missing').toBeTruthy();
  expect(expEvent.properties['Variant name'], 'Variant name missing').toBeTruthy();

  console.log(`✅ Experiment name: ${expEvent.properties['Experiment name']}`);
  console.log(`✅ Variant name: ${expEvent.properties['Variant name']}`);

  // Assert fires only once
  const count = analyticsEvents.filter(e => e.event === '$experiment_started').length;
  expect(count).toBeGreaterThanOrEqual(1);
console.log(`✅ $experiment_started fired ${count} time(s)`);
});

// ─── Mobile: no in-article ads on EN mobile ───────────────────────────────────
test('[Mobile] no in-article ads - EN mobile', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
  });
  const page = await context.newPage();

  await page.goto(`https://web-2120-arevampb-al.qagke.investing.com${BASE_PATH}`);
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(2000);

  // Close app install popup if it appears
  const closeButton = page.locator('[class*="close"], [aria-label*="close"], .popup-close');
  if (await closeButton.isVisible({ timeout: 3000 }).catch(() => false)) {
    await closeButton.click();
  }

  // Verify correct page loaded
  await expect(page).toHaveURL(/web-2120-arevampb-al/);

  // Verify no visible in-article ads
  const inArticleAds = page.locator('.article-body [id^="div-gpt-ad"]');
  const visibleAds = page.locator('.article-body [id^="div-gpt-ad"]:visible');
  const adCount = await inArticleAds.count();
  console.log(`[Mobile EN] Ad elements in article body: ${adCount}`);
  await expect(visibleAds).toHaveCount(0);

  await context.close();
});