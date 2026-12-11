import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';


const root = join(__dirname, '../../..');
const head = new DOMParser().parseFromString(readFileSync(join(root, 'index.html'), 'utf8'), 'text/html');
const meta = selector => head.querySelector(selector)?.getAttribute('content');

it('The sharing image is a PNG in public/ of the size its tags declare', () => {
    const url = new URL(meta('meta[property="og:image"]'));
    expect(url.origin).toBe('https://data.firefox.com');

    const file = readFileSync(join(root, 'public', url.pathname));
    expect(file.subarray(1, 4).toString()).toBe('PNG');
    expect(meta('meta[property="og:image:type"]')).toBe('image/png');
    // The width and height are the first two fields of a PNG's IHDR chunk.
    expect(String(file.readUInt32BE(16))).toBe(meta('meta[property="og:image:width"]'));
    expect(String(file.readUInt32BE(20))).toBe(meta('meta[property="og:image:height"]'));
});

it('The sharing image has alt text, for X as well', () => {
    expect(meta('meta[property="og:image:alt"]')).toBeTruthy();
    expect(meta('meta[name="twitter:image:alt"]')).toBe(meta('meta[property="og:image:alt"]'));
});

// Links shared before the image changed still point to the old one.
it('The earlier sharing image is still deployed', () => {
    expect(existsSync(join(root, 'public/img/ogimage.png'))).toBe(true);
});
