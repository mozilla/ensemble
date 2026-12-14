const { test, expect } = require('../../fixtureData');


// Its font, size and colour, and how far it sits below the top of main.
const titleStyle = locator => locator.evaluate(title => {
    const style = getComputedStyle(title);
    return {
        top: title.getBoundingClientRect().top - document.querySelector('main').getBoundingClientRect().top,
        ...Object.fromEntries(['font-family', 'font-size', 'font-stretch', 'font-weight', 'line-height', 'letter-spacing', 'color']
            .map(property => [property, style.getPropertyValue(property)])),
    };
});

for (const width of [393, 1280]) {
    test(`At ${width}px the Not Found heading looks like a dashboard's title, and sits where it does`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/dashboard/hardware');
        const dashboardTitle = await titleStyle(page.locator('#dashboard-title'));

        await page.goto('/not-a-page');
        await expect(page.locator('#not-found h2')).toHaveText('Not Found');
        expect(await titleStyle(page.locator('#not-found h2'))).toEqual(dashboardTitle);
    });
}
