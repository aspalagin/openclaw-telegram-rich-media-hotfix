# Changelog

## v2026.12.27-1 - 2027-01-02

- Support OpenClaw 2026.12.27 with six pinned npm bundles and the existing 2026.12.21 edits.
- Exercise local and remote media, file access, attachment fallback, plain text, retry and cleanup offline. Check dry-run, apply, verification and repeat application on the npm package.

## v2026.12.21-1 - 2026-12-27

- Add version-specific dry-run, apply and installed-check commands for OpenClaw 2026.12.21. Keep the earlier entry points.
- Carry the 2026.12.15 edits over to the renamed npm bundles and follow the renamed local bindings in the Telegram sender. The patch logic is unchanged.
- Pin the six stock files with SHA-256 and recognize installed edits by exact reversal and replay in memory, as on 2026.12.15.
- Exercise the pristine npm package in CI: non-writing dry-run, checker rejects vanilla, apply, check and repeated application. No runtime or cross-kit tests were run for this port.

## v2026.12.15-1 - 2026-12-20

- Add version-specific dry-run, apply and installed-check commands for OpenClaw 2026.12.15. Keep the earlier entry points.
- Adapt the Telegram sender and reply routing to the new npm bundles. Retain the 20-item media budget, access controls, local attachment fallback and registry cleanup.
- Pin six stock files with SHA-256 and recognize installed edits by exact reversal and replay in memory.
- Static review only. No installation, runtime or cross-kit tests were run for this port.

## v2026.12.10-1 - 2026-12-12

- Add a dedicated OpenClaw 2026.12.10 installer with SHA-256 checks for six npm bundles. Retain the earlier version-specific commands.
- Pass the configured media access policy through the reply path. Keep file access controls, byte limits and the caller's file reader on direct sends.
- Test mixed local and remote attachments, guest exclusion, delivery cleanup, projection and repeated application in CI.

## v2026.11.3-1 - 2026-11-12

- Add version-pinned apply/check commands for OpenClaw 2026.11.3, reusing the
  existing rich-media patches and offline behavior checks.
- Preserve 2026.11.1 and legacy commands, strict version/drift guards,
  backups, allowed media roots and idempotence. CI covers both modern versions.

## v2026.11.1-1 - 2026-11-06

- Add a version-pinned port for the current rich-block transport: local HTML,
  Markdown and attachment media; delivery/payload routing; media limit 20.
- Use InputFile objects in rich blocks and preserve retry, registry cleanup,
  allowed media roots, forceDocument and the existing kill switch.
- Replace predictable shared media registry IDs with random UUIDs and test
  that a forged old-style ID cannot claim another pending attachment.
- Do not reapply the old sanitizer or generic chunking patches already covered
  upstream. Retain the 2026.7.1-2 scripts and verification job.
- Add offline behavior checks and pristine-artifact CI, including non-writing
  dry-run, backups, failed planning, version guards and idempotence.
