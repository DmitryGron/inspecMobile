import { render } from '@testing-library/react-native';
import InspectionCard from '@/components/InspectionCard';

const baseInspection = {
  id: 1, objectId: 1, createdBy: 2,
  scheduledDate: '2026-04-09T00:00:00.000Z',
  status: 'scheduled' as const,
  closedAt: null, penaltyScore: null,
  reopenedBy: null, reopenedAt: null,
  approvedAt: null, approvedBy: null,
  createdAt: '2026-04-09T00:00:00.000Z',
  updatedAt: '2026-04-09T00:00:00.000Z',
};

const noop = () => {};

describe('InspectionCard', () => {
  it('renders "scheduled" badge text for scheduled status', () => {
    const { getByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'scheduled' }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(getByText('scheduled')).toBeTruthy();
  });

  it('renders "in progress" badge text for in_progress status', () => {
    const { getByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'in_progress' }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(getByText('in progress')).toBeTruthy();
  });

  it('renders "paused" badge text for paused status', () => {
    const { getByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'paused' }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(getByText('paused')).toBeTruthy();
  });

  it('renders "closed" badge text for closed status', () => {
    const { getByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'closed' }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(getByText('closed')).toBeTruthy();
  });

  it('renders penalty score when closed with penaltyScore', () => {
    const { getByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'closed', closedAt: '2026-04-09T00:00:00.000Z', penaltyScore: 15 }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(getByText(/Penalty: 15/)).toBeTruthy();
  });

  it('does not render penalty score for non-closed status', () => {
    const { queryByText } = render(
      <InspectionCard
        inspection={{ ...baseInspection, status: 'scheduled' }}
        objectName="Test Object"
        onPress={noop}
      />
    );
    expect(queryByText(/Penalty/)).toBeNull();
  });
});
