const { test, expect, readFixture } = require('../../fixtureData');

const { dashboards } = require('../../../../src/config.json');


const box = locator => locator.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, pageTop: rect.top + window.scrollY, pageBottom: rect.bottom + window.scrollY };
});

async function scrollPage(page, offset) {
    await page.evaluate(y => window.scrollTo(0, y), offset);
}

// A window wide enough for one row, and an upright phone, tall enough for
// the stacked header.
for (const { key, menuTitle } of dashboards) {
    for (const [width, height] of [[1280, 800], [393, 852]]) {
        test(`In a ${width}×${height} window ${menuTitle}'s title sticks to the top and shrinks, and what follows stays put`, async ({ page }) => {
            await page.setViewportSize({ width, height });
            await page.goto(`/dashboard/${key}`);
            const header = page.locator('.dashboard-header');
            const title = page.locator('#dashboard-title');
            const description = page.locator('#dashboard-description');
            await expect(page.locator('#dashboard-sections, .metric-overview-collection').first()).toBeVisible();
            const restingSize = width < 550 ? '32px' : '48px';
            await expect(title).toHaveCSS('font-size', restingSize);
            const before = await box(description);

            // The description's padding grows as the header shrinks, so its
            // text, which ends at its bottom, stays put.
            await scrollPage(page, 1500);
            await expect(header).toHaveClass(/\bstuck\b/);
            await expect(title).toHaveCSS('font-size', '24px');
            expect((await box(header)).top).toBe(0);
            expect((await box(description)).pageBottom).toBeCloseTo(before.pageBottom, 0);
            expect((await box(description)).bottom, 'The description scrolls away').toBeLessThan(0);

            await scrollPage(page, 0);
            await expect(title).toHaveCSS('font-size', restingSize);
            await expect(header).not.toHaveClass(/\bstuck\b/);
            expect((await box(description)).pageBottom).toBeCloseTo(before.pageBottom, 0);
        });
    }
}

for (const [width, height] of [[1280, 800], [393, 852]]) {
    test(`In a ${width}×${height} window, a dashboard without a description still stays put when its header sticks`, async ({ page }) => {
        const index = readFixture('usage-behavior/index.json');
        delete index.description;
        await page.route(url => url.pathname.endsWith('/usage-behavior/index.json'), route => route.fulfill({ json: index }));
        await page.setViewportSize({ width, height });
        await page.goto('/dashboard/usage-behavior');
        const metrics = page.locator('#metrics-heading + *');
        await expect(metrics.locator('.metric-overview').first()).toBeVisible();
        await expect(page.locator('#dashboard-description')).toBeEmpty();
        const before = await box(metrics);

        await scrollPage(page, 1500);
        await expect(page.locator('#dashboard-title')).toHaveCSS('font-size', '24px');
        expect((await box(metrics)).pageTop).toBeCloseTo(before.pageTop, 0);
    });
}

test('From 720px wide the sticky header holds just the title and the region dropdown, on one row', async ({ page }) => {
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
    test(`At ${width}px wide the region dropdown is below the title, with the description below that, and stays below the title once stuck`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/dashboard/usage-behavior');
        await expect(page.locator('#region-selector')).toBeVisible();

        const title = await box(page.locator('#dashboard-title'));
        const region = await box(page.locator('#region'));
        const description = await box(page.locator('#dashboard-description'));
        expect(region.top).toBeGreaterThan(title.bottom);
        expect(description.top).toBeGreaterThan(region.bottom);

        await scrollPage(page, 1500);
        await expect(page.locator('#dashboard-title')).toHaveCSS('font-size', '24px');
        expect((await box(page.locator('.dashboard-header'))).top).toBe(0);
        expect((await box(page.locator('#region'))).top).toBeGreaterThan((await box(page.locator('#dashboard-title'))).bottom);
    });
}

// A short phone, and a phone on its side.
for (const [width, height] of [[393, 600], [852, 393]]) {
    test(`In a ${width}×${height} window the header scrolls away with the page`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto('/dashboard/usage-behavior');
        const header = page.locator('.dashboard-header');
        const title = page.locator('#dashboard-title');
        await expect(page.locator('#region-selector')).toBeVisible();
        await expect(header).toHaveCSS('position', 'static');
        const restingSize = await title.evaluate(element => getComputedStyle(element).fontSize);

        await scrollPage(page, 1500);
        await expect(header).toHaveClass(/\bstuck\b/);
        expect((await box(header)).bottom).toBeLessThan(0);
        await expect(title).toHaveCSS('font-size', restingSize);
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
for (const [width, height] of [[1280, 600], [393, 852]]) {
    test(`In a ${width}×${height} window, focus that moves to a control under the sticky header brings it out`, async ({ page }) => {
        await page.setViewportSize({ width, height });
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
}
