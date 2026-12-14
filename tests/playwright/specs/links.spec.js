const { test, expect } = require('../fixtureData');


test.beforeEach(async ({ page }) => {
    await page.goto('/');
});

test('Body links take the colour and weight of their text, and lose their underline on hover', async ({ page }) => {
    const link = page.locator('#methodology a').first();
    const text = await link.evaluate(a => {
        const style = getComputedStyle(a.parentElement);
        return { color: style.color, weight: style.fontWeight };
    });

    await expect(link).toHaveCSS('color', text.color);
    await expect(link).toHaveCSS('font-weight', text.weight);
    expect(text.weight).toBe('400');
    await expect(link).toHaveCSS('text-decoration-line', 'underline');

    await link.hover();
    await expect(link).toHaveCSS('color', text.color);
    await expect(link).toHaveCSS('text-decoration-line', 'none');
});

test('Header navigation links are underlined on hover, as thickly as body links', async ({ page }) => {
    const link = page.locator('#main-navigation a').first();
    const bodyLink = page.locator('#methodology a').first();

    await expect(link).toHaveCSS('text-decoration-line', 'none');
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await expect(link).toHaveCSS('text-decoration-thickness', '1.5px');
    await expect(bodyLink).toHaveCSS('text-decoration-thickness', '1.5px');
});

test('The next button is a grey pill that turns dark, with white text and arrow, on hover', async ({ page }) => {
    const link = page.locator('.next-button a');

    await expect(link).toHaveCSS('background-color', 'rgb(249, 249, 251)');
    await expect(link).toHaveCSS('color', 'rgb(66, 65, 77)');
    await link.hover();
    await expect(link).toHaveCSS('background-color', 'rgb(66, 65, 77)');
    await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(link.locator('.page-button-icon')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});
