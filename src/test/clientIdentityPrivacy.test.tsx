import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ClientIdentityCard } from '@/components/operator/ClientIdentityCard';
import { exportClientSnapshot } from '@/hooks/useClientExport';
import { generateClientStatusReportHTML } from '@/lib/pdfExport';
import type { DbClient } from '@/types/database';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from } }));

const client: DbClient = {
  id: 'identity-test', legal_name: 'Test Client', preferred_name: null,
  email: null, phone: null, status: 'Active', owner_id: null, notes: null,
  created_at: '2026-12-01T00:00:00Z', updated_at: '2026-12-01T00:00:00Z',
  ssn_full: '123-45-1234', dl_number: 'TEST98761234', dl_state: 'IL', dl_expiration: '2030-12-01',
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('staff identity privacy', () => {
  it('shows only the last four digits until each value is explicitly revealed and remasked', () => {
    const { container } = render(<ClientIdentityCard client={client} />);
    expect(container.textContent).toContain('***-**-1234');
    expect(container.textContent).toContain('********1234');
    expect(container.textContent).not.toContain(client.ssn_full);
    expect(container.textContent).not.toContain(client.dl_number);
    fireEvent.click(screen.getByRole('button', { name: 'Reveal SSN' }));
    expect(container.textContent).toContain(client.ssn_full);
    expect(container.textContent).not.toContain(client.dl_number);
    fireEvent.click(screen.getByRole('button', { name: 'Mask SSN' }));
    expect(container.textContent).not.toContain(client.ssn_full);
    fireEvent.click(screen.getByRole('button', { name: "Reveal driver's license number" }));
    expect(container.textContent).toContain(client.dl_number);
    fireEvent.click(screen.getByRole('button', { name: "Mask driver's license number" }));
    expect(container.textContent).not.toContain(client.dl_number);
  });

  it('discards reveals when changing clients or leaving and returning to the profile', () => {
    const view = render(<ClientIdentityCard client={client} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reveal SSN' }));
    fireEvent.click(screen.getByRole('button', { name: "Reveal driver's license number" }));
    view.rerender(<ClientIdentityCard client={{ ...client, id: 'another-client' }} />);
    expect(view.container.textContent).not.toContain(client.ssn_full);
    expect(view.container.textContent).not.toContain(client.dl_number);
    fireEvent.click(screen.getByRole('button', { name: 'Reveal SSN' }));
    view.unmount();
    const returned = render(<ClientIdentityCard client={client} />);
    expect(returned.container.textContent).not.toContain(client.ssn_full);
  });

  it('displays empty identity values without reveal controls', () => {
    const { container } = render(<ClientIdentityCard client={{ ...client, ssn_full: null, dl_number: null, dl_state: null, dl_expiration: null }} />);
    expect(container.textContent?.match(/—/g)).toHaveLength(4);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('omits all four fields from downloaded client snapshots while preserving other fields', async () => {
    let snapshot: { client: Record<string, unknown> } | undefined;
    vi.stubGlobal('Blob', class {
      constructor(parts: string[]) { snapshot = JSON.parse(parts[0]); }
    });
    const OriginalURL = URL;
    vi.stubGlobal('URL', class extends OriginalURL {
      static createObjectURL() { return 'blob:test'; }
      static revokeObjectURL() {}
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    from.mockImplementation((table: string) => {
      const result = { data: table === 'clients' ? client : [], error: null };
      return { select: () => ({ eq: () => ({ ...result, single: async () => result }) }) };
    });
    await exportClientSnapshot(client.id);
    expect(snapshot?.client.legal_name).toBe('Test Client');
    for (const field of ['ssn_full', 'dl_number', 'dl_state', 'dl_expiration']) {
      expect(snapshot?.client).not.toHaveProperty(field);
    }
  });

  it('does not include identity fields in PDF output even when passed the full client row', () => {
    const html = generateClientStatusReportHTML(client, [], []);
    for (const value of [client.ssn_full, client.dl_number, client.dl_state, client.dl_expiration]) {
      expect(html).not.toContain(value);
    }
  });
});