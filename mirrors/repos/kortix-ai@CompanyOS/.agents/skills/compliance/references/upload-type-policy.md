# Upload type policy (CASA ASVS 5.2.1)

ASVS 5.2.1: "Protect against malicious file uploads by limiting uploads to
expected file types and preventing direct execution of uploaded content."

One module decides every upload: `packages/shared/src/upload-types`
(`@kortix/shared/upload-types`). Every route that takes file bytes names its
surface and calls it before it stores or forwards them. `apps/api` calls it
through `apps/api/src/shared/upload-type-policy.ts`, which logs a refusal
(surface, code and reason, never the file name) and answers the 415. The LLM
gateway calls the module directly.

| File | Holds |
|---|---|
| `surfaces.ts` | `UPLOAD_SURFACES`: the allowlist of each surface |
| `catalogue.ts` | `UPLOAD_TYPES`, every type a workspace takes; `BLOCKED_EXTENSIONS`, `BLOCKED_MIME_TYPES` |
| `signatures.ts` | the magic bytes, the UTF-8 text test, `detectProgram` |
| `index.ts` | `checkUploadName`, `checkUploadType`, `readUploadHead` |

Tests: `pnpm --filter @kortix/shared test src/upload-types/upload-types.test.ts`
(the decision) and flow `UPL-1` (every route asks it).

## The decision

`checkUploadType({ surface, filename, mime, head })` reads the name, the
declared Content-Type and the first 64 KiB of the bytes. In order:

1. **Blocked name or type.** An extension in `BLOCKED_EXTENSIONS` (Windows,
   macOS, Linux, mobile and Java programs and installers, and the Windows
   formats that run on a double-click: `.exe .dll .msi .dmg .pkg .app .so .deb
   .rpm .apk .ipa .jar .vbs .hta .lnk .reg .scr …`) or a declared MIME type in
   `BLOCKED_MIME_TYPES`. Code `upload_type_blocked`.
2. **Program content.** `detectProgram` reads the magic bytes: Windows PE and
   DOS executables, ELF, Mach-O (thin and universal), Java classes, Windows
   Installer, Debian/ar, RPM, Apple xar, Windows cabinets, snap packages,
   shortcuts, Chrome extensions, compiled help, and a ZIP that is a JAR, an
   APK or an IPA. Refused whatever the name says (an ELF named `photo.png`).
   Code `upload_type_blocked`.
3. **The surface's allowlist.** A surface with its own formats (an avatar, a
   recording, an App archive) accepts only bytes that carry the signature of
   one of them; the name does not count. Anything else: code
   `upload_type_not_allowed`.
4. **The catalogue**, for a surface that feeds an agent's workspace. The
   extension (or, without one, the declared MIME type) names an entry of
   `UPLOAD_TYPES`: images, audio, video, documents, text and source code,
   data files, archives, fonts, 3D and design files. A binary entry accepts
   only bytes with its signature. A text entry accepts only strict UTF-8 text
   without a NUL byte. A raster image, audio or video file whose bytes are
   another accepted format of the same kind (a JPEG named `.png`) is stored as
   the format its bytes are. Any other contradiction: code
   `upload_content_mismatch`.
5. **An extension the catalogue does not list.** Accepted only as UTF-8 text
   (`Dockerfile`, `LICENSE`, a source file in any language) or with a strong
   signature. Unknown binary content: code `upload_type_not_allowed`.

The stored MIME type comes from the bytes, never from the client's
Content-Type. A refusal answers HTTP 415 with
`{ "error": <message>, "message": <message>, "code": <code> }`. The message
names the file: "Could not upload x.exe. Kortix does not accept programs or
installers." The web composer and the Drive upload tray show the reason and
offer no Retry: the same file gets the same answer.

Known limits, on purpose:

- A text file in another encoding (UTF-16, Windows-1252) is refused. The
  message says to save it as UTF-8.
- The check reads the first 64 KiB. It names the type; it is not a virus scan.
- An archive is not unpacked. Only the JAR, APK and IPA markers are read.
- `.wasm` is accepted as data, only with WebAssembly's magic bytes. Nothing in
  Kortix runs an uploaded module.

## Scripts, HTML and SVG

They are text, and they are accepted. In an agent workspace a `.sh`, `.ps1`,
`.bat`, `.py`, `.html` or `.svg` file is a document to read or edit. The API
never executes an uploaded file, and every route that serves stored bytes
back keeps them from running as a page on a Kortix origin:

| Read route | Headers |
|---|---|
| `GET …/sessions/{sid}/attachments/{id}` | `Content-Disposition: attachment`, `nosniff`, CSP `default-src 'none'; sandbox` |
| `GET /v1/drives/{driveId}/files/content` | `application/octet-stream`, `nosniff` |
| `GET …/files/raw` (repository) | `application/octet-stream`, `nosniff` |
| `GET /v1/p/{sandbox}/8000/file/raw` | `nosniff`; HTML, SVG and XML also get CSP `sandbox` (`hardenDaemonFileRead`) |
| `GET …/channels/{slack,teams}/file` | `Content-Disposition: attachment`, `nosniff`, CSP `sandbox` |
| `/v1/artifacts/…` (HTML artifacts) | `nosniff`, CSP `sandbox allow-scripts …`: an opaque origin, no Kortix cookies or storage |

## Surfaces

`P` = `/v1/{projects|workspaces}/{workspaceId}`. "Bucket" is the configured
object store: Supabase Storage or S3 (`bucketStorage`).

| Surface (`UPLOAD_SURFACES`) | Route | Stored in | Where the check runs |
|---|---|---|---|
| Chat attachment, signed upload (`chat_attachment`) | `POST P/attachments`, signed PUT, `POST P/attachments/{id}/complete` | Bucket `staged-files` | name at create, bytes at complete (`projects/prompt-attachment-upload.ts`); a refused object is deleted |
| Chat attachment, chunks (`chat_attachment`) | `PUT P/attachments/{id}/chunks/{n}`, complete | Postgres chunks, then the bucket | bytes at complete (`projects/prompt-attachment-chunks.ts`); a refused upload is marked failed and its chunks are removed |
| File part of a prompt, `data:` URL (`chat_attachment`) | `POST P/sessions`, `POST P/sessions/{sid}/prompts` | Bucket `staged-files` | `projects/session-lifecycle/prompt-parts.ts`, before the prompt is accepted or the session is made |
| Session attachment (`session_attachment`) | `POST P/sessions/{sid}/attachments` | Bucket `session-attachments` | `projects/routes/session-attachments.ts` |
| Files/Drive, one request (`drive_file`) | `PUT /v1/drives/{driveId}/files/content` | The Drive's Platinum volume, or the config store for a path of the config tree | name before the body, bytes after (`drives/routes.ts`) |
| Files/Drive, block upload (`drive_file`) | `POST …/files/upload`, `PUT …/blocks/{sha}`, `POST …/commit` | The Drive's Platinum volume | name at the plan; the first block is always asked for and checked as it arrives; the landed file is read again at every commit and removed when refused |
| File put into a running session (`workspace_file`) | `POST /v1/p/{sandbox}/8000/file/upload`, `/file/append`, `/file/rename` | The session's sandbox | `sandbox-proxy/upload-type-gate.ts` at both proxy edges |
| Artifact (`artifact_file`) | `POST P/artifacts`, `PUT P/artifacts/{id}` | The Drive's Platinum volume | every file, `artifacts/service.ts` `encodeFiles`; one refused file refuses the publish |
| App source archive (`app_archive`) | `POST P/apps/artifacts`, signed PUT, `POST …/finalize` | Bucket `app-artifacts` | gzip only, at finalize (`apps/artifacts.ts`). A missing object is 409, a storage error 503; a refused object is deleted |
| Repository file (`repository_file`) | `PUT P/files/content` | The workspace's git repository | `projects/routes/project-files.ts` |
| Profile picture (`avatar`) | `PUT /v1/auth/avatar` | Bucket `avatars` | `auth/index.ts` |
| Workspace logo and icon (`branding_image`) | `POST P/branding/assets/{kind}` | Bucket `branding` | `accounts/branding.ts`: the policy, then the safe-SVG check |
| Connector attachment (`connector_attachment`) | `POST /v1/connectors/attachments` and `…/projects/{id}/attachments` | Bucket `staged-files` | `connectors/routes/gateway.ts` |
| File an agent posts to Slack or Teams (`channel_post`) | `POST P/channels/{slack,teams}/file/upload` | Forwarded, not stored | every file, before any provider call |
| File a person sends in Telegram, Discord, iMessage or a text message (`channel_message`) | channel webhooks | With the prompt, bucket `staged-files` | `channels/core/conversation.ts`, `projects/lib/bots/imessage.ts`: a refused file is left out and the agent gets a note |
| Dictation (`audio_clip`) | `POST P/dictation` | Forwarded, not stored | `projects/dictation/transcribe.ts`; a format it does not take is 415 `unsupported_audio` |
| LLM gateway transcription (`audio_clip`) | `POST /v1/audio/transcriptions`, `/v1/llm/audio/transcriptions` | Forwarded, not stored | `packages/llm-gateway/src/pipeline/audio.ts` |
| Capture recording (`capture_video`, `capture_audio`, `capture_lines`) | The device writes to S3; the API ingests its manifest | Capture bucket | `capture/ingest.ts`: each object by its role, before a row is written. A refused chunk is ignored with its reason |
| Capture screenshot and app icon (`capture_image`) | The device writes to S3 | Capture bucket | `capture/reads.ts`, before a URL is signed for it |

## Not checked, and why

| Path | Why |
|---|---|
| Session drive sync and session log blobs (`P/sessions/{sid}/drive-sync/*`, `…/log/blobs/*`) | The session's own box replicates its workspace with a sandbox credential. No person uploads there, and an older daemon treats an unexpected 415 as a fatal sync error. The person's upload into the workspace is checked at the proxy. |
| Artifact version restore | It writes back bytes Kortix already stores. |
| `git push` / `kortix ship` | Source control of the workspace's own repository. |
| Avatar writes of old mobile builds | They write to the Supabase bucket `avatars` directly. The bucket takes only `image/png`, `image/jpeg`, `image/gif`, `image/webp` up to 5 MiB, with RLS per user. Current clients use `PUT /v1/auth/avatar`. |
| Encrypted Capture objects | The customer holds the key, so the bytes are ciphertext with no readable type. Kortix checks their hash, indexes no content from them, and marks them `encrypted`. |
| Connector call arguments, inbound email | Parsed or forwarded to a provider, not stored as an upload. |

## Change the policy

1. Edit `UPLOAD_SURFACES`, `UPLOAD_TYPES`, `BLOCKED_EXTENSIONS`,
   `BLOCKED_MIME_TYPES` or `SIGNATURES` in the module. It throws at load when
   an extension is listed twice or is both allowed and blocked.
2. Add a case to `upload-types.test.ts` and run it.
3. A new upload route gets an entry in `UPLOAD_SURFACES`, calls
   `assertUploadType` (or `checkUploadType`) before it stores the bytes, lists
   415 in its `errors(...)`, and gets a row in the Surfaces table and a step in
   flow `UPL-1`. A signed upload is checked when it completes, before the file
   is used.
