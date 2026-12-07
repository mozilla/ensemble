import './css/SummaryMetric.css';


// Holds a summary metric's place while its data loads, at the size of its
// title, bar and label, so that what follows doesn't move when it arrives.
export default () => (
    <div className="summary-metric" aria-hidden="true">
        <h4>{' '}</h4>
        <div className="summary-bar">
            <div className="bar-segments" />
            <div className="bar-label">{' '}</div>
        </div>
    </div>
);
