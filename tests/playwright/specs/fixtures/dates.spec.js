const { test, expect, readFixture, readDashboardFixture } = require('../../fixtureData');

test('Choosing another summary date redraws the summary bars with that date\'s values', async ({ page }) => {
    const dashboard = readDashboardFixture('hardware');
    const slug = dashboard.summaryMetrics[0];
    const metric = readFixture(`hardware/default/${slug}/index.json`);
    const [newestDate, olderDate] = dashboard.dates;

    await page.route(
        url => decodeURIComponent(url.pathname).endsWith(`/hardware/default/${slug}/index.json`),
        route => route.fulfill({
            json: {
                ...metric,
                title: 'Controlled Vendors',
                data: {
                    populations: {
                        Intel: [{ x: newestDate, y: 60 }, { x: olderDate, y: 30 }],
                        AMD: [{ x: newestDate, y: 40 }, { x: olderDate, y: 70 }],
                    },
                },
            },
        })
    );
    await page.goto('/dashboard/hardware');
    const bar = page.locator('#summary-metrics .summary-metric').filter({ hasText: 'Controlled Vendors' });
    await expect(bar.locator('.bar-label:visible')).toHaveText(['Intel (60%)']);

    await page.locator('#summary-metrics #date-selector').selectOption(olderDate);

    await expect(bar.locator('.bar-label:visible')).toHaveText(['AMD (70%)']);
    await expect(bar.locator('.bar-label')).toHaveText(['AMD (70%)', 'Intel (30%)']);
});
