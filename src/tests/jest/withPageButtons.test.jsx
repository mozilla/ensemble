import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';

import withPageButtons from '../../components/decorators/withPageButtons';
import { nextButtons, previousButtons } from '../../config.json';


const Page = () => <p>Page content</p>;
const PageWithButtons = withPageButtons(Page);

function renderAt(path) {
    return render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="*" element={<PageWithButtons />} />
            </Routes>
        </MemoryRouter>
    );
}

it.each(nextButtons)('$from shows "$text" linking to $to', ({ from, to, text }) => {
    const { container } = renderAt(from);

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: text })).toHaveAttribute('href', to);
    expect(container.querySelector('.next-button a')).toHaveTextContent(text);
});

it.each(previousButtons)('$from shows "$text" linking back to $to', ({ from, to, text }) => {
    const { container } = renderAt(from);

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: text })).toHaveAttribute('href', to);
    expect(container.querySelector('.previous-button a')).toHaveTextContent(text);
});

it('The first page has a forward link and no back link', () => {
    const { container } = renderAt('/');

    expect(container.querySelector('.next-button')).not.toBeNull();
    expect(container.querySelector('.previous-button')).toBeNull();
});

it('The last dashboard has a back link and no forward link', () => {
    const { container } = renderAt('/dashboard/hardware');

    expect(container.querySelector('.previous-button')).not.toBeNull();
    expect(container.querySelector('.next-button')).toBeNull();
});

it('Pages in neither list get no buttons', () => {
    const { container } = renderAt('/not-a-page');

    expect(screen.getByText('Page content')).toBeInTheDocument();
    expect(container.querySelector('.page-buttons')).toBeNull();
});
