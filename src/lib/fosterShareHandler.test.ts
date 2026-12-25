import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { z } from 'zod';
import { describe, expect, it, vi } from 'vitest';
import { fosterRecipientPlan, shouldRemoveFosterAccount } from '../../supabase/functions/foster-share/recipient';

// Run the deployed entrypoint with fake auth and data services; never touch real accounts or send e-mail.
function handlerFixture({ existing = 'recipient', ownsCat = true, fosterOnly = false, remaining = 0 as number | null } = {}) {
  let handler: (req: Request) => Promise<Response>;
  const writes: { table: string; action: string; values: unknown }[] = [];
  const invite = vi.fn();
  const deleteUser = vi.fn().mockResolvedValue({ error: null });
  const admin = {
    rpc: vi.fn().mockResolvedValue({ data: existing, error: null }),
    auth: { admin: { inviteUserByEmail: invite, deleteUser } },
    from: (table: string) => {
      let action = 'select';
      let values: unknown;
      const query: any = {
        select: () => query, eq: () => query,
        insert: (v: unknown) => { action = 'insert'; values = v; return query; },
        delete: () => { action = 'delete'; return query; },
        maybeSingle: async () => ({ data: table === 'cats' ? (ownsCat ? { id: 'cat', gender: 'female' } : null)
          : table === 'foster_shares' ? { id: 'share', foster_user_id: 'recipient' }
          : table === 'foster_accounts' ? (fosterOnly ? { user_id: 'recipient' } : null) : null, error: null }),
        then: (resolve: (v: unknown) => void) => {
          if (action !== 'select') writes.push({ table, action, values });
          return Promise.resolve({ data: null, error: null, count: remaining }).then(resolve);
        },
      };
      return query;
    },
  };
  const caller = { auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: { sub: 'owner' } }, error: null }) } };
  const createClient = vi.fn().mockReturnValueOnce(caller).mockReturnValue(admin);
  const source = readFileSync('supabase/functions/foster-share/index.ts', 'utf8').replace(/^import .*;\n/gm, '');
  const code = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None });
  new Function('createClient', 'corsHeaders', 'z', 'fosterRecipientPlan', 'shouldRemoveFosterAccount', 'Deno', code)(
    createClient, {}, z, fosterRecipientPlan, shouldRemoveFosterAccount,
    { env: { get: () => '' }, serve: (h: typeof handler) => { handler = h; } },
  );
  const request = (body: unknown, authenticated = true) => handler!(new Request('https://example.test', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(authenticated ? { Authorization: 'Bearer test-only' } : {}) }, body: JSON.stringify(body),
  }));
  return { request, writes, invite, deleteUser };
}
const inviteBody = { action: 'invite', catId: '12345678-1234-1234-1234-123456789abc', name: 'Testperson', email: 'foster@example.test', redirectTo: 'https://example.test/auth' };

describe('foster-share handler', () => {
  it('shares with an existing breeder without inviting or converting the account', async () => {
    const f = handlerFixture();
    const response = await f.request(inviteBody);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, invited: false });
    expect(f.writes).toEqual([{ table: 'foster_shares', action: 'insert', values: {
      owner_id: 'owner', cat_id: 'cat', foster_user_id: 'recipient', foster_name: 'Testperson', foster_email: 'foster@example.test',
    } }]);
    expect(f.invite).not.toHaveBeenCalled();
    expect(f.deleteUser).not.toHaveBeenCalled();
  });
  it('revokes sharing without deleting the existing breeder account', async () => {
    const f = handlerFixture();
    const response = await f.request({ action: 'revoke', shareId: inviteBody.catId });
    expect(await response.json()).toEqual({ success: true, accountRemoved: false });
    expect(f.deleteUser).not.toHaveBeenCalled();
    expect(f.writes.map(w => w.table)).toEqual(['foster_shares']);
  });
  it('refuses a cat not owned by the caller', async () => {
    const f = handlerFixture({ ownsCat: false });
    expect((await f.request(inviteBody)).status).toBe(404);
    expect(f.writes).toHaveLength(0);
  });
  it('refuses sharing with oneself', async () => {
    const f = handlerFixture({ existing: 'owner' });
    expect((await f.request(inviteBody)).status).toBe(400);
    expect(f.writes).toHaveLength(0);
  });
  it('refuses an unsigned caller before touching accounts', async () => {
    const f = handlerFixture();
    expect((await f.request(inviteBody, false)).status).toBe(401);
    expect(f.writes).toHaveLength(0);
  });
});
