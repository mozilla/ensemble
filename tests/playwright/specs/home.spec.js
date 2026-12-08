const { test, expect } = require('../fixtureData');
const { linkWorks } = require('../utils');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('Page <title> is correct', async ({ page }) => {
    // Wait for the homepage to load before checking the title. This test
    // would technically pass without this line because Home.jsx uses the
    // same <title> as the static index.html, but it wouldn't be a proper
    // test - it would pass even if Home.jsx wrongly changed the <title> to
    // something else.
    await expect(page.locator('#introduction')).toBeVisible();

    await expect(page).toHaveTitle('Firefox Public Data Report');
});

test('The "proceed button" appears', async ({ page }) => {
    await expect(page.locator('.next-button')).toBeVisible();
});

test('The "proceed button" text is correct', async ({ page }) => {
    await expect(page.locator('.next-button')).toHaveText('Proceed to User Activity');
});

test('The "proceed button" works', async ({ page }) => {
    await expect(page.locator('.next-button')).toBeVisible();
    await linkWorks(page, '.next-button a');
});

test('Each section opens with the dashboards\' heading and rule', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const headings = page.locator('#introduction section > h2');
    await expect(headings).toHaveText(['Purpose', 'Content', 'Methodology']);

    for (const heading of await headings.all()) {
        await expect(heading).toHaveCSS('font-size', '32px');
        await expect(heading).toHaveCSS('border-bottom', '2px solid rgb(232, 232, 232)');
        await expect(heading).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
});
