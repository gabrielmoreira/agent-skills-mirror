---
recorded: 2026-12-02T13:56:33Z
incident_date: 2026-11-24
---
# Send a device file to expo/fetch as an Expo File, never a React Native { uri } form part, and run every new mobile upload on an emulator before merge

**Rule:** On Expo SDK 56+ the global `fetch` is `expo/fetch`. It sends a `FormData` part only when the part is a `Blob` or has `bytes()`: a device file goes up as an `expo-file-system` `File` (`new File(uri)`). A React Native `{ uri, name, type }` part throws `Unsupported FormDataPart implementation` before any request leaves the phone. A unit test with a mocked SDK cannot see this: run every new or changed mobile upload once on an Android emulator (`apps/mobile/android`, `./gradlew :app:assembleDebug`, Metro against the worktree stack) and read the request in the API log before merge.

**Trigger surface:** Adding or changing a mobile upload (`FormData` through `@kortix/sdk` or `fetch`), adding an SDK function that takes a device file, or upgrading Expo.

**Incident:** #13043 (2026-11-24, mobile 1.6.54) moved mobile dictation from the on-device recognizer to Kortix's server Whisper and sent the clip as a `{ uri }` part. No phone ran it before merge. From 1.6.54 to 1.6.74 every mobile take failed with "Dictation failed. Check your connection" and no request reached the API: From the first prod server dictation (2026-11-26) to 2026-12-02, PostHog counted 41 `dictation_transcribed` events with `surface=web` and 0 with `surface=mobile`. A user's report (KRTX-5331, 2026-11-30) was fixed only for recovery, because no dictation request was in the logs. Phones on 1.6.53 or older kept working, because they still used the on-device recognizer. Reproduced on an Android emulator: the app log showed `Unsupported FormDataPart implementation` and the API received no POST. Fixed in the mobile-dictation-upload PR (mobile 1.6.75). The same `{ uri }` part remains in the SDK's `uploadNativeFile` (mobile file upload and file save): separate fix.

**Enforcement:** `packages/sdk/src/core/rest/projects-client/dictation.test.ts` ("a file that is a Blob by interface only (Expo's `File`) goes into the form as itself, never as a uri part") and `apps/mobile/hooks/useDictation.test.tsx` ("the clip is uploaded as an Expo file that expo/fetch can send"). Both fail on the old code. None yet for `uploadNativeFile`, and no test runs `expo/fetch` itself: the emulator run is the proof.
