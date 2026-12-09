import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Security test (OQ-033, rule 5): the CAPS Canon status list is read as the school's own
// account id, only by an admin, and only through withTenant. A database failure is an error,
// never stand-in data that looks like live ratification status.
const { getToken, withTenant, listOpenBrainWrites, listEffectiveConstitution } =
  vi.hoisted(() => ({
    getToken: vi.fn(),
    withTenant: vi.fn(),
    listOpenBrainWrites: vi.fn(),
    listEffectiveConstitution: vi.fn(),
  }));

vi.mock('next-auth/jwt', () => ({ getToken }));
vi.mock('@infinite-ai/db', () => ({
  withTenant,
  listOpenBrainWrites,
  listEffectiveConstitution,
}));
vi.mock('../../src/lib/env', () => ({ getWebEnv: () => ({ NEXTAUTH_SECRET: 'x' }) }));

import { GET } from '../../src/app/api/caps-canon/route.js';
import { ALL_CAPS_CANON_DOCS } from '../../src/components/curriculum/caps-canon-docs.js';

const TENANT = '10000000-0000-4000-8000-000000000001';
const SUB = '5b1a0000-0000-4000-8000-0000000000aa';
const ACCOUNT = 'acc00000-0000-4000-8000-000000000001';
const TX = { tx: true };
const ADMIN = { sub: SUB, tenantId: TENANT, userId: ACCOUNT, role: 'admin' };

const linked = ALL_CAPS_CANON_DOCS.find((d) => d.brainDocumentId !== null);
const unlinked = ALL_CAPS_CANON_DOCS.find((d) => d.brainDocumentId === null);

function call(): Promise<Response> {
  return GET(new NextRequest('http://localhost/api/caps-canon'));
}

describe('GET /api/caps-canon', () => {
  beforeEach(() => {
    getToken.mockReset();
    withTenant.mockReset();
    listOpenBrainWrites.mockReset();
    listEffectiveConstitution.mockReset();
    withTenant.mockImplementation((_ctx, fn: (tx: unknown) => unknown) => fn(TX));
    listOpenBrainWrites.mockResolvedValue([]);
    listEffectiveConstitution.mockResolvedValue([]);
  });

  it('reads as the resolved account id, via withTenant, and lists every console doc', async () => {
    getToken.mockResolvedValue(ADMIN);
    const response = await call();
    expect(response.status).toBe(200);
    expect(withTenant).toHaveBeenCalledWith(
      { tenantId: TENANT, actorId: ACCOUNT },
      expect.any(Function),
    );
    expect(listOpenBrainWrites).toHaveBeenCalledWith(TX);
    expect(listEffectiveConstitution).toHaveBeenCalledWith(TX);
    const body = (await response.json()) as { docs: { consoleId: string }[] };
    expect(body.docs).toHaveLength(ALL_CAPS_CANON_DOCS.length);
  });

  it('reports a candidate and its constitution row against the matching document', async () => {
    expect(linked).toBeDefined();
    const brainId = linked?.brainDocumentId ?? '';
    getToken.mockResolvedValue(ADMIN);
    listOpenBrainWrites.mockResolvedValue([
      {
        id: 'cand-1',
        source: `curriculum-seed:${brainId}:v1`,
        status: 'AWAITING_RATIFICATION',
        ratifiedAt: null,
        ratifiedBy: null,
      },
    ]);
    listEffectiveConstitution.mockResolvedValue([
      { id: 'con-1', kind: 'CAPS_CANON', key: brainId },
      { id: 'con-2', kind: 'OTHER', key: brainId },
    ]);
    const body = (await (await call()).json()) as {
      docs: {
        consoleId: string;
        candidateId: string | null;
        candidateStatus: string | null;
        constitutionRowId: string | null;
      }[];
    };
    const row = body.docs.find((d) => d.consoleId === linked?.id);
    expect(row).toMatchObject({
      candidateId: 'cand-1',
      candidateStatus: 'AWAITING_RATIFICATION',
      constitutionRowId: 'con-1',
    });
  });

  it('returns empty status for a document with no Brain document', async () => {
    expect(unlinked).toBeDefined();
    getToken.mockResolvedValue(ADMIN);
    const body = (await (await call()).json()) as {
      docs: {
        consoleId: string;
        brainDocumentId: string | null;
        candidateId: string | null;
      }[];
    };
    const row = body.docs.find((d) => d.consoleId === unlinked?.id);
    expect(row).toMatchObject({ brainDocumentId: null, candidateId: null });
  });

  it('refuses an unauthenticated caller with 401 and reads nothing', async () => {
    getToken.mockResolvedValue(null);
    expect((await call()).status).toBe(401);
    expect(withTenant).not.toHaveBeenCalled();
  });

  it('refuses a session that has only the provider subject, and reads nothing', async () => {
    getToken.mockResolvedValue({ sub: SUB, tenantId: TENANT, role: 'admin' });
    expect((await call()).status).toBe(403);
    expect(withTenant).not.toHaveBeenCalled();
  });

  it('refuses a token with no tenant with 403', async () => {
    getToken.mockResolvedValue({ sub: SUB, userId: ACCOUNT, role: 'admin' });
    expect((await call()).status).toBe(403);
    expect(withTenant).not.toHaveBeenCalled();
  });

  it('refuses a non-admin role with 403 and reads nothing', async () => {
    getToken.mockResolvedValue({ ...ADMIN, role: 'teacher' });
    const response = await call();
    expect(response.status).toBe(403);
    expect(withTenant).not.toHaveBeenCalled();
  });

  it('fails loudly when the database is down — no stand-in status data', async () => {
    getToken.mockResolvedValue(ADMIN);
    withTenant.mockRejectedValue(new Error('connection refused'));
    await expect(call()).rejects.toThrow('connection refused');
  });
});
