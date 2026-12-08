const { test, expect } = require('../../fixtureData');

const { dashboards } = require('../../../../src/config.json');


const box = locator => locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, pageTop: rect.top + window.scrollY };
});

async function scrollPage(page, offset) {
    await page.evaluate(y => window.scrollTo(0, y), offset);
}

for (const { key, menuTitle } of dashboards) {
    test(`From 720px wide ${menuTitle}'s title sticks to the top of the window and shrinks, and what follows stays put`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`/dashboard/${key}`);
        const header = page.locator('.dashboard-header');
        const title = page.locator('#dashboard-title');
        const description = page.locator('#dashboard-description');
        await expect(page.locator('#dashboard-sections, .metric-overview-collection').first()).toBeVisible();
        await expect(title).toHaveCSS('font-size', '48px');
        const before = await box(description);

        await scrollPage(page, 1500);
        await expect(header).toHaveClass(/\bstuck\b/);
        await expect(title).toHaveCSS('font-size', '24px');
        expect((await box(header)).top).toBe(0);
        expect((await box(description)).pageTop).toBeCloseTo(before.pageTop, 0);
        expect((await box(description)).bottom, 'The description scrolls away').toBeLessThan(0);

        await scrollPage(page, 0);
        await expect(title).toHaveCSS('font-size', '48px');
        await expect(header).not.toHaveClass(/\bstuck\b/);
        expect((await box(description)).pageTop).toBeCloseTo(before.pageTop, 0);
    });
}

test('The sticky header holds just the title and the region dropdown, on one row', async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 800 });
    await page.goto('/dashboard/usage-behavior');
    const header = page.locator('.dashboard-header');
    await expect(header.locator('#region-selector')).toBeVisible();
    await expect(header.locator('#dashboard-description')).toHaveCount(0);

    for (const offset of [0, 1500]) {
        await scrollPage(page, offset);
        await expect(page.locator('#dashboard-title')).toHaveCSS('font-size', offset ? '24px' : '48px');
        const title = await box(page.locator('#dashboard-title'));
        const region = await box(page.locator('#region'));
        expect((title.top + title.bottom) / 2).toBeCloseTo((region.top + region.bottom) / 2, 0);
    }
});

for (const width of [375, 600]) {
    test(`At ${width}px the header scrolls away, with the region dropdown below the title and the description below that`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/dashboard/usage-behavior');
        const header = page.locator('.dashboard-header');
        await expect(page.locator('#region-selector')).toBeVisible();
        await expect(header).toHaveCSS('position', 'static');

        const title = await box(page.locator('#dashboard-title'));
        const region = await box(page.locator('#region'));
        const description = await box(page.locator('#dashboard-description'));
        expect(region.top).toBeGreaterThan(title.bottom);
        expect(description.top).toBeGreaterThan(region.bottom);

        await scrollPage(page, 1500);
        expect((await box(header)).bottom).toBeLessThan(0);
    });
}

test('The open menu covers the sticky header', async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 700 });
    await page.goto('/dashboard/usage-behavior');
    await expect(page.locator('.dashboard-header')).toHaveCSS('position', 'sticky');
    await page.locator('.menu-button').click();
    await expect(page.locator('#main-navigation')).toBeVisible();

    const covered = await page.locator('.dashboard-header').evaluate(header => {
        const rect = header.getBoundingClientRect();
        return Boolean(document.elementFromPoint(rect.left + 50, rect.top + 30)?.closest('#main-navigation'));
    });
    expect(covered).toBe(true);
});

// Browsers leave a focused control where it is if it's in the window, even
// under the header, unless the page's scroll padding says otherwise.
test('Focus that moves to a control under the sticky header brings it out', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/dashboard/usage-behavior');
    const lastLegendEntry = page.locator('.legend-entry').last();
    await expect(lastLegendEntry).toBeVisible();

    await scrollPage(page, (await box(lastLegendEntry)).pageTop - 20);
    await expect(page.locator('#dashboard-title')).toHaveCSS('font-size', '24px');
    await page.locator('#date-selector').evaluate(select => select.focus({ preventScroll: true }));
    await page.keyboard.press('Shift+Tab');
    await expect(lastLegendEntry).toBeFocused();
    await expect.poll(async () => (await box(lastLegendEntry)).top)
        .toBeGreaterThanOrEqual((await box(page.locator('.dashboard-header'))).bottom);
});
