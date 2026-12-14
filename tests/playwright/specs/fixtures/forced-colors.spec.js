const { test } = require('../../fixtureData');
const { forcedColorsTests } = require('../../forcedColorsTests');


// Chromium takes forced colours from emulateMedia, which Firefox ignores, and
// Firefox from these settings. These options replace the project's, so its
// executablePath is repeated.
test.use({
    colorScheme: 'light',
    launchOptions: {
        executablePath: process.env.FIREFOX_PATH || undefined,
        firefoxUserPrefs: {
            'browser.display.document_color_use': 2,
            'browser.display.background_color': '#ffffff',
            'browser.display.foreground_color': '#000000',
        },
    },
});

forcedColorsTests(test);
