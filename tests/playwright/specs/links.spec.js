const { test, expect } = require('../fixtureData');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('Body links use the accessible link colour and change on hover', async ({ page }) => {
    const link = page.locator('#methodology a').first();

    await expect(link).toHaveCSS('color', 'rgb(0, 96, 223)');
    await expect(link).toHaveCSS('text-decoration-line', 'none');

    await link.hover();
    await expect(link).toHaveCSS('color', 'rgb(2, 80, 187)');
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
});

test('Header navigation links are underlined on hover', async ({ page }) => {
    const link = page.locator('#main-navigation a').first();

    await expect(link).toHaveCSS('text-decoration-line', 'none');
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
});

test('The next button is a grey pill that darkens on hover', async ({ page }) => {
    const link = page.locator('.next-button a');

    await expect(link).toHaveCSS('background-color', 'rgb(249, 249, 251)');
    await expect(link).toHaveCSS('color', 'rgb(66, 65, 77)');
    await link.hover();
    await expect(link).toHaveCSS('background-color', 'rgb(239, 239, 241)');
});
