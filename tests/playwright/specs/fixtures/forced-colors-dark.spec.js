const { test, expect } = require('../../fixtureData');
const { paintContrast, routeElevenPopulations, routeSixSegments } = require('../../utils');


// Chromium takes a dark forced palette from the dark scheme, and Firefox from
// these colours. Playwright allows launchOptions only at the top of a file, so
// the dark forced theme has a file of its own. These options replace the
// project's, so its executablePath is repeated.
test.use({
    colorScheme: 'dark',
    launchOptions: {
        executablePath: process.env.FIREFOX_PATH || undefined,
        firefoxUserPrefs: {
            'browser.display.document_color_use': 2,
            'browser.display.background_color': '#000000',
            'browser.display.foreground_color': '#ffffff',
        },
    },
});

test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
});

// Chromium leaves SVG marks to follow the scheme (forced-color-adjust:
// preserve-parent-color), and the summary segments opt out of forced colours,
// so both get the dark half of their colours, which must stand out from Canvas.
test('each chart line stands out from the Canvas', async ({ page }) => {
    await routeElevenPopulations(page);
    await page.goto('/dashboard/user-activity');
    const lines = page.locator('#metric-overview-1 g.chart-line path');
    await expect(lines).toHaveCount(11);
    for (const line of await lines.all()) {
        const { behind, ratio } = await paintContrast(line, 'stroke');
        expect(behind).toBe('rgb(0, 0, 0)');
        expect(ratio).toBeGreaterThanOrEqual(3);
    }
});

test('each summary segment stands out from the Canvas', async ({ page }) => {
    await routeSixSegments(page);
    await page.goto('/dashboard/hardware');
    const segments = page.locator('#summary-metrics .summary-bar').first().getByRole('tab');
    await expect(segments).toHaveCount(6);
    for (const segment of await segments.all()) {
        const { behind, ratio } = await paintContrast(segment, 'backgroundColor');
        expect(behind).toBe('rgb(0, 0, 0)');
        expect(ratio).toBeGreaterThanOrEqual(3);
    }
});
