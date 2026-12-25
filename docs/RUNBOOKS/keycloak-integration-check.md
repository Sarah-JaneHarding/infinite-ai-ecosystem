# Runbook: checking the Keycloak integration end to end (slice 7e)

**Owner:** the platform owner. **First action:** run Part 1 and Part 2; do not skip to the invitation.
**Safe to run:** yes. It uses the sandbox's synthetic data and its own throwaway Keycloak. Nothing here touches a real school,
a real Keycloak, or a real secret.

## What this proves, and what it does not

Stage 150 already ran the application's Keycloak client natively against **Keycloak 26.0.8** and found and fixed one defect (the
`tenant_id` attribute was being dropped). What is **still unproven** is the part around the client: `reconcile.ts` and the database
wiring running inside the Docker stack, the web app creating a user when an administrator invites someone, and the account being
disabled when it is suspended. This runbook proves those. It does **not** cover Keycloak's production `start` mode (the sandbox uses
`start-dev`), the admin-events alert on platform-role mappings, or the secret in AWS Secrets Manager.

## Read this first: the no-SMTP gap

OQ-048 (d) decided that no mail server is configured for Keycloak yet. The sync code always asks Keycloak to send the "set your
password" email after it creates the user, and with no SMTP that request fails. The result is **Path A** below: the Keycloak user and
its roles are created correctly, but the invitation is recorded as **FAILED (unavailable)** and never becomes SYNCED. An account created
from an invitation that never reached SYNCED is **not managed**, so suspending it later does **not** disable the Keycloak user.

So with no SMTP the check passes the first half (create, roles, tenant, sign-in link) and **fails the second half (suspend and role
changes are not mirrored)**. That is the finding, not a fault in your set-up. **Path B** adds an SMTP server so the whole chain can be
seen working. See OQ-065 in `docs/OPEN_QUESTIONS.md`.

## Part 0: before you start

| You need                                                                                             | Check                                                    |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Docker Desktop running (Windows: WSL2 backend, with your Ubuntu distro ticked under WSL integration) | `docker info` prints a server version                    |
| The repository cloned **inside WSL** (e.g. `~/infinite-ai-ecosystem`), not under `/mnt/c`            | `pwd` shows `/home/<you>/...`                            |
| An authenticator app on your phone (Google Authenticator, Microsoft Authenticator, etc.)             | `admin.dev` needs a one-time code from its first sign-in |
| About 10 GB free disk and 8 GB memory for Docker                                                     | Docker Desktop, Settings, Resources                      |
| For Path B only: an SMTP server you control, or a test-inbox service                                 | host, port, user, password                               |

## Part 1: start clean, with the sync switched on

```bash
cd ~/infinite-ai-ecosystem
git pull
bash scripts/sandbox.sh doctor            # prerequisites
bash scripts/sandbox.sh reset             # ONLY if you used the sandbox before: deletes its synthetic data
rm -f infra/sandbox/.env                  # ONLY if it was created before 2026-11-13 (reset keeps the secrets)
bash scripts/sandbox.sh staging --with-keycloak-sync
```

If it answers `unknown option --with-keycloak-sync`, your checkout predates the flag: `git pull`, or, until the change is merged, `git fetch origin && git checkout feat/staging-keycloak-sync`.

The first run builds the images and can take 10 to 30 minutes. It ends with "Staging is up" and "Keycloak sync is ON".
Without the flag the web app never touches Keycloak users, so **the flag is what makes this a check of the integration**.

**If the sign-in page will not load** (the browser is redirected to `host.docker.internal:8180` and cannot reach it), the sandbox
publishes Keycloak on loopback only and that name may resolve to your machine's network address instead. Stop and start again with
`SANDBOX_KEYCLOAK_BIND=0.0.0.0 bash scripts/sandbox.sh staging --with-keycloak-sync`. That exposes the dev Keycloak (temporary dev
passwords) to your network while it runs: use a network you trust. I could not test this on Windows.

## Part 2: look at Keycloak before the app does anything

1. Get the admin login: `grep -E '^(KEYCLOAK_ADMIN|KEYCLOAK_ADMIN_PASSWORD)=' infra/sandbox/.env`
2. Open **http://localhost:8180**, choose Administration Console, sign in, and pick the realm **infinite-ai**.
3. **Clients** → `infinite-ai-provisioner` exists. Open it → **Service accounts roles**: exactly `manage-users`, `query-users`,
   `view-users`, `view-realm` (client `realm-management`), and nothing else.
4. **Realm settings → User profile**: the attribute `tenant_id` is declared (this is the Stage 150 fix).

Expected: all four. If the client is missing, the realm was imported before the provisioner client existed: go back to Part 1 and reset.

## Part 3 (Path A, no mail server): invite someone and see what happens

1. Open **http://localhost:3000** and sign in as `admin.dev`. The password is `SEED_USER_PASSWORD` in `infra/sandbox/.env`
   (`grep '^SEED_USER_PASSWORD=' infra/sandbox/.env`); Keycloak makes you choose a new one. It then asks you to set up the
   authenticator app: scan the QR code, enter the 6-digit code.
2. Go to **http://localhost:3000/admin/staff**. In the **Invite someone** form, type `keycloak.check@example.invalid` under **Email address**, tick **Teacher** under **Roles**, and press **Send invitation**.
3. Expected in the app: the person appears under **Pending invitations**, and a banner appears:
   _"1 sign-in account could not be updated, and 0 are still waiting."_ with a **Try again now** button. **This banner is the no-SMTP
   gap**, not a broken set-up. "Try again now" will bring it straight back.
4. Expected in Keycloak (Users → search `keycloak.check`):
   - the user exists; **Email verified** is off; **Required user actions** shows _Verify Email_ and _Update Password_;
   - **Details** shows `tenant_id` = `10000000-0000-4000-8000-000000000001`;
   - **Role mapping** shows `teacher` (plus the default `default-roles-infinite-ai`).
5. Expected in the database (optional):
   ```bash
   bash scripts/sandbox.sh psql
   ```
   ```sql
   SELECT set_config('app.tenant_id', '10000000-0000-4000-8000-000000000001', false);
   SELECT email, status, idp_state, idp_error_kind, idp_user_id FROM user_invitation WHERE email = 'keycloak.check@example.invalid';
   ```
   `idp_state` = `FAILED`, `idp_error_kind` = `unavailable`, and `idp_user_id` equals the user's **ID** in Keycloak (Users → the user →
   the ID at the top of Details). That match is the "record the id first" rule working.

## Part 4 (Path A): finish the sign-in by hand, as OQ-048 (d) decided

An operator does by hand what the email would have done. In Keycloak, open the user:

1. **Credentials** → **Set password**, tick nothing as temporary (or tick it if you want a forced change), save.
2. **Details** → turn **Email verified** on, and remove **Verify Email** (and **Update Password** if you did not set it temporary) from
   **Required user actions**, then Save. _(The application will not link an address Keycloak has not marked verified.)_
3. In a private browser window open **http://localhost:3000** and sign in as `keycloak.check@example.invalid` with that password.

Expected: sign-in succeeds and lands on the teacher area. The application found the invitation by the verified address, checked the
signing-in Keycloak user is the one it created (`subject_mismatch` would refuse otherwise), created the account and its Teacher role,
and spent the invitation. In `psql`: the invitation's `status` is `ACCEPTED`; `SELECT email, idp_state FROM user_account WHERE email = 'keycloak.check@example.invalid';`
shows `NOT_MANAGED` **(the gap: the account is not mirrored)**.

Optional, same person: open **http://localhost:8180/realms/infinite-ai/account** → Personal info. There must be **no `tenant_id` field**
they can see or edit (Stage 150 limited it to admins).

## Part 5 (Path A): the suspend check, expected to fail today

As `admin.dev` at `/admin/staff`, **Suspend** `keycloak.check@example.invalid`. In Keycloak the user's **Enabled** switch is **still on**.
That is the gap showing: the application disabled the account in its own database (they cannot act: gate decisions refuse them) but did
not tell Keycloak, because the account was never managed. **Record this as a FAIL, with the reason.**

## Path B: the full chain, with an SMTP server

1. In Keycloak: **Realm settings → Email**. Set **From** (e.g. `no-reply@example.invalid`), **Host**, **Port**, authentication, and
   **Enable StartTLS** or **SSL** as your server needs. Use **Test connection** and confirm the test email arrives. Save.
2. Invite a second person, `keycloak.check2@example.invalid`, as Teacher. Expected: **no banner**. In `psql`, `idp_state` = `SYNCED`.
3. The email arrives with an **Update Account** link. Open it, set the password, verify the address. Then sign in at
   http://localhost:3000. Expected: the account is created, and `SELECT idp_state FROM user_account WHERE email = 'keycloak.check2@example.invalid';` shows **`SYNCED`**.
4. **Role change.** As admin, on the Accounts list use **Give a role…** to give them **Head of Department**, then **Give**. In Keycloak → Role mapping: `teacher` and `hod`. Then **Remove** that role in the Accounts list: only `teacher` again.
5. **Suspend.** As admin, suspend them. In Keycloak within a second or two: **Enabled** is **off** and **Sessions** is empty. Signing in again is
   refused. **Reinstate:** Enabled is on again and sign-in works. This is OQ-048 (c).
6. **Retry.** Stop Keycloak (`docker compose -p infinite-ai-sandbox stop keycloak`), invite a third person: the banner appears. Start it
   (`docker compose -p infinite-ai-sandbox start keycloak`), wait a minute, press **Try again now**: the banner clears.

## Record the result

| #   | Check                                                       | Path | Expected today       | Result (PASS / FAIL / not run) | Notes |
| --- | ----------------------------------------------------------- | ---- | -------------------- | ------------------------------ | ----- |
| 1   | Provisioner client with exactly the four roles              | A, B | PASS                 |                                |       |
| 2   | `tenant_id` declared in the user profile                    | A, B | PASS                 |                                |       |
| 3   | Invite creates the Keycloak user with `tenant_id` and role  | A, B | PASS                 |                                |       |
| 4   | Keycloak user id recorded on the invitation                 | A, B | PASS                 |                                |       |
| 5   | Banner appears with no SMTP                                 | A    | PASS (it is the gap) |                                |       |
| 6   | Hand-finished sign-in links the invitation; account created | A    | PASS                 |                                |       |
| 7   | Invitee cannot see or edit `tenant_id`                      | A    | PASS                 |                                |       |
| 8   | Suspend disables the Keycloak user                          | A    | **FAIL** (the gap)   |                                |       |
| 9   | No banner and `SYNCED` with SMTP                            | B    | PASS                 |                                |       |
| 10  | Role grant and revoke mirrored                              | B    | PASS                 |                                |       |
| 11  | Suspend disables and ends sessions; reinstate re-enables    | B    | PASS                 |                                |       |
| 12  | Retry clears the banner after Keycloak returns              | B    | PASS                 |                                |       |

Anything unexpected: copy the exact message or screenshot and send it with the row number. Do not paste secrets or passwords.

## Clean up

```bash
bash scripts/sandbox.sh staging-down      # stops the apps and the stand-in model; the data is kept
bash scripts/sandbox.sh down              # stops the data plane
bash scripts/sandbox.sh reset             # deletes the sandbox's synthetic data (optional)
```
