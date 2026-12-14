const { expect } = require('@playwright/test');

const { dashboards } = require('../../src/config.json');
const { textContrastFailures } = require('./utils');


// The forced-colours tests, shared by forced-colors.spec.js (a light forced
// theme) and forced-colors-dark.spec.js (a dark one). Each file sets its theme
// at its top, because Firefox takes its palette from launch options, which
// Playwright allows only there.
function forcedColorsTests(test) {
    test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active' });
        await page.goto('/');
        expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
    });

    test('Hardware\'s summary segments and their pointer keep their colours', async ({ page }) => {
        await page.goto('/dashboard/hardware');
        const bar = page.locator('#summary-metrics .summary-bar').first();
        await expect(bar.getByRole('tab').first()).toBeVisible();

        const segmentColors = await bar.getByRole('tab').evaluateAll(tabs => tabs.map(tab => getComputedStyle(tab).backgroundColor));
        expect(segmentColors[0]).toBe('rgb(117, 67, 227)');
        expect(new Set(segmentColors).size).toBe(segmentColors.length);
        await expect(bar.locator('.bar-arrow')).toHaveCSS('background-color', segmentColors[0]);
    });

    test('A focused summary segment is outlined in the focus colour', async ({ page }) => {
        await page.goto('/dashboard/hardware');
        const tabs = page.locator('#summary-metrics .summary-metric').first().getByRole('tab');
        await expect(tabs.first()).toBeVisible();
        await page.locator('#summary-metrics #date-selector').focus();

        await page.keyboard.press('Tab');
        await expect(tabs.first()).toBeFocused();
        await expect(tabs.first()).toHaveCSS('outline-style', 'solid');
        await expect(tabs.first()).toHaveCSS('outline-width', '2px');

        await page.keyboard.press('ArrowRight');
        await expect(tabs.nth(1)).toBeFocused();
        await expect(tabs.nth(1)).toHaveCSS('outline-style', 'solid');
        await expect(tabs.first()).toHaveCSS('outline-style', 'none');
    });

    // Below 550px wide the arrows are all the page buttons show.
    test('On a phone, the page buttons\' arrows are the colour of their text, not their background', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });
        await page.goto('/dashboard/usage-behavior');
        const links = page.locator('.previous-button a, .next-button a');
        await expect(links).toHaveCount(2);

        for (const link of await links.all()) {
            const colors = await link.evaluate(element => ({
                arrow: getComputedStyle(element.querySelector('.page-button-icon')).backgroundColor,
                text: getComputedStyle(element).color,
                background: getComputedStyle(element).backgroundColor,
            }));
            expect(colors.arrow).toBe(colors.text);
            expect(colors.arrow).not.toBe(colors.background);
        }
    });

    // The button shows only its icon.
    test('On a phone, the menu button\'s icon is the colour of its text, open or closed', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });
        const button = page.getByRole('button', { name: 'Menu' });
        const icon = () => button.evaluate(element => ({
            background: getComputedStyle(element).backgroundImage,
            text: getComputedStyle(element).color,
            color: getComputedStyle(element, '::before').backgroundColor,
            mask: getComputedStyle(element, '::before').maskImage,
        }));

        const whenClosed = await icon();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        const whenOpen = await icon();

        for (const state of [whenClosed, whenOpen]) {
            expect(state.background).toBe('none');
            expect(state.color).toBe(state.text);
        }
        expect(whenClosed.mask).toContain('url(');
        expect(whenOpen.mask).toContain('url(');
        expect(whenOpen.mask).not.toBe(whenClosed.mask);
    });

    test('The dropdowns show the browser\'s own arrow', async ({ page }) => {
        for (const [path, select] of [['/dashboard/hardware', '#date-selector'], ['/dashboard/usage-behavior', '#region-selector']]) {
            await page.goto(path);
            await expect(page.locator(select)).toBeVisible();
            await expect(page.locator(select)).toHaveCSS('appearance', 'auto');
            await expect(page.locator(select)).toHaveCSS('background-image', 'none');
        }
    });

    // A dark theme, so that Chromium's Canvas isn't the header's own white.
    test('The stuck header hides what scrolls under it, in the theme\'s background colour', async ({ page }) => {
        await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto('/dashboard/usage-behavior');
        await expect(page.locator('.metric-overview').first()).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, 1500));
        const header = page.locator('.dashboard-header');
        await expect(header).toHaveClass(/\bstuck\b/);

        const { canvas, background, image } = await header.evaluate(element => {
            const probe = document.body.appendChild(document.createElement('div'));
            probe.style.backgroundColor = 'Canvas';
            const style = getComputedStyle(element);
            return { canvas: getComputedStyle(probe).backgroundColor, background: style.backgroundColor, image: style.borderImageSource };
        });
        expect(background).toBe(canvas);
        // Firefox drops the image in forced colours.
        if (image !== 'none') {
            expect(image).toMatch(new RegExp(`^linear-gradient\\(${canvas.replace(/[()]/g, '\\$&')} `));
        }
    });

    // A mask that forced colours would otherwise paint in Canvas is painted in a
    // system colour instead.
    async function maskedIcon(locator, pseudo) {
        return locator.evaluate((element, pseudoElement) => {
            const style = getComputedStyle(element, pseudoElement);
            return { paint: style.backgroundColor, image: getComputedStyle(element).backgroundImage, mask: style.maskImage };
        }, pseudo);
    }

    function systemColor(page, keywordName) {
        return page.evaluate(keyword => {
            const probe = document.body.appendChild(document.createElement('div'));
            probe.style.color = keyword;
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        }, keywordName);
    }

    test('Home\'s card icons are in the text and link colours', async ({ page }) => {
        const globe = await maskedIcon(page.locator('.purpose-cards li').first(), '::before');
        expect(globe.mask).toContain('globe-24');
        expect(globe.paint).toBe(await systemColor(page, 'CanvasText'));

        const arrow = await page.locator('.dashboard-cards li').first().evaluate(card => {
            const style = getComputedStyle(card, '::after');
            return { paint: style.backgroundColor, image: style.backgroundImage, mask: style.maskImage };
        });
        expect(arrow.image).toBe('none');
        expect(arrow.mask).toContain('forward-24');
        expect(arrow.paint).toBe(await systemColor(page, 'LinkText'));
    });

    test('On a phone, the open menu\'s icons are in the link colour', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });
        await page.getByRole('button', { name: 'Menu' }).click();
        const links = page.locator('#main-navigation a');
        await expect(links.first()).toBeVisible();
        const linkText = await systemColor(page, 'LinkText');
        for (const link of await links.all()) {
            const icon = await maskedIcon(link, '::before');
            expect(await link.evaluate(element => getComputedStyle(element, '::before').backgroundImage)).toBe('none');
            expect(icon.mask).toContain('url(');
            expect(icon.paint).toBe(linkText);
        }
    });

    test('The footer\'s logo and social icons are in the link colour', async ({ page }) => {
        await expect(page.locator('.c-footer-primary-logo a')).toHaveCount(1);
        const links = page.locator('.c-footer-primary-logo a, .c-footer-links-social a');
        const linkText = await systemColor(page, 'LinkText');
        for (const link of await links.all()) {
            const icon = await maskedIcon(link, '::before');
            expect(icon.image).toBe('none');
            expect(icon.mask).toContain('url(');
            expect(icon.paint).toBe(linkText);
        }
    });

    const pages = ['/', ...dashboards.map(dashboard => `/dashboard/${dashboard.key}`), '/not-a-page'];
    for (const path of pages) {
        test(`Every text on ${path} meets AA contrast in the forced colours`, async ({ page }) => {
            await page.goto(path);
            await expect(page.locator('h1').first()).toBeVisible();
            await page.waitForLoadState('networkidle');
            await expect(page.locator('.spinner')).toHaveCount(0);
            expect(await textContrastFailures(page)).toEqual([]);
        });
    }
}

module.exports = { forcedColorsTests };
