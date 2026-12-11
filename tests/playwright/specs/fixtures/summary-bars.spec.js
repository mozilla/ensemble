const { test, expect, readFixture, readDashboardFixture } = require('../../fixtureData');


const dashboard = readDashboardFixture('hardware');
const slug = dashboard.summaryMetrics[0];

test.beforeEach(async ({ page }) => {
    const metric = readFixture(`hardware/default/${slug}/index.json`);
    const onActiveDate = value => [{ x: dashboard.dates[0], y: value }];

    await page.route(
        url => decodeURIComponent(url.pathname).endsWith(`/hardware/default/${slug}/index.json`),
        route => route.fulfill({
            json: {
                ...metric,
                title: 'Controlled Vendors',
                data: {
                    populations: {
                        Intel: onActiveDate(50),
                        AMD: onActiveDate(30),
                        NVIDIA: onActiveDate(15),
                        VIA: onActiveDate(2),
                        Matrox: onActiveDate(3),
                    },
                },
            },
        })
    );

    await page.goto('/dashboard/hardware');
});

function summaryBar(page) {
    return page.locator('#summary-metrics .summary-metric').filter({ hasText: 'Controlled Vendors' });
}

test('The largest segment\'s label shows first', async ({ page }) => {
    const bar = summaryBar(page);

    await expect(bar.locator('.bar-label', { hasText: 'Intel (50%)' })).toBeVisible();
    await expect(bar.locator('.bar-label:visible')).toHaveCount(1);
});

test('Hovering a segment shows its label and hides the previous one', async ({ page }) => {
    const bar = summaryBar(page);
    await expect(bar.locator('.bar-label', { hasText: 'Intel (50%)' })).toBeVisible();

    await bar.locator('.bar').nth(1).hover();

    await expect(bar.locator('.bar-label', { hasText: 'AMD (30%)' })).toBeVisible();
    await expect(bar.locator('.bar-label', { hasText: 'Intel (50%)' })).toBeHidden();
    await expect(bar.locator('.bar-label:visible')).toHaveCount(1);
});

test('Clicking a segment shows its label and hides the previous one', async ({ page }) => {
    const bar = summaryBar(page);
    await bar.locator('.bar').nth(1).hover();
    await expect(bar.locator('.bar-label', { hasText: 'AMD (30%)' })).toBeVisible();

    await bar.locator('.bar').last().click();

    await expect(bar.locator('.bar-label', { hasText: 'Other (5%)' })).toBeVisible();
    await expect(bar.locator('.bar-label', { hasText: 'AMD (30%)' })).toBeHidden();
    await expect(bar.locator('.bar-label:visible')).toHaveCount(1);
});

test('A bar\'s segments fill it, and follow the window when it is resized', async ({ page }) => {
    const bar = summaryBar(page);
    const ends = async () => ({
        bar: await bar.locator('.bar-segments').evaluate(element => element.getBoundingClientRect().right),
        segments: await bar.locator('.bar').last().evaluate(element => element.getBoundingClientRect().right),
        column: await bar.evaluate(element => element.getBoundingClientRect().right),
    });
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(bar.locator('.bar').first()).toBeVisible();
    const wide = await ends();

    await page.setViewportSize({ width: 375, height: 900 });
    await expect.poll(async () => (await ends()).bar).toBeLessThan(wide.bar);
    for (const sides of [wide, await ends()]) {
        expect(Math.abs(sides.segments - sides.bar)).toBeLessThan(0.5);
        expect(Math.abs(sides.bar - sides.column)).toBeLessThan(0.5);
    }
});

test('At 375px, the label of a segment at the end of the bar stays inside the bar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const bar = summaryBar(page);
    await bar.getByRole('tab', { name: 'Other (5%)' }).click();

    const label = bar.getByRole('tabpanel', { name: 'Other (5%)' });
    await expect(label).toBeVisible();
    const labelBox = await label.boundingBox();
    const barBox = await bar.locator('.bar-segments').boundingBox();
    expect(labelBox.x).toBeGreaterThanOrEqual(barBox.x);
    expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(barBox.x + barBox.width + 0.5);
});

test('Each bar is one Tab stop, and the arrow keys move along its segments', async ({ page }) => {
    const bars = page.locator('#summary-metrics .summary-metric');
    await expect(page.locator('#summary-metrics .summary-metric:not([aria-hidden])')).toHaveCount(dashboard.summaryMetrics.length);
    const tablist = page.getByRole('tablist', { name: 'Controlled Vendors' });
    await page.locator('#summary-metrics #date-selector').focus();

    await page.keyboard.press('Tab');
    const largest = tablist.getByRole('tab', { name: 'Intel (50%)' });
    await expect(largest).toBeFocused();
    await expect(largest).toHaveCSS('box-shadow', /rgb\(2, 80, 187\)/);

    await page.keyboard.press('Tab');
    await expect(bars.nth(1).getByRole('tab', { selected: true })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(largest).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tablist.getByRole('tab', { name: 'AMD (30%)' })).toBeFocused();
    await expect(summaryBar(page).getByRole('tabpanel', { name: 'AMD (30%)' })).toBeVisible();
    await expect(summaryBar(page).locator('.bar-label:visible')).toHaveCount(1);
});

test('In forced colours, which remove the focus ring\'s box shadow, a focused segment is outlined instead', async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Playwright can\'t emulate forced colours in Firefox');
    await page.emulateMedia({ forcedColors: 'active' });
    const tablist = page.getByRole('tablist', { name: 'Controlled Vendors' });
    await page.locator('#summary-metrics #date-selector').focus();

    await page.keyboard.press('Tab');
    const largest = tablist.getByRole('tab', { name: 'Intel (50%)' });
    await expect(largest).toBeFocused();
    await expect(largest).toHaveCSS('outline-style', 'solid');
    await expect(largest).toHaveCSS('outline-width', '2px');

    await page.keyboard.press('ArrowRight');
    await expect(tablist.getByRole('tab', { name: 'AMD (30%)' })).toHaveCSS('outline-style', 'solid');
    await expect(largest).toHaveCSS('outline-style', 'none');
});
