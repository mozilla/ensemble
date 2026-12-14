// Draws the sharing image that index.html's og:image names: the site's title,
// in the same face as the dashboards' titles, over a line graph in the line
// charts' colours. Social sites cache the image by its URL, so if it changes
// after a release, save it under a new name and point og:image at that.
//
//     node scripts/generateOgImage.js [output.png]
//
// It writes public/img/ogimage-v2.png unless given another path.

const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');


// Meta's recommended size for link shares.
const width = 1200;
const height = 630;

// Chart.jsx's colours for a chart with one population.
const lineColor = '#7543e3';
const areaColor = '#f1e7f8';

// The graph in the first sharing image, traced and simplified.
const graph = [
    [0, 68.1], [5.1, 53.3], [7.7, 48.2], [11.6, 43.7], [14.8, 42.7], [18.6, 43.3], [30.8, 47.8],
    [66.8, 47.8], [71.9, 45.6], [82.2, 36], [87.3, 33.1], [90.5, 33.1], [92.5, 34], [107.2, 48.8],
    [114.3, 54.6], [119.4, 58.4], [125.8, 61.3], [130.3, 61], [145.7, 53], [154.7, 51],
    [163.1, 51.7], [165.7, 52.6], [169.5, 56.5], [177.8, 71.3], [183, 77.7], [186.8, 78],
    [188.8, 77], [201, 66.1], [204.8, 65.2], [211.2, 68.1], [221.5, 76.4], [227.9, 79.3],
    [236.3, 81.2], [241.4, 84.1], [244.6, 88.3], [247.2, 94.4], [255.5, 127.4], [258.1, 133.9],
    [261.3, 138], [265.8, 138.4], [267.7, 137.7], [279.3, 130.3], [285.1, 124.9], [293.4, 113.3],
    [297.3, 109.8], [299.8, 108.8], [304.3, 112], [314.6, 130.3], [318.5, 134.2], [319.7, 134.5],
    [322.3, 134.2], [326.2, 132.3], [333.2, 126.5], [339.6, 123], [349.9, 119.7], [357, 120.1],
    [362.8, 124.2], [375.6, 144.1], [384.6, 153.5], [391, 158.6], [396.8, 161.5], [416.1, 160.8],
    [421.8, 163.1], [433.4, 169.8], [437.2, 171.1], [446.9, 171.7], [453.3, 173.4], [456.5, 175.3],
    [469.3, 189.1], [473.8, 191.3], [479, 190.7], [493.7, 183.3], [508.5, 178.8], [517.5, 179.5],
    [528.4, 183.3], [537.4, 185.2], [550.2, 185.9], [568.9, 179.5], [583, 177.5], [595.8, 174.3],
    [606.7, 169.5], [613.2, 162.4], [627.3, 139], [640.1, 126.5], [659.4, 109.8], [665.8, 103],
    [678.7, 80.9], [684.4, 73.8], [690.9, 71.6], [699.2, 71.6], [703.7, 70.6], [708.2, 67.7],
    [717.2, 58.4], [722.3, 55.5], [725.5, 56.8], [728.1, 59.7], [737.7, 80.6], [740.9, 85.1],
    [743.5, 86.4], [746.7, 86.4], [759.6, 80.6], [764.7, 80.6], [772.4, 83.8], [782.7, 89.6],
    [795.5, 97.6], [800.6, 102.1], [805.1, 108.5], [815.4, 127.4], [818.6, 130.3], [819.9, 130.3],
    [821.8, 129.7], [823.8, 127.8], [828.3, 120.4], [842.4, 87.6], [850.7, 63.2], [855.9, 53.6],
    [858.4, 52.3], [860.4, 53.6], [862.3, 56.5], [871.9, 79.9], [873.8, 83.5], [876.4, 86],
    [877.7, 86.7], [880.3, 86], [893.1, 72.6], [897, 70.9], [898.9, 71.6], [904, 76.1],
    [911.1, 85.7], [916.9, 91.8], [933.5, 99.5], [938, 104.3], [944.5, 114.6], [966.3, 157.6],
    [970.8, 165], [981.1, 175.3], [987.5, 179.1], [990.7, 180.1], [993.3, 179.1], [995.2, 176.9],
    [997.8, 169.2], [1000.3, 153.1], [1006.1, 100.8], [1010, 87], [1013.2, 83.8], [1015.7, 83.8],
    [1019.6, 85.7], [1029.9, 92.1], [1034.3, 92.1], [1047.8, 87.6], [1051.7, 87.6], [1058.1, 89.9],
    [1067.1, 95], [1079.9, 100.5], [1088.9, 105.3], [1092.8, 109.5], [1103, 124.6], [1107.5, 128.1],
    [1110.8, 128.1], [1114, 126.5], [1122.3, 118.8], [1128.7, 114.6], [1144.8, 111.4],
    [1156.3, 107.2], [1169.2, 100.8], [1175.6, 95.7], [1183.9, 90.9], [1189.7, 89.6],
    [1195.5, 89.6], [1200, 90.5],
];

// text-title-md(), with capitals 111px tall, at the first image's baselines.
const fontFile = path.join(__dirname, '..', 'src/components/views/fonts/mozilla-headline/MozillaHeadline-Variable.woff2');
const font = "600 161px 'Mozilla Headline VF'";
const lines = [['Firefox Public', 355], ['Data Report', 549]];

const output = path.resolve(process.argv[2] || path.join(__dirname, '..', 'public/img/ogimage-v2.png'));

function html() {
    const fontData = fs.readFileSync(fontFile).toString('base64');
    const line = graph.map(([x, y]) => `${x},${y}`).join(' ');
    return `<!DOCTYPE html>
<style>
    @font-face {
        font-family: 'Mozilla Headline VF';
        src: url(data:font/woff2;base64,${fontData}) format('woff2');
        font-stretch: 75% 125%;
        font-weight: 200 700;
    }
    body { margin: 0; }
    text { font: ${font}; font-stretch: 75%; letter-spacing: -.005em; }
</style>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${width}" height="${height}" fill="#fff"/>
    <polygon points="0,${height} ${line} ${width},${height}" fill="${areaColor}"/>
    <polyline points="${line}" fill="none" stroke="${lineColor}" stroke-width="1.5" stroke-linejoin="round"/>
    ${lines.map(([text, baseline]) => `<text x="${width / 2}" y="${baseline}" text-anchor="middle">${text}</text>`).join('')}
</svg>`;
}

(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width, height } });
        await page.setContent(html());
        // Without the font the title would quietly be drawn in another one.
        if ((await page.evaluate(face => document.fonts.load(face), font)).length === 0) {
            throw new Error(`${fontFile} didn't load`);
        }
        await page.screenshot({ path: output });
        // eslint-disable-next-line no-console
        console.log(`Wrote ${path.relative(process.cwd(), output)}`);
    } finally {
        await browser.close();
    }
})().catch(error => {
    // eslint-disable-next-line no-console
    console.error(error);
    process.exitCode = 1;
});
