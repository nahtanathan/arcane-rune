import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../hooks/useAssetStatus', () => ({
  useAssetStatus: () => 'error',
}));

import { ExternalIntegrationExample } from './ExternalIntegrationExample';

describe('ExternalIntegrationExample', () => {
  it('shows a rejected debug state and shell error after injecting an invalid payload', async () => {
    render(<ExternalIntegrationExample />);

    expect(screen.getByLabelText('External runtime debug panel')).toBeTruthy();
    expect(screen.getByText('idle')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Inject Invalid Payload',
      }),
    );

    await waitFor(() => {
      expect(screen.getByText('rejected')).toBeTruthy();
      expect(
        screen.getAllByText('External round payload must contain at least one event.').length,
      ).toBeGreaterThan(0);
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByText('Playback Error')).toBeTruthy();
    });
  });
});
