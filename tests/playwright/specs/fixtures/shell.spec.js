const { test, expect } = require('../../fixtureData');
const { holdRequests } = require('../../utils');


// The copy of the header that index.html shows until React renders.
async function shellMarkup(request) {
    const html = await (await request.get('/')).text();
    return html.match(/<div class="app-shell">.*?<\/main><\/div>/s)[0];
}

const headerBoxes = page => page.locator('#main-header, #main-header h1, #main-header li').evaluateAll(
    elements => elements.map(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
    })
);

test('The header in index.html has the markup React renders', async ({ page, request }) => {
    const shellHeader = (await shellMarkup(request)).match(/<header.*<\/header>/s)[0];
    await page.goto('/');

    // react-router marks its links with data-discover, which the copy has no use for.
    const renderedHeader = await page.locator('#application #main-header').evaluate(
        header => header.outerHTML.replaceAll(' data-discover="true"', '')
    );
    expect(renderedHeader).toBe(shellHeader);
});

for (const width of [375, 1280]) {
    test(`The header in index.html sits where React's does at ${width}px`, async ({ page, request }) => {
        const shell = await shellMarkup(request);
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await expect(page.locator('#application')).toBeAttached();
        await page.evaluate(() => document.fonts.ready);
        const rendered = await headerBoxes(page);

        // React has already replaced the shell, so swap the copy back in.
        await page.evaluate(markup => {
            document.getElementById('root').innerHTML = markup;
        }, shell);
        const shown = await headerBoxes(page);

        expect(shown).toEqual(rendered);
        const footerTop = page.locator('footer');
        await expect(footerTop).toHaveCount(0);
        expect(await page.locator('.app-shell main').evaluate(main => main.getBoundingClientRect().bottom))
            .toBeGreaterThanOrEqual(900);
    });
}

test('The footer stays below the window while the home page\'s code loads', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const releaseCode = await holdRequests(page, url => url.pathname.endsWith('/views/Home.jsx'));
    await page.goto('/', { waitUntil: 'commit' });

    await expect(page.locator('main > .spinner')).toBeAttached();
    expect(await page.locator('footer').evaluate(footer => footer.getBoundingClientRect().top))
        .toBeGreaterThanOrEqual(800);

    releaseCode();
    await expect(page.locator('#introduction')).toBeVisible();
});

test('The header in index.html is styled before the scripts run', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const releaseScripts = await holdRequests(page, url => url.pathname === '/src/index.jsx');
    // Module scripts run before DOMContentLoaded, so that waits for them too.
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator('.app-shell #main-header')).toHaveCSS('display', 'flex');
    // Not `document.fonts.ready` here: Firefox resolves it only once the
    // document has loaded, which waits for the held script. Load the fonts
    // directly instead.
    await page.evaluate(() => Promise.all([...document.fonts].map(font => font.load())));
    const shown = await headerBoxes(page);

    releaseScripts();
    await expect(page.locator('#application')).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    expect(await headerBoxes(page)).toEqual(shown);
});

test('A header link focused before the scripts run keeps focus when React takes over', async ({ page }) => {
    const releaseScripts = await holdRequests(page, url => url.pathname === '/src/index.jsx');
    await page.goto('/', { waitUntil: 'commit' });
    const shellLink = page.locator('.app-shell #main-navigation a', { hasText: 'Usage Behavior' });
    await shellLink.focus();
    await expect(shellLink).toBeFocused();

    releaseScripts();
    await expect(page.locator('#application')).toBeAttached();

    await expect(page.locator('#application #main-navigation a', { hasText: 'Usage Behavior' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/dashboard/usage-behavior');
});

test('On a phone, a menu button focused before the scripts run keeps focus when React takes over', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const releaseScripts = await holdRequests(page, url => url.pathname === '/src/index.jsx');
    await page.goto('/', { waitUntil: 'commit' });
    const shellButton = page.locator('.app-shell .menu-button');
    await shellButton.focus();
    await expect(shellButton).toBeFocused();

    releaseScripts();
    await expect(page.locator('#application')).toBeAttached();

    const button = page.locator('#application .menu-button');
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
});
