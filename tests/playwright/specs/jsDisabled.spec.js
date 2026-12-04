const { test, expect } = require('@playwright/test');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('Page <title> is correct when JavaScript is disabled', async ({ page }) => {
    await expect(page.locator('title')).toBeAttached();

    // Ensure that React does *not* load. We already test that React sets the
    // correct title (see home.spec.js), but here we want to ensure the title
    // is correct in index.html to begin with.
    await expect(page.locator('#application')).toHaveCount(0);

    await expect(page).toHaveTitle('Firefox Public Data Report');
});

test('Correct <noscript> message is displayed when JavaScript is disabled', async ({ page }) => {
    await expect(page.locator('#enable-javascript')).toBeVisible();
    await expect(page.locator('#enable-javascript')).toHaveText('You need to enable JavaScript to run this app.');
});

test('index.html has an og:title for crawlers that do not run JavaScript', async ({ page }) => {
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Firefox Public Data Report');
});

test('The header and its links show when JavaScript is disabled', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Firefox Public Data Report' })).toHaveAttribute('href', '/');
    const links = page.locator('#main-navigation a');
    await expect(links).toHaveText(['User Activity', 'Usage Behavior', 'Hardware', 'Contact']);
    expect(await links.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')))).toEqual([
        '/dashboard/user-activity',
        '/dashboard/usage-behavior',
        '/dashboard/hardware',
        '/contact',
    ]);
});

// Vite rewrites image paths in the stylesheets, but not in the copy of the
// header in index.html, so run this against a production build too.
test('The header\'s logo loads when JavaScript is disabled', async ({ page }) => {
    const brokenImages = [];
    page.on('response', response => {
        if (response.request().resourceType() === 'image' && response.status() >= 400) brokenImages.push(response.url());
    });
    await page.goto('/dashboard/usage-behavior');
    expect(await page.locator('#main-header h1 a').evaluate(link => getComputedStyle(link, '::before').backgroundImage)).toContain('url(');
    expect(brokenImages).toEqual([]);
});

test('On a phone, the header shows its links, not the menu button, when JavaScript is disabled', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await expect(page.locator('#main-header .menu-button')).toBeHidden();
    for (const link of await page.locator('#main-navigation a').all()) await expect(link).toBeVisible();
});
