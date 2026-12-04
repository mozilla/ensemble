import { Link } from 'react-router';

import './css/PageButtons.css';


export default props => (
    <div className="page-buttons">
        {props.previous ? (
            <div className="previous-button">
                <Link to={props.previous.to}>
                    <span className="page-button-icon" aria-hidden="true" />
                    <span className="page-button-text">{props.previous.text}</span>
                </Link>
            </div>
        ) : null}
        {props.next ? (
            <div className="next-button">
                <Link to={props.next.to}>
                    <span className="page-button-text">{props.next.text}</span>
                    <span className="page-button-icon" aria-hidden="true" />
                </Link>
            </div>
        ) : null}
    </div>
);
