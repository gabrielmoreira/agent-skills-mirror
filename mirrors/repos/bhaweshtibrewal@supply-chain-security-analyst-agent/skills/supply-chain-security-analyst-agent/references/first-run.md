# First run and removal

1. **Pin it.** Use an exact version or commit. "Latest" can change between your check and your install.
2. **Turn install hooks off** where the package manager allows it. Turn them on only after you have read them.
3. **Use a container or a separate machine.** Give it only a new empty folder and no network at first:

   ```bash
   mkdir first-run && cd first-run
   docker run --rm -it --network none -v "$PWD":/work -w /work <pinned base image> <command>
   ```

   If it needs the network, allow it for that run and write down why. A container is a strong fence, not a perfect one. For
   something you suspect, use a separate machine that holds nothing.
4. **Only if a container cannot work,** for example a desktop app with every flag opened and none real, start it with a clean
   environment:

   ```bash
   mkdir -p first-run/home && cd first-run
   env -i HOME="$PWD/home" PATH="$PATH" <command>
   ```

   This hides your environment variables and gives an empty home folder. It is not a fence: the item still runs as you and can
   read your real files, your keys on disk included.
5. **Give it a small, invented task.** Never real customer data.
6. **Check what it left:** new files, new background jobs, new login items and new network listeners.
7. **Write the removal line** and try it before the real install.

If the system or an approval step blocks the run, stop and tell the user what was blocked. Do not look for a way round.

## Before a wide rollout

- Record the version, source, date, approver and removal line.
- Read the notes of each update before taking it.
