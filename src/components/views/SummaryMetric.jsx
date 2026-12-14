import { useId, useRef, useState } from 'react';

import { prettifyNumber } from '../../lib/utils';

import './css/SummaryMetric.css';


// The design's light purple, red, orange +1 and yellow -1, then its purple and
// black 1 for bars with more segments than the design draws. Those two would
// vanish on the dark page, so it gets soft purple 4 and a mid grey instead.
const colors = [
    '#7543e3',
    '#ff453f',
    '#ff9456',
    '#ffe500',
    'light-dark(#3a0f6e, #c7a8ff)',
    'light-dark(#42414d, #7b7a82)',
];

// The pointer is wider than a segment under this percentage of the bar.
const arrowIgnoreThreshold = 4;

const keyMoves = {
    ArrowLeft: (index, count) => (index - 1 + count) % count,
    ArrowRight: (index, count) => (index + 1) % count,
    Home: () => 0,
    End: (index, count) => count - 1,
};

const describe = item => `${item.name} (${prettifyNumber(item.value)}%)`;

/**
 * Based on Ali Almosawi's work for the original Firefox Hardware Report:
 * https://github.com/mozilla/firefox-hardware-report/blob/archive/static/js/main.js
 *
 * Each bar is a set of tabs, one per segment, and each segment's label is its
 * tab panel.
 */
export default function SummaryMetric({ title, data }) {
    const id = useId();
    const tablist = useRef(null);

    // The container builds a new array on every render, so compare the values:
    // when they change, as when another date is chosen, the largest segment is
    // selected again, and stays selected if the earlier values come back.
    const dataKey = data.map(item => `${item.name} ${item.value}`).join('\n');
    const [selection, setSelection] = useState({ dataKey, index: 0 });
    if (selection.dataKey !== dataKey) setSelection({ dataKey, index: 0 });
    const selectedIndex = selection.dataKey === dataKey ? selection.index : 0;
    const select = index => setSelection({ dataKey, index });

    // Hovering selects a segment, but the focused one stays the bar's Tab
    // stop, so that Tab still leaves the bar.
    const [focusedIndex, setFocusedIndex] = useState(null);
    const tabStop = focusedIndex ?? selectedIndex;

    const total = data.reduce((sum, item) => sum + item.value, 0);
    let start = 0;
    const segments = data.map((item, index) => {
        const centre = (start + item.value / 2) / total;
        start += item.value;
        return { ...item, centre, color: colors[index % colors.length], label: describe(item) };
    });
    const selected = segments[selectedIndex];

    const handleKeyDown = (keyEvent, index) => {
        const move = keyMoves[keyEvent.key];
        if (!move || keyEvent.altKey || keyEvent.ctrlKey || keyEvent.metaKey) return;

        keyEvent.preventDefault();
        const nextIndex = move(index, segments.length);
        select(nextIndex);
        tablist.current.children[nextIndex].focus();
    };

    return (
        <div className="summary-metric">
            <h4 id={`${id}title`}>{title}</h4>
            <div className="summary-bar">
                <div className="bar-segments" role="tablist" aria-labelledby={`${id}title`} ref={tablist}>
                    {segments.map((segment, index) => (
                        <button
                            key={segment.id}
                            type="button"
                            role="tab"
                            className="bar"
                            id={`${id}tab-${index}`}
                            aria-selected={index === selectedIndex}
                            aria-controls={`${id}panel-${index}`}
                            aria-label={segment.label}
                            tabIndex={index === tabStop ? 0 : -1}
                            style={{ flexGrow: segment.value, backgroundColor: segment.color }}
                            onMouseEnter={() => select(index)}
                            onClick={() => select(index)}
                            onFocus={() => setFocusedIndex(index)}
                            onBlur={() => setFocusedIndex(null)}
                            onKeyDown={keyEvent => handleKeyDown(keyEvent, index)}
                        />
                    ))}
                </div>
                {selected && selected.value >= arrowIgnoreThreshold && (
                    <span className="bar-arrow" aria-hidden="true" style={{ '--centre': selected.centre, backgroundColor: selected.color }} />
                )}
                {segments.map((segment, index) => (
                    <div
                        key={segment.id}
                        className="bar-label"
                        role="tabpanel"
                        id={`${id}panel-${index}`}
                        aria-labelledby={`${id}tab-${index}`}
                        hidden={index !== selectedIndex}
                        style={{ '--centre': segment.centre }}
                    >
                        {segment.label}
                    </div>
                ))}
            </div>
        </div>
    );
}
