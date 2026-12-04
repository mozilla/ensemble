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

test.describe('On a phone', () => {
    test.use({ viewport: { width: 375, height: 800 } });

    test('The menu button shows the links, and following one closes the menu', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Menu' });
        const links = page.locator('#main-navigation a');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(links.first()).toBeHidden();

        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(links).toHaveCount(4);
        for (const link of await links.all()) await expect(link).toBeVisible();

        await links.filter({ hasText: 'Hardware' }).click();
        await expect(page).toHaveURL('/dashboard/hardware');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(links.first()).toBeHidden();
    });

    test('Following the current page\'s link closes the menu too', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Menu' });
        await page.goto('/contact');
        await button.click();
        await page.locator('#main-navigation a', { hasText: 'Contact' }).click();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    test('Escape closes the menu and returns focus to its button', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Menu' });
        await button.click();
        await page.locator('#main-navigation a').first().focus();
        await page.keyboard.press('Escape');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
    });

    // Vite rewrites image paths in the stylesheets, which is where the menu's
    // icons are, so run this against a production build too.
    test('The open menu\'s icons all load', async ({ page }) => {
        const brokenImages = [];
        page.on('response', response => {
            if (response.request().resourceType() === 'image' && response.status() >= 400) brokenImages.push(response.url());
        });
        await page.getByRole('button', { name: 'Menu' }).click();
        const icons = await page.locator('#main-navigation a').evaluateAll(links => links.map(link => getComputedStyle(link, '::before').backgroundImage));
        expect(icons.every(icon => icon.startsWith('url('))).toBe(true);
        await page.waitForLoadState('networkidle');
        expect(brokenImages).toEqual([]);
    });
});

test('On a wide screen, the links show and the menu button doesn\'t', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('#main-navigation a').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
});
