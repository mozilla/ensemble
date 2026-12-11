const { test, expect, readFixture } = require('../../fixtureData');
const { holdRequests } = require('../../utils');


// Hardware is here for its summary's titles and labels, so it gets a one-line
// description. How a long paragraph wraps in the fallback font differs from
// one platform to another: on Linux, Hardware's own description takes a line
// more at 375px. User Activity's description is the check on paragraphs.
const pages = [
    { path: '/', ready: '#introduction' },
    { path: '/dashboard/user-activity', ready: '#dashboard-title' },
    { path: '/dashboard/hardware', ready: '#summary-metrics', description: 'A weekly report on hardware.' },
];

for (const { path, ready, description } of pages) {
    // At 412px the navigation wraps differently in other fonts, so a fallback
    // the wrong width moves most of the page.
    for (const width of [375, 412, 1280]) {
        test(`${path} barely moves when the webfonts arrive, at ${width}px`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            // Each shift's sources, and the innermost elements whose size the
            // fonts changed, so that a failure says what moved and why.
            await page.addInitScript(() => {
                window.layoutShifts = [];
                const describeNode = node => {
                    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
                    const classes = element.classList.length ? `.${[...element.classList].join('.')}` : '';
                    return `${element.localName}${element.id ? `#${element.id}` : ''}${classes} "${node.textContent.trim().slice(0, 30)}"`;
                };
                const describeRect = box => `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}×${Math.round(box.height)}`;
                window.recordSizes = () => {
                    window.sizesBefore = new Map([...document.body.querySelectorAll('*')].map(element => [element, element.getBoundingClientRect()]));
                };
                window.resizedElements = () => {
                    const resized = [...window.sizesBefore].filter(([element, box]) => {
                        const now = element.getBoundingClientRect();
                        return Math.abs(now.width - box.width) >= 1 || Math.abs(now.height - box.height) >= 1;
                    });
                    return resized
                        .filter(([element]) => !resized.some(([other]) => other !== element && element.contains(other)))
                        .map(([element, box]) => `${describeNode(element)}: ${describeRect(box)} → ${describeRect(element.getBoundingClientRect())}`);
                };
                new PerformanceObserver(list => {
                    for (const entry of list.getEntries()) {
                        window.layoutShifts.push({
                            value: entry.value,
                            sources: entry.sources.filter(source => source.node).map(source => `${describeNode(source.node)}: ${describeRect(source.previousRect)} → ${describeRect(source.currentRect)}`),
                        });
                    }
                }).observe({ type: 'layout-shift', buffered: true });
            });
            if (description) {
                const indexPath = `${path.replace('/dashboard', '')}/index.json`;
                const index = readFixture(indexPath.slice(1));
                await page.route(url => url.pathname.endsWith(indexPath), route => route.fulfill({ json: { ...index, description } }));
            }
            const releaseFonts = await holdRequests(page, url => url.pathname.endsWith('.woff2'));
            // Fonts in use hold up the load event.
            await page.goto(path, { waitUntil: 'domcontentloaded' });
            await expect(page.locator(ready)).toBeVisible();
            if (description) await expect(page.locator('#dashboard-description')).toHaveText(description);
            await expect(page.locator('.spinner, .metric-overview-placeholder, .summary-metric[aria-hidden]')).toHaveCount(0);
            const before = await page.evaluate(() => window.layoutShifts.length);
            await page.evaluate(() => window.recordSizes());

            releaseFonts();
            await page.waitForLoadState('load');
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

            const shifts = (await page.evaluate(() => window.layoutShifts)).slice(before);
            const shift = shifts.reduce((total, entry) => total + entry.value, 0);
            const moved = shifts.flatMap(entry => [`${entry.value.toFixed(4)}:`, ...entry.sources.map(source => `  ${source}`)]);
            const resized = shift < 0.01 ? [] : await page.evaluate(() => window.resizedElements());
            expect(shift, ['What moved:', ...moved, 'What changed size:', ...resized.map(element => `  ${element}`)].join('\n')).toBeLessThan(0.01);
        });
    }
}
