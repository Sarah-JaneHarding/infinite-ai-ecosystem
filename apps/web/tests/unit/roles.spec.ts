import { describe, it, expect } from 'vitest';
import {
  ROLE_ACCENT,
  ROLE_HOME,
  ROLE_LABEL,
  ROLE_NAV,
  roleCanViewPath,
} from '../../src/lib/roles.js';
import type { Role } from '@infinite-ai/policy';

const ALL_ROLES: readonly Role[] = [
  'teacher',
  'hod',
  'smt',
  'sbst',
  'sbst_chair',
  'admin',
  'guardian',
  'learner',
  'platform_support',
  'platform_admin',
];

describe('ROLE_HOME', () => {
  it('defines a home path for every role', () => {
    for (const role of ALL_ROLES) {
      expect(ROLE_HOME[role]).toMatch(/^\//);
    }
  });

  it('teacher home is /teacher', () => {
    expect(ROLE_HOME.teacher).toBe('/teacher');
  });

  it('platform roles share the same home', () => {
    expect(ROLE_HOME.platform_support).toBe(ROLE_HOME.platform_admin);
  });
});

describe('ROLE_LABEL', () => {
  it('defines a non-empty label for every role', () => {
    for (const role of ALL_ROLES) {
      expect(ROLE_LABEL[role]).toBeTruthy();
    }
  });
});

describe('ROLE_NAV', () => {
  it('defines at least one nav link for every role', () => {
    for (const role of ALL_ROLES) {
      expect(ROLE_NAV[role].length).toBeGreaterThan(0);
    }
  });

  it('all nav link hrefs start with /', () => {
    for (const role of ALL_ROLES) {
      for (const link of ROLE_NAV[role]) {
        expect(link.href).toMatch(/^\//);
      }
    }
  });
});

describe('roleCanViewPath', () => {
  it('allows a teacher to view /teacher', () => {
    expect(roleCanViewPath('teacher', '/teacher')).toBe(true);
  });

  it('allows a teacher to view /approvals', () => {
    expect(roleCanViewPath('teacher', '/approvals')).toBe(true);
  });

  it('does not allow a guardian to view /teacher', () => {
    expect(roleCanViewPath('guardian', '/teacher')).toBe(false);
  });

  it('does not allow a learner to view /hod', () => {
    expect(roleCanViewPath('learner', '/hod')).toBe(false);
  });

  it('allows an HoD to view /approvals', () => {
    expect(roleCanViewPath('hod', '/approvals')).toBe(true);
  });

  it('allows a platform_admin to view their home path', () => {
    expect(roleCanViewPath('platform_admin', ROLE_HOME.platform_admin)).toBe(true);
  });

  it('denies a learner access to /admin/prompts', () => {
    expect(roleCanViewPath('learner', '/admin/prompts')).toBe(false);
  });

  it('denies a teacher access to /platform/runs', () => {
    expect(roleCanViewPath('teacher', '/platform/runs')).toBe(false);
  });

  it('allows nested paths under a permitted root', () => {
    expect(roleCanViewPath('hod', '/approvals/a1b2c3')).toBe(true);
  });

  // Security-relevant: roleCanViewPath is the RBAC gate this app's routing relies on
  // (rule 5's "every read and write" spirit applied to page access). It matches an
  // allowed prefix with `pathname === prefix || pathname.startsWith(`${prefix}/`)` —
  // nothing previously proved that check resists a same-prefix path-name collision,
  // where a different route happens to start with the same characters as an allowed one.
  it('does not allow a same-prefix path that is not actually nested (name collision)', () => {
    expect(roleCanViewPath('teacher', '/teacherx')).toBe(false);
  });

  it('does not allow a same-prefix collision on a shared route like /approvals', () => {
    expect(roleCanViewPath('teacher', '/approvalsx')).toBe(false);
  });

  it('denies a role access to a completely unrelated top-level path', () => {
    expect(roleCanViewPath('guardian', '/billing')).toBe(false);
  });
});

const ACCENT_KEYS: readonly string[] = [
  'primary',
  'accent',
  'highlight',
  'success',
  'danger',
  'muted',
];
const RETIRED_HUE_KEYS: readonly string[] = [
  'red',
  'blue',
  'green',
  'amber',
  'orange',
  'violet',
  'teal',
  'indigo',
];

/** Every role without an accent, or with one outside the six keys. Empty means valid. */
function badAccents(map: Record<string, string>, roles: readonly string[]): string[] {
  return roles.filter((r) => {
    const a = map[r];
    return a === undefined || !ACCENT_KEYS.includes(a) || RETIRED_HUE_KEYS.includes(a);
  });
}

describe('ROLE_ACCENT', () => {
  it('gives every role one of the six accent keys', () => {
    expect(badAccents(ROLE_ACCENT, ALL_ROLES)).toEqual([]);
  });

  it('has no entry for a role that does not exist', () => {
    expect(Object.keys(ROLE_ACCENT).sort()).toEqual([...ALL_ROLES].sort());
  });

  it('maps no role to a retired hue name', () => {
    for (const role of ALL_ROLES)
      expect(RETIRED_HUE_KEYS).not.toContain(ROLE_ACCENT[role]);
  });

  it('keeps every role distinguishable by a visible name, whatever the accent', () => {
    const labels = ALL_ROLES.map((r) => ROLE_LABEL[r]);
    expect(new Set(labels).size).toBe(ALL_ROLES.length);
  });

  it('the check can fail (failure fixtures)', () => {
    expect(badAccents({ teacher: 'blue' }, ['teacher'])).toEqual(['teacher']);
    expect(badAccents({ teacher: 'rainbow' }, ['teacher'])).toEqual(['teacher']);
    expect(badAccents({}, ['teacher'])).toEqual(['teacher']);
  });
});
