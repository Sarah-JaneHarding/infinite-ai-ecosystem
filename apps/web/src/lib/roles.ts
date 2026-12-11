import type { CardAccent } from '@infinite-ai/design-system';
import type { Role } from '@infinite-ai/policy';

/** The URL path prefix for each role's home surface. */
export const ROLE_HOME: Record<Role, string> = {
  teacher: '/teacher',
  hod: '/hod',
  smt: '/smt',
  sbst: '/sbst',
  sbst_chair: '/sbst',
  admin: '/admin/prompts',
  guardian: '/guardian',
  learner: '/learner',
  platform_support: '/platform/runs',
  platform_admin: '/platform/runs',
};

/** Human-readable display label for each role. */
export const ROLE_LABEL: Record<Role, string> = {
  teacher: 'Teacher',
  hod: 'Head of Department',
  smt: 'School Management Team',
  sbst: 'School-Based Support Team',
  sbst_chair: 'SBST Chair',
  admin: 'Administrator',
  guardian: 'Guardian / Parent',
  learner: 'Learner',
  platform_support: 'Platform Support',
  platform_admin: 'Platform Administrator',
};

/**
 * The accent line each role's card header carries (ModularCard `accent`). The design system
 * has six accents, so roles share them; a card always shows the role name as text, which is
 * what tells two roles on the same accent apart (colour is never the only signal).
 *
 *   primary    teacher, HoD       (the classroom roles)
 *   accent     SMT, admin         (the school's decision and configuration roles)
 *   success    SBST, SBST chair   (the learner-support roles)
 *   highlight  learner, guardian  (the people the school serves)
 *   danger     platform support, platform admin (operator roles that can see failures)
 *
 * `muted` is the neutral choice and is not assigned to any role.
 */
export const ROLE_ACCENT: Record<Role, CardAccent> = {
  teacher: 'primary',
  hod: 'primary',
  smt: 'accent',
  sbst: 'success',
  sbst_chair: 'success',
  admin: 'accent',
  guardian: 'highlight',
  learner: 'highlight',
  platform_support: 'danger',
  platform_admin: 'danger',
};

/** Nav links visible to each role. */
export interface NavLink {
  readonly label: string;
  readonly href: string;
}

export const ROLE_NAV: Record<Role, readonly NavLink[]> = {
  teacher: [
    { label: 'Studio', href: '/teacher' },
    { label: 'Approvals', href: '/approvals' },
    { label: 'Assistant', href: '/assistant' },
  ],
  hod: [
    { label: 'Console', href: '/hod' },
    { label: 'Approvals', href: '/approvals' },
    { label: 'Assistant', href: '/assistant' },
  ],
  smt: [
    { label: 'Dashboard', href: '/smt' },
    { label: 'Assistant', href: '/assistant' },
  ],
  sbst: [
    { label: 'Casebook', href: '/sbst' },
    { label: 'Assistant', href: '/assistant' },
  ],
  sbst_chair: [
    { label: 'Casebook', href: '/sbst' },
    { label: 'Approvals', href: '/approvals' },
    { label: 'Assistant', href: '/assistant' },
  ],
  admin: [
    { label: 'Prompts', href: '/admin/prompts' },
    { label: 'School Setup', href: '/admin/setup' },
    { label: 'Staff', href: '/admin/staff' },
    { label: 'Environment Docs', href: '/admin/env' },
    { label: 'Assistant', href: '/assistant' },
  ],
  guardian: [{ label: 'Portal', href: '/guardian' }],
  learner: [{ label: 'Space', href: '/learner' }],
  platform_support: [{ label: 'Run Inspector', href: '/platform/runs' }],
  platform_admin: [
    { label: 'Run Inspector', href: '/platform/runs' },
    { label: 'Environment Docs', href: '/admin/env' },
  ],
};

/**
 * Whether `pathname` is one of the role's own navigation destinations (or beneath one).
 *
 * NOT an access check. Nothing enforces access with this: it is derived from the links a role
 * is shown, so it cannot express a page that has no link (`/district`) or a page a role may
 * open without a link (`/admin/curriculum/caps-canon`). Who may reach what is
 * `lib/route-access.ts`, enforced in `proxy.ts`. Kept, with its tests, as a description of
 * the navigation; do not use it to guard anything.
 */
export function roleCanViewPath(role: Role, pathname: string): boolean {
  const allowed = ROLE_NAV[role].map((l) => l.href);
  // A role can always access its home surface.
  allowed.push(ROLE_HOME[role]);
  // Approvals are shared across school roles.
  const schoolRoles: ReadonlyArray<string> = [
    'teacher',
    'hod',
    'smt',
    'sbst',
    'sbst_chair',
    'admin',
  ];
  if (schoolRoles.includes(role)) allowed.push('/approvals', '/assistant');
  return allowed.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
