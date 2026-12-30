---
title: Artifact identity
applicability:
- When the work depends on how an artifact's exact contents are identified
x-claim-provenance:
- claim: "In a ZIP archive, general purpose bit 11 marks an entry's stored name as UTF-8, and a name without that bit uses IBM Code Page 437."
  source: "https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT"
  scope: "ZIP File Format Specification 6.3.11, section 4.4.4 and Appendix D, read 2026-12-28"
  digest: "sha256:1a61ac9c3efe22a15866d8be4f15cdc62aa39369b08ff0ec1b242394cc72e1ae"
- claim: "A version 1 Info-ZIP Unicode Path extra field gives an entry's name in UTF-8, and the stored name is used instead when the field's checksum does not match it."
  source: "https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT"
  scope: "ZIP File Format Specification 6.3.11, section 4.6.9, read 2026-12-28"
  digest: "sha256:1a61ac9c3efe22a15866d8be4f15cdc62aa39369b08ff0ec1b242394cc72e1ae"
- claim: "A ZIP entry records the host it was made on, with values for MS-DOS, Windows NTFS, and VFAT, and the format separates the parts of a name with a forward slash."
  source: "https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT"
  scope: "ZIP File Format Specification 6.3.11, sections 4.4.2 and 4.4.17, read 2026-12-28"
  digest: "sha256:1a61ac9c3efe22a15866d8be4f15cdc62aa39369b08ff0ec1b242394cc72e1ae"
- claim: "A file or directory name on Windows cannot contain a backslash, which separates the components of a path."
  source: "https://learn.microsoft.com/en-us/windows/win32/fileio/naming-a-file"
  scope: "Windows file naming rules, read 2026-12-28"
- claim: "A file name on the FAT file system of MS-DOS cannot contain a backslash."
  source: "https://download.microsoft.com/download/1/6/1/161ba512-40e2-4cc9-843a-923143f3456c/fatgen103.doc"
  scope: "Microsoft FAT32 File System Specification 1.03, rules for DIR_Name, read 2026-12-29"
  digest: "sha256:b17d66c796d9cd3070adf4ccbc00add5a8b6b6f5491fe8ea949df778fce60172"
---

An artifact's identity is one digest over the logical content entries the child agent receives. It is independent of where those entries are held, so any party with the exact artifact and this algorithm can recompute and compare the identity whether the artifact is a folder, an archive such as a ZIP, a service-held skill, or another store.

Compute version 1 as follows:

1. Enumerate every content entry under the artifact's top level. A directory marker is not an entry. For each entry, obtain its exact content bytes and its hierarchy of relative name components from the store. In a ZIP archive, the stored name is UTF-8 where the entry's flag bit 11 is set and code page 437 otherwise, and a version 1 Unicode Path extra field that holds a name gives the name instead where its checksum matches the stored bytes. In either name `/` separates the components, and so does `\` in an entry recorded as made on MS-DOS or Windows, where no file name can contain it.
2. Form the canonical name by joining those components with `/` and normalizing the result to Unicode NFC. Encode it as UTF-8 without a byte-order mark. A canonical name must be relative and must contain no empty, `.` or `..` component. If two entries have the same canonical name, the artifact has no identity under this algorithm; do not discard or choose between them.
3. Order the entries by canonical name, comparing Unicode code points rather than using a locale's or a case-insensitive order.
4. Begin one SHA-256 input with the ASCII bytes of `degardis-artifact-identity-v1`, followed by one zero byte.
5. For each entry in order, append an eight-byte unsigned big-endian integer giving the byte length of its canonical UTF-8 name, the name bytes, an eight-byte unsigned big-endian integer giving the length of its content, and the exact content bytes. A length that cannot be represented in eight bytes makes the identity unavailable.
6. The identity is `degardis-artifact-v1:sha256:` followed by the lowercase hexadecimal SHA-256 of that complete input.

The fixed domain, lengths, name rules, and duplicate-name rejection make the entry sequence unambiguous. The same canonical names and bytes therefore give the same identity across stores. Permissions, timestamps, explicit directory records, and other store metadata that decide neither an entry's name nor its components are left out because not every store has them, so changing only that metadata leaves the identity unchanged. The original non-NFC spelling of a name and the container's own byte representation are likewise outside the identity. Subject to SHA-256's collision resistance, changing any canonical name, content byte, or entry changes the identity, including line endings converted on checkout or an entry added by a store or operating system.

For an artifact held as a folder or a ZIP archive, run [[script:artifact-identity.py]] with Python 3.10 or later on its path, adding `--root` with the directory that is the artifact's top level when that is not the folder or the archive's root. It reads the artifact, writes nothing, and prints the identity as JSON; a non-zero exit means no identity was computed, and its output names the reason. Its `--help` describes the rest. For another store, or where no Python 3.10 or later is available, compute the identity from the steps above.

To verify a claimed identity, obtain the artifact, recompute its identity independently, and require the complete identity strings to match. A match establishes that the verified logical entries equal those bound to the claimed digest; it does not establish who created the artifact or digest, whether either was authorized, or whether the artifact is safe. When provenance or authenticity matters, obtain the claimed identity through an authenticated channel or bind it to an authorized signature or attestation, and report that evidence separately.

Report the identity with any handle the host gives the artifact, such as a location or version identifier, and, where the artifact was built from a Degardis source, the source fingerprint, each as provenance rather than as a substitute. Neither a handle nor the source fingerprint proves which content the child agent receives.

Where no identity can be established—because the host cannot expose the exact entry names and bytes, an entry is a link to content held elsewhere rather than stable content of its own, the canonical names are invalid or duplicate, the artifact cannot be held stable, or the digest cannot be computed—report it as unavailable and what it would have settled. A judgment about an artifact nobody can name again is a judgment nobody can check.
