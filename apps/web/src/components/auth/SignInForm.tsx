'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { ROLE_HOME, ROLE_LABEL } from '@/lib/roles';
import type { Role } from '@infinite-ai/policy';

const ROLES: readonly Role[] = [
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

export function SignInForm() {
  const [role, setRole] = useState<Role>('teacher');
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePreviewSignIn() {
    setSigningIn(true);
    setError(null);
    try {
      const result = await signIn('preview', {
        role,
        callbackUrl: ROLE_HOME[role],
        redirect: false,
      });
      if (!result || result.error) {
        setError('Unable to sign in. Please try again.');
        setSigningIn(false);
        return;
      }
      window.location.assign(ROLE_HOME[role]);
    } catch {
      setError('Unable to sign in. Please try again.');
      setSigningIn(false);
    }
  }

  return (
    <div className="rounded-[var(--iai-radius-xl)] bg-[var(--iai-bg)] border border-[var(--iai-border)] shadow-[var(--iai-shadow-md)] p-8">
      <p className="text-sm text-[var(--iai-text-subtle)] text-center mb-5">
        Sign in with your school account or select a role for preview access.
      </p>

      <div className="space-y-3 mb-5">
        <label
          htmlFor="preview-role-select"
          className="block text-xs font-semibold uppercase tracking-wide text-[var(--iai-text-subtle)]"
        >
          Role
        </label>
        <select
          id="preview-role-select"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
          disabled={signingIn}
          className="w-full py-2 px-3 rounded-[var(--iai-radius-md)] border border-[var(--iai-border)] bg-[var(--iai-bg-subtle)] text-sm text-[var(--iai-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--iai-primary)]"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handlePreviewSignIn()}
          className="w-full py-2.5 px-4 rounded-[var(--iai-radius-md)] bg-[var(--iai-primary)] text-white text-sm font-medium hover:bg-[var(--iai-primary-deep)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--iai-primary)] focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {signingIn ? 'Signing in…' : `Continue as ${ROLE_LABEL[role]}`}
        </button>
        {error && (
          <p role="alert" className="text-xs text-[var(--iai-red)] text-center">
            {error}
          </p>
        )}
      </div>

      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-[var(--iai-border)]" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-[var(--iai-bg)] px-2 text-[var(--iai-text-subtle)]">
            School SSO
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void signIn('keycloak')}
        className="w-full py-2.5 px-4 rounded-[var(--iai-radius-md)] border border-[var(--iai-border)] bg-[var(--iai-bg-subtle)] text-[var(--iai-text)] text-sm font-medium hover:bg-[var(--iai-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--iai-primary)] focus-visible:ring-offset-2"
      >
        Sign in with Keycloak
      </button>
      <p className="mt-4 text-xs text-center text-[var(--iai-text-subtle)]">
        <strong>AI drafts; the teacher decides.</strong>
      </p>
    </div>
  );
}
