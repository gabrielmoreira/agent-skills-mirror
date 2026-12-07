# Key management

How Kortix stores, rotates and retires its cryptographic keys and service
secrets. It is the developer evidence for CASA requirement 4.1.3 ("key
management: storage, rotation and expiration"). The algorithms and key sizes
are in the code; this file names where each key lives and when it changes.

## Where keys live

- Hosted environments (dev, staging, prod) read every secret from one AWS
  Secrets Manager secret per environment (`kortix-<env>-env`), encrypted with
  the AWS-managed KMS key `alias/aws/secretsmanager`. The ECS services (API,
  worker, LLM gateway) receive it as `KORTIX_ENV_JSON` at task start.
- The repository holds secrets only as dotenvx ciphertext (`apps/api/.env`).
  The decryption keys are in Dotenv Armor, never in git. The **dotenvx-secrets**
  skill has the procedure.
- No secret is written to a log, an audit event or an error report. Access
  logs redact credential query parameters and credential path segments.

## The keys

| Key | Use | Generated | Rotation |
|---|---|---|---|
| `API_KEY_SECRET` (master key) | HKDF-SHA256 input for every AES-256-GCM data key (connector tokens, user and account secrets, storage keys, the VAPID private key); HMAC-SHA256 key for short-lived signed tokens and secret handles; pepper of the scrypt hashes of API keys, PATs, service accounts, OAuth and gateway tokens | 256 bits from a CSPRNG (`openssl rand -base64 32`) | On suspected exposure, and at least every 2 years. See "Rotate the master key". Dev, staging and prod rotated 2026-12-06. |
| Data-encryption keys | AES-256-GCM, one per project or account and purpose | Derived with HKDF-SHA256 at use, never stored | Change with the master key. A fresh 96-bit IV per message. |
| `KORTIX_APPS_EDGE_SECRET`, `KORTIX_PREVIEW_EDGE_SECRET` | HMAC the Cloudflare Workers put on App and preview requests | 256 bits, CSPRNG | `new,old` in the env, Worker secret, then `new` alone (the **kortix-release** skill, step 10). Prod: own values since 2026-12-06. |
| `KORTIX_APPS_ACCESS_SECRET` | HMAC of App viewer access cookies | 256 bits, CSPRNG | Replace the value; viewers sign in to private Apps again. Prod: own value since 2026-12-06. |
| Supabase user-token signing key | ES256 signatures on user access tokens | Supabase signing keys (asymmetric) | Supabase signing-key rotation: a standby key is published in the JWKS before it signs. The legacy HS256 secret is revoked on staging (pentest register #3). |
| Supabase service keys (`sb_secret_…`) | Server calls to Supabase | Supabase API keys | On exposure and on staff departure. Prod last rotated 2026-12-05; the old key was deleted. |
| Database password | API, worker, gateway, migrations | Random | On exposure and on staff departure. Prod last rotated 2026-12-05. Rotate with a second login role, never in place: create the role, point `DATABASE_URL` and `PROD_DATABASE_URL` at it, roll, then disable the old role's login. An in-place change cut every running task off for about 3 minutes on 2026-12-05 (learnings). |
| Internal service tokens (`INTERNAL_SERVICE_KEY`, `GATEWAY_INTERNAL_TOKEN`) | Service-to-service calls | Random | On exposure and on staff departure. Prod last rotated 2026-12-05. |
| Third-party keys (Stripe, GitHub App, Platinum, Upstash, email providers) | Vendor APIs | Issued by the vendor | On exposure and on staff departure, and reviewed once a year. Roll in the vendor console, store without printing the value, restart, verify, then revoke the old key. |
| User API keys and personal access tokens | Programmatic access | 190 bits from `crypto.randomInt` | The owner revokes them in Settings. Only scrypt hashes are stored. |

## Rotate the master key

`API_KEY_SECRET_PREVIOUS` keeps a second key readable while stored values
move (`apps/api/src/shared/master-key.ts`). It is read-only: new values,
signatures and hashes always use `API_KEY_SECRET`.

ECS replaces tasks gradually, so old and new tasks serve together during a
roll. Rotate in two phases, so every task can always read what any other task
writes:

1. Generate the new key (256 bits, CSPRNG). Never print it.
2. **Phase A.** In `kortix-<env>-env` set `API_KEY_SECRET_PREVIOUS` to the NEW
   key and leave `API_KEY_SECRET` unchanged. In the same write, set
   `KORTIX_APPS_EDGE_SECRET`, `KORTIX_PREVIEW_EDGE_SECRET` and
   `KORTIX_APPS_ACCESS_SECRET` to the current `API_KEY_SECRET` where they are
   unset: the Cloudflare Workers sign with that value, and App viewer cookies
   use it. For dev, `kortix-preview-env` (us-east-2) holds the same key: change
   it in the same steps. Roll the API, the worker and the gateway. Every task
   can now read values written under the new key.
3. **Phase B.** Swap: `API_KEY_SECRET` = the new key, `API_KEY_SECRET_PREVIOUS`
   = the old key. Roll the API, the worker and the gateway.
4. What keeps working: every stored credential (decrypt falls back), API keys,
   PATs, service accounts, OAuth access and refresh tokens, OAuth client
   secrets, gateway keys, Capture device and enrollment tokens (a previous-key
   hash matches and is re-hashed on use), tunnel machine tokens (matched, not
   re-hashed: the hash is also the relay fingerprint), session secret handles,
   and control of running Apps (retried with the previous-key bearer). What
   resets once: short-lived signed tokens (upload, preview, chat-channel state,
   cursors; minutes; also during the phase B roll) and eval task links.
5. Re-encrypt the stored values, staging first:
   `bun run apps/api/scripts/rotate-master-key.ts` (dry run: counts per value),
   then `--apply`. Run it with the environment's own values, inside that
   environment. It prints counts only.
6. Remove `API_KEY_SECRET_PREVIOUS` only when all of these hold. Until then it
   is safe to keep: it is only read. Short-lived tokens verify with the current
   key only, decrypt falls back only for rows the job has not rewritten, a
   hash pepper does not reveal a token, and a handle needs its random lookup
   id. Expect it to stay for months: API keys and PATs have no expiry and are
   re-hashed only on use. After the prod rotation of 2026-12-06, 36,147 active
   API keys and 105,377 PATs still held a previous-key hash; 686 and 33,283 of
   them had been used in the last 30 days.
   - A dry run reports `would_rewrite=0` everywhere.
   - Every App running before phase B has been redeployed.
   - Tunnel machines paired before phase B have been paired again, or losing
     them is accepted.
   - No active API key, PAT, service account or gateway key was last used
     before phase B (those still hold a previous-key hash):
     `select count(*) from kortix.<table> where status = 'active' and (last_used_at is null or last_used_at < '<phase B time>')`.
7. Mirror the new values into `apps/api/.env.<env>` with `dotenvx set` (the
   **dotenvx-secrets** skill), so local tooling that targets the environment
   reads the same keys.
8. Record the rotation date in the table above.

The API warns at start when `API_KEY_SECRET` is shorter than 32 characters.

## On suspected exposure

1. Rotate the exposed key with the procedure above (or the vendor console).
2. Search the audit log and the access logs for use of the old value.
3. Record the incident in the **learnings** ledger.
