import React from 'react';
import { useLocation } from 'react-router';

import PageButtons from '../views/PageButtons';
import { nextButtons, previousButtons } from '../../config.json';


export default WrappedComponent => props => {
    const { pathname } = useLocation();
    const previous = previousButtons.find(button => button.from === pathname);
    const next = nextButtons.find(button => button.from === pathname);

    if (previous || next) {
        return (
            <React.Fragment>
                <WrappedComponent {...props} />
                <PageButtons previous={previous} next={next} />
            </React.Fragment>
        );
    }

    return <WrappedComponent {...props} />;
};
