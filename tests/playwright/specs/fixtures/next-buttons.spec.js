const { test, expect, readFixture } = require('../../fixtureData');
const { holdRequests } = require('../../utils');
const { nextButtons, previousButtons } = require('../../../../src/config.json');


test('The proceed buttons walk from the home page through every dashboard', async ({ page }) => {
    await page.goto('/');

    for (const { from, to, text } of nextButtons) {
        await expect(page).toHaveURL(from);
        // Wait for this page's button, not the previous page's, before clicking.
        const button = page.locator('.next-button a');
        await expect(button).toHaveText(text);

        await button.click();

        await expect(page).toHaveURL(to);
        await expect(page.locator('#dashboard-title')).toHaveText(readFixture(`${to.replace('/dashboard/', '')}/index.json`).title);
    }

    await expect(page.locator('.next-button')).toHaveCount(0);
});

test('The return buttons walk back from the last dashboard to the home page', async ({ page }) => {
    await page.goto(previousButtons.at(-1).from);

    for (const { from, to, text } of previousButtons.toReversed()) {
        await expect(page).toHaveURL(from);
        const button = page.locator('.previous-button a');
        await expect(button).toHaveText(text);

        await button.click();

        await expect(page).toHaveURL(to);
        await expect(page.locator(to === '/' ? '#introduction' : '#dashboard-title')).toBeVisible();
    }

    await expect(page.locator('.previous-button')).toHaveCount(0);
});

test.describe('On a phone', () => {
    test.use({ viewport: { width: 375, height: 800 } });

    test('The page buttons show only their arrows, and keep their text as their names', async ({ page }) => {
        await page.goto('/dashboard/usage-behavior');
        for (const [selector, { text }] of [
            ['.previous-button a', previousButtons.find(button => button.from === '/dashboard/usage-behavior')],
            ['.next-button a', nextButtons.find(button => button.from === '/dashboard/usage-behavior')],
        ]) {
            const link = page.locator(selector);
            await expect(link).toBeVisible();
            await expect(page.getByRole('link', { name: text })).toHaveCount(1);
            expect((await link.locator('.page-button-text').boundingBox()).width).toBeLessThanOrEqual(1);
        }
    });
});

test('A dashboard\'s proceed button waits for the dashboard, rather than jumping down the page when it arrives', async ({ page }) => {
    const releaseData = await holdRequests(page, url => url.pathname.endsWith('/user-activity/index.json'));
    await page.goto('/dashboard/user-activity');

    // The dashboard's own spinner, which the button follows, not the one
    // shown while the dashboard's code loads.
    const button = page.locator('main > .spinner + .page-buttons');
    await expect(button).toBeAttached();
    await expect(button).toBeHidden();

    releaseData();
    await expect(page.locator('#dashboard-title')).toBeVisible();
    await expect(page.locator('.next-button')).toBeVisible();
});
