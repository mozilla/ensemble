import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import SummaryMetric from '../../components/views/SummaryMetric';
import SummaryMetricContainer from '../../components/containers/SummaryMetricContainer';


let fetchMock;

const activeDate = '2026-01-04';

// Renders the real summary bar for one population per [name, value] pair, all
// on activeDate.
async function renderSummaryBar(populationValues) {
    const populations = Object.fromEntries(populationValues.map(([populationName, value]) => [populationName, [{ x: activeDate, y: value }]]));
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ title: 'GPU Vendor', data: { populations } }), {
        headers: { 'Content-Type': 'application/json' },
    }));

    const { container } = render(
        <SummaryMetricContainer dashboardSource="https://data.example/hardware" activeRegion="default" slug="gpu-vendor" activeDate={activeDate} />
    );

    await waitFor(() => expect(container.querySelector('.bar')).toBeInTheDocument());

    return {
        container,
        shares: [...container.querySelectorAll('.bar')].map(bar => bar.style.flexGrow),
        labels: [...container.querySelectorAll('.bar-label')].map(label => label.textContent),
        visibleLabels: [...container.querySelectorAll('.bar-label:not([hidden])')].map(label => label.textContent),
    };
}

function renderBar() {
    render(
        <SummaryMetric
            title="GPU Vendor"
            data={[
                { id: 0, name: 'Intel', value: 50 },
                { id: 1, name: 'AMD', value: 30 },
                { id: 2, name: 'NVIDIA', value: 15 },
                { id: 3, name: 'Other', value: 5 },
            ]}
        />
    );
    return screen.getAllByRole('tab');
}

beforeEach(() => {
    fetchMock = vi.spyOn(window, 'fetch');
});

it('Each population gets a segment sized by its share, largest first, with small ones combined into a final "Other"', async () => {
    const bar = await renderSummaryBar([['AMD', 30], ['Intel', 50], ['VIA', 2], ['NVIDIA', 15], ['Matrox', 3]]);

    expect(bar.labels).toEqual(['Intel (50%)', 'AMD (30%)', 'NVIDIA (15%)', 'Other (5%)']);
    expect(bar.shares).toEqual(['50', '30', '15', '5']);
});

it('Only the largest segment\'s label shows until a segment is hovered or clicked', async () => {
    const bar = await renderSummaryBar([['AMD', 30], ['Intel', 70]]);

    expect(bar.visibleLabels).toEqual(['Intel (70%)']);
});

it('A single population is shown as a True/False split', async () => {
    const bar = await renderSummaryBar([['Has Flash', 80]]);

    expect(bar.labels).toEqual(['True (80%)', 'False (20%)']);
    expect(bar.shares).toEqual(['80', '20']);
});

it('A segment under 4% gets no pointer, since the pointer would be wider than the segment', async () => {
    const user = userEvent.setup();
    const bar = await renderSummaryBar([['Intel', 60], ['AMD', 37], ['VIA', 3]]);
    expect(bar.labels).toEqual(['Intel (60%)', 'AMD (37%)', 'Other (3%)']);
    expect(bar.container.querySelectorAll('.bar-arrow')).toHaveLength(1);

    await user.click(screen.getByRole('tab', { name: 'Other (3%)' }));

    expect(screen.getByRole('tabpanel', { name: 'Other (3%)' })).toBeVisible();
    expect(bar.container.querySelector('.bar-arrow')).not.toBeInTheDocument();
});

it('A population at exactly 5% gets its own segment; one just under 5% goes into "Other"', async () => {
    const bar = await renderSummaryBar([['Intel', 60], ['AMD', 30.01], ['VIA', 5], ['Matrox', 4.99]]);

    expect(bar.labels).toEqual(['Intel (60%)', 'AMD (30.010%)', 'VIA (5%)', 'Other (4.990%)']);
});

it('A population at 0% is left out, and no empty "Other" segment is drawn', async () => {
    const bar = await renderSummaryBar([['Intel', 70], ['AMD', 30], ['VIA', 0]]);

    expect(bar.labels).toEqual(['Intel (70%)', 'AMD (30%)']);
    expect(bar.shares).toEqual(['70', '30']);
});

it('The bar is a tab list named by its title, with a tab for each segment named with its value', () => {
    renderBar();

    const tablist = screen.getByRole('tablist', { name: 'GPU Vendor' });
    expect([...tablist.querySelectorAll('[role="tab"]')].map(tab => tab.getAttribute('aria-label')))
        .toEqual(['Intel (50%)', 'AMD (30%)', 'NVIDIA (15%)', 'Other (5%)']);
});

it('Only the selected tab is selected and in the Tab order, and its label is the panel shown', () => {
    const tabs = renderBar();

    expect(tabs.map(tab => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    expect(tabs.map(tab => tab.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(screen.getAllByRole('tabpanel').map(panel => panel.textContent)).toEqual(['Intel (50%)']);
    expect(screen.getByRole('tabpanel', { name: 'Intel (50%)' })).toHaveAttribute('id', tabs[0].getAttribute('aria-controls'));
});

it('The arrow keys move focus and selection along the bar, wrapping at the ends', async () => {
    const user = userEvent.setup();
    const tabs = renderBar();
    await user.tab();
    expect(tabs[0]).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1].tabIndex).toBe(0);
    expect(tabs[0].tabIndex).toBe(-1);
    expect(screen.getByRole('tabpanel', { name: 'AMD (30%)' })).toBeVisible();

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(tabs[3]).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'Other (5%)' })).toBeVisible();

    await user.keyboard('{ArrowRight}');
    expect(tabs[0]).toHaveFocus();
});

it('Home and End go to the first and last segments, and Up and Down are left alone', async () => {
    const user = userEvent.setup();
    const tabs = renderBar();
    await user.tab();

    await user.keyboard('{End}');
    expect(tabs[3]).toHaveFocus();
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowDown}');
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
});

it('Hovering a segment selects it without moving focus, and Tab still leaves the bar', async () => {
    const user = userEvent.setup();
    const tabs = renderBar();
    await user.tab();

    await user.hover(tabs[2]);

    expect(tabs[0]).toHaveFocus();
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'NVIDIA (15%)' })).toBeVisible();

    await user.tab();
    expect(document.body).toHaveFocus();
    expect(tabs.map(tab => tab.tabIndex)).toEqual([-1, -1, 0, -1]);
});

it('The largest segment is selected again when the values change', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SummaryMetric title="Has Flash" data={[{ id: 0, name: 'True', value: 60 }, { id: 1, name: 'False', value: 40 }]} />);
    await user.click(screen.getByRole('tab', { name: 'False (40%)' }));

    rerender(<SummaryMetric title="Has Flash" data={[{ id: 0, name: 'True', value: 60 }, { id: 1, name: 'False', value: 40 }]} />);
    expect(screen.getByRole('tab', { name: 'False (40%)' })).toHaveAttribute('aria-selected', 'true');

    rerender(<SummaryMetric title="Has Flash" data={[{ id: 1, name: 'False', value: 70 }, { id: 0, name: 'True', value: 30 }]} />);
    expect(screen.getByRole('tab', { name: 'False (70%)' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'False (70%)' })).toBeVisible();

    rerender(<SummaryMetric title="Has Flash" data={[{ id: 0, name: 'True', value: 60 }, { id: 1, name: 'False', value: 40 }]} />);
    expect(screen.getByRole('tab', { name: 'True (60%)' })).toHaveAttribute('aria-selected', 'true');
});
