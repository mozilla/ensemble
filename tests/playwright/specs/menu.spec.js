const { test, expect } = require('../fixtureData');
const { linksWork, flagForUpdate } = require('../utils');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('The correct menu links appear in the correct order', async ({ page }) => {
    await expect(page.locator('#main-navigation li:nth-child(1) a')).toHaveText('User Activity');
    await expect(page.locator('#main-navigation li:nth-child(2) a')).toHaveText('Usage Behavior');
    await expect(page.locator('#main-navigation li:nth-child(3) a')).toHaveText('Hardware');
    await expect(page.locator('#main-navigation li:nth-child(4) a')).toHaveText('Contact');

    await flagForUpdate(page, '#main-navigation li a', 'menu items', 4);
});

test('All menu links work', async ({ page }) => {
    await linksWork(page, '#main-navigation a');
});

test('Only the current page\'s link is marked as the current page', async ({ page }) => {
    const current = page.locator('#main-navigation a[aria-current="page"]');
    await expect(page.locator('#application #main-header')).toBeAttached();
    await expect(page.locator('#main-navigation a[aria-current]')).toHaveCount(0);

    for (const path of ['/dashboard/user-activity', '/dashboard/usage-behavior', '/dashboard/hardware', '/contact']) {
        await page.goto(path);
        await expect(current).toHaveAttribute('href', path);
        await expect(page.locator('#main-navigation a[aria-current]')).toHaveCount(1);
    }

    await page.locator('#main-navigation a', { hasText: 'Hardware' }).click();
    await expect(current).toHaveAttribute('href', '/dashboard/hardware');
});
