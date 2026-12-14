const { test, expect } = require('../../fixtureData');
const { contrastRatio, iconContrast, paintContrast, routeElevenPopulations, routeSixSegments } = require('../../utils');


// WCAG asks 3:1 of an icon that carries meaning.
const iconRatio = 3;

for (const scheme of ['light', 'dark']) {
    test.describe(`In the ${scheme} scheme`, () => {
        test.use({ colorScheme: scheme });

        test('the menu button\'s icon stands out from the button, open or closed', async ({ page }) => {
            await page.setViewportSize({ width: 393, height: 852 });
            await page.goto('/');
            const button = page.getByRole('button', { name: 'Menu' });
            expect((await iconContrast(button, '::before')).ratio).toBeGreaterThanOrEqual(iconRatio);
            await button.click();
            await expect(button).toHaveAttribute('aria-expanded', 'true');
            expect((await iconContrast(button, '::before')).ratio).toBeGreaterThanOrEqual(iconRatio);
        });

        test('Home\'s card icons stand out from their cards', async ({ page }) => {
            await page.goto('/');
            const purposeCard = page.locator('.purpose-cards li').first();
            await expect(purposeCard).toBeVisible();
            expect((await iconContrast(purposeCard, '::before')).ratio).toBeGreaterThanOrEqual(iconRatio);

            // The arrow is an image, in a white copy for the dark scheme. Vite
            // inlines it, so it's known by the SVG's id, not its file name.
            const arrow = await page.locator('.dashboard-cards li').first()
                .evaluate(card => getComputedStyle(card, '::after').backgroundImage);
            expect(arrow).toContain('forward-24');
            if (scheme === 'dark') {
                expect(arrow).toContain('forward-24-white');
            } else {
                expect(arrow).not.toContain('white');
            }
        });

        test('the dropdowns\' chevrons suit the scheme', async ({ page }) => {
            for (const [path, select] of [['/dashboard/hardware', '#date-selector'], ['/dashboard/usage-behavior', '#region-selector']]) {
                await page.goto(path);
                await expect(page.locator(select)).toBeVisible();
                const chevron = await page.locator(select).evaluate(element => getComputedStyle(element).backgroundImage);
                expect(chevron).toContain('chevron-down-20');
                if (scheme === 'dark') {
                    expect(chevron).toContain('chevron-down-20-white');
                } else {
                    expect(chevron).not.toContain('white');
                }
            }
        });

        test('the page buttons\' arrows stand out from the buttons', async ({ page }) => {
            await page.goto('/dashboard/usage-behavior');
            const icons = page.locator('.page-button-icon');
            await expect(icons.first()).toBeVisible();
            for (const icon of await icons.all()) {
                expect((await iconContrast(icon)).ratio).toBeGreaterThanOrEqual(iconRatio);
            }
        });
    });
}

// The light colours predate dark mode, and some of them fall short of 3:1 on
// white, so only the dark ones are held to it here.
test.describe('In the dark scheme', () => {
    test.use({ colorScheme: 'dark' });

    test('each line of an eleven-population chart stands out from its panel', async ({ page }) => {
        await routeElevenPopulations(page);
        await page.goto('/dashboard/user-activity');
        const lines = page.locator('#metric-overview-1 g.chart-line path');
        await expect(lines).toHaveCount(11);
        for (const line of await lines.all()) {
            expect((await paintContrast(line, 'stroke')).ratio).toBeGreaterThanOrEqual(iconRatio);
        }
    });

    test('a single population\'s line stands out from its panel and from the quieter area below it', async ({ page }) => {
        await page.goto('/dashboard/user-activity');
        const chart = page.locator('.chart-svg').filter({ has: page.locator('g.chart-area') }).first();
        const line = chart.locator('g.chart-line path');
        await expect(line).toHaveCount(1);
        const { paint: stroke, behind: panel, ratio } = await paintContrast(line, 'stroke');
        expect(ratio).toBeGreaterThanOrEqual(iconRatio);
        const area = await chart.locator('g.chart-area path').evaluate(path => getComputedStyle(path).fill);
        expect(contrastRatio(stroke, area)).toBeGreaterThanOrEqual(iconRatio);
        expect(contrastRatio(area, panel)).toBeLessThan(ratio);
    });

    test('each summary segment stands out from the page', async ({ page }) => {
        await routeSixSegments(page);
        await page.goto('/dashboard/hardware');
        const segments = page.locator('#summary-metrics .summary-bar').first().getByRole('tab');
        await expect(segments).toHaveCount(6);
        for (const segment of await segments.all()) {
            expect((await paintContrast(segment, 'backgroundColor')).ratio).toBeGreaterThanOrEqual(iconRatio);
        }
    });
});
