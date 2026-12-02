import { afterEach, describe, expect, it, vi } from 'vitest';

// Load the edge handler at runtime so the frontend typecheck does not include Deno-only imports.
const handlerPath = '../../supabase/functions/_shared/creditGuardianApi';

const { from } = vi.hoisted(() => ({ from: vi.fn() }));
vi.mock('https://esm.sh/@supabase/supabase-js@2.91.1', () => ({ createClient: () => ({ from }) }));

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('client API identity exclusion', () => {
  for (const action of ['get_client_detail', 'update_client_record']) {
    it(`${action} never returns identity fields or ssn_last4`, async () => {
      const { handleCreditGuardianRequest } = await import(handlerPath);
      vi.stubGlobal('Deno', { env: { get: (name: string) => name === 'CREDIT_GUARDIAN_KEY' ? 'unit-test-only' : '' } });
      const stored = {
        id: 'test-client', legal_name: 'Test Client', notes: 'Preserved',
        ssn_full: '123-45-1234', dl_number: 'TEST98761234', dl_state: 'IL',
        dl_expiration: '2030-12-01', ssn_last4: '1234',
      };
      from.mockImplementation((table: string) => {
        let fields = '*';
        const result = () => ({
          data: table === 'clients'
            ? Object.fromEntries(Object.entries(stored).filter(([key]) => fields === '*' || fields.split(',').map((field) => field.trim()).includes(key)))
            : [],
          error: null,
        });
        const query = {
          select: (value = '*') => { fields = value; return query; },
          update: () => query, eq: () => query, order: () => query, limit: () => query,
          single: async () => result(),
          then: (resolve: (value: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
        };
        return query;
      });
      const response = await handleCreditGuardianRequest(new Request('https://example.test', {
        method: 'POST', headers: { 'x-api-key': 'unit-test-only', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, params: { client_id: 'test-client', fields: { notes: 'Preserved' } } }),
      }));
      expect(response.status).toBe(200);
      const body = await response.json();
      const returned = action === 'get_client_detail' ? body.client : body.data;
      expect(returned).toMatchObject({ id: 'test-client', legal_name: 'Test Client', notes: 'Preserved' });
      for (const field of ['ssn_full', 'dl_number', 'dl_state', 'dl_expiration', 'ssn_last4']) {
        expect(returned).not.toHaveProperty(field);
      }
    });
  }
});