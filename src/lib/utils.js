/**
 * Return a new sorted array, except with one value bumped to the front. This
 * function does not sort an array in place; a new array is returned.
 *
 * For example:
 *
 * > bumpSort(['group B', 'group A', 'group C', 'control'], 'control');
 * ['control', 'group A', 'group B', 'group C']
 */
export function bumpSort(arr, valueToBump) {
  const arrCopy = arr.slice();
  const valueIndex = arrCopy.indexOf(valueToBump);

  if (valueIndex === -1) return arrCopy.sort();

  const arrOfBumped = arrCopy.splice(valueIndex, 1);
  return arrOfBumped.concat(arrCopy.sort());
}

/**
 * Return true if n is a float.
 *
 * For example:
 *
 * isFloat(5) => false
 * isFloat('John') => false
 * isFloat(3.14) => true
 */
export function isFloat(n) {
    return Number(n) === n && n % 1 !== 0;
}

/**
 * Prettify a number for use in this application. Use toLocaleString, but also
 * force a standard number of decimal places if it's a float.
 *
 * For example:
 *
 * prettifyNumber(5) => 5
 * prettifyNumber(5000) => 5,000
 * prettifyNumber(5000000) => 5,000,000
 * prettifyNumber(3.2) => 3.200
 *     - Assuming import.meta.env.VITE_VALUE_DECIMAL_PLACES === 3
 */
export function prettifyNumber(n) {
    if (isFloat(n)) {
        return n.toLocaleString('en-US', {
            minimumFractionDigits: import.meta.env.VITE_VALUE_DECIMAL_PLACES,
            maximumFractionDigits: import.meta.env.VITE_VALUE_DECIMAL_PLACES,
        });
    } else {
        return n.toLocaleString('en-US');
    }
}

/**
 * Return the width of the page's content column: #application > main, less
 * its side padding. Return null if there is no main.
 */
export function mainContentWidth() {
    const main = document.querySelector('#application > main');
    if (!main) return null;

    const style = window.getComputedStyle(main);
    const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    return main.offsetWidth - padding;
}

export function dashboardIndexUrl(source) {
    return `${source}/index.json`;
}

/**
 * Return a title that can be used in a <title> element, incorporating a
 * subtitle if one is provided.
 */
export function getPageTitle(subtitle) {
    let pageTitle;

    if (subtitle) {
        pageTitle = `${subtitle} | ${import.meta.env.VITE_SITE_TITLE}`;
    } else {
        pageTitle = import.meta.env.VITE_SITE_TITLE;
    }

    return pageTitle;
}
