# OpenClaw Telegram rich media hotfix

Portable scripts for OpenClaw `2026.12.27`, `2026.12.21`, `2026.12.15`, `2026.12.10`, `2026.11.3`, `2026.11.1` and the
legacy `2026.7.1-2` build embed local media in Telegram rich message blocks
while preserving attachment fallback.

## OpenClaw 2026.12.27

This port uses the same local media rules as 2026.12.21. It pins the six new
npm bundles and verifies each edit by reversing and replaying it in memory.
Enable `channels.telegram.richMessages`. Plain text, forced documents and
unsupported files keep their normal attachment path. Set
`OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` to disable local embedding.

Use the exact `openclaw@2026.12.27` npm package. Keep backups outside it.
Guest Mode modifies shared files. Test that kit on a separate clean copy.

```bash
npm run dry-run:12.27 -- --package-root /path/to/openclaw
npm run test:12.27 -- --package-root /path/to/openclaw
npm run apply:12.27 -- --package-root /path/to/openclaw --backup-dir /path/to/backups
npm run check:installed:12.27 -- --package-root /path/to/openclaw
```

Restore the backed-up files to their original paths under `dist/` to roll back.

## OpenClaw 2026.12.21

This port carries the 2026.12.15 edits over to the 2026.12.21 bundles without
changing their logic. Use the exact `openclaw@2026.12.21` npm package, enable
`channels.telegram.richMessages` and keep backups outside the package.

```bash
npm run dry-run:12.21 -- --package-root /path/to/openclaw
npm run apply:12.21 -- --package-root /path/to/openclaw --backup-dir /path/to/backups
npm run check:installed:12.21 -- --package-root /path/to/openclaw
```

The installer pins the six stock bundles of this build by SHA-256 and
recognizes an installed patch the same way as on 2026.12.15. Restore the
backed-up `dist/` files to roll back. The notes in the 2026.12.15 section on
file access, size limits, text modes, the 20-item media budget and
`OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` apply unchanged.

Dry-run, apply, the installed check and a repeated apply were run on the
pristine npm package. The gateway, live Telegram delivery and composition
with other kits were not tested. Do not assume compatibility with other
patches that change the same files.

## OpenClaw 2026.12.15

This port has had **static review only**. Use an isolated copy of the exact
`openclaw@2026.12.15` npm package, enable `channels.telegram.richMessages`
and keep backups outside the package. Do not assume compatibility with
other patches that change the same files. In particular, do not combine this
kit with Guest Mode for 2026.12.15: both patch Telegram send and delivery.

```bash
npm run dry-run:12.15 -- --package-root /path/to/openclaw
npm run apply:12.15 -- --package-root /path/to/openclaw --backup-dir /path/to/backups
npm run check:installed:12.15 -- --package-root /path/to/openclaw
```

The installer pins six stock bundles by SHA-256. To recognize an installed
patch it reverses the edits in memory, checks the stock hash and requires
an exact match after replay. Restore the backed-up `dist/` files to roll back.

Rich replies and direct sends use the existing file access policy and size
limits. Local photos, video and audio can be embedded; unsupported attachments
stay separate. Explicit HTML and plain text modes do not embed local files.
The rich media budget is 20 per message. Set
`OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` to disable local embedding.

## OpenClaw 2026.12.10

Start with the exact npm build and enable `channels.telegram.richMessages`.
The installer verifies the six target bundles before any writes. Keep the
backup outside the package. Run the checker before restarting the gateway.

```bash
npm run dry-run:12.10 -- --package-root /path/to/openclaw
npm run test:12.10 -- --package-root /path/to/openclaw
npm run apply:12.10 -- --package-root /path/to/openclaw --backup-dir /path/to/backups
npm run check:installed:12.10 -- --package-root /path/to/openclaw
```

Replies use OpenClaw's configured media access, local roots and byte limit.
Direct sends keep the caller's media permissions and file reader. A mixed
message embeds supported local media and sends the remaining attachments
separately. Set `OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` to disable embedding.

This version works alongside [Threaded Mode v2026.12.10-1](https://github.com/aspalagin/openclaw-threaded-mode-hotfix/releases/tag/v2026.12.10-1).
The older instructions for combining kits apply only to the versions they list.

## OpenClaw 2026.12.3

This build remains unsupported. The installer stops at the version check before
writing any files.

## OpenClaw 2026.11.3

Use the `:11.3` commands for an installed `openclaw@2026.11.3` package:

```bash
npm run dry-run:11.3 -- --package-root /usr/lib/node_modules/openclaw
npm run apply:11.3 -- --package-root /usr/lib/node_modules/openclaw --backup-dir /var/backups/openclaw-rich-media
npm run check:installed:11.3 -- --package-root /usr/lib/node_modules/openclaw
npm run test:11.3 -- --package-root /usr/lib/node_modules/openclaw
```

This port preserves the rich-media behavior, backups, allowed roots and
idempotence described below. Its entry points accept exactly 2026.11.3;
the `:11.1` commands still accept exactly 2026.11.1. When combining the kits on
11.3, apply rich media, threaded mode, then Guest Mode **1.5.4 or later**, and
run all three checkers before restarting the gateway.

## OpenClaw 2026.11.1

```bash
git clone https://github.com/aspalagin/openclaw-telegram-rich-media-hotfix.git
cd openclaw-telegram-rich-media-hotfix
npm run check:syntax
npm run dry-run:11.1 -- --package-root /usr/lib/node_modules/openclaw
npm run apply:11.1 -- --package-root /usr/lib/node_modules/openclaw --backup-dir /var/backups/openclaw-rich-media
npm run check:installed:11.1 -- --package-root /usr/lib/node_modules/openclaw
npm run test:11.1 -- --package-root /usr/lib/node_modules/openclaw
```

Enable `channels.telegram.richMessages`. HTML/Markdown local paths and local
attachments are loaded through OpenClaw's existing media loader and allowed
roots, then inserted as `InputFile` objects into rich photo/video/audio blocks.
The port handles text sends, replies and `sendPayload`; it retains unconsumed
attachments, `forceDocument`, voice/video-note behavior and the
`OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` kill switch. It keeps the media limit at
20 per rich message. Registry references use random UUIDs so another message
cannot guess a pending attachment ID. A failed embedded-media send retries once without local
media blocks when visible blocks remain, then releases the temporary registry.

The old sanitizer and generic chunking patches are not reapplied: OpenClaw
2026.11.1 already has rich-aware handling. This port uses its block model;
it does not restore the legacy `rich_message.html`/`rich_message.media` layout
or extend the configured media roots.

Only `openclaw@2026.11.1` is accepted. All six target bundles are located by
unique code signatures, planned and syntax-checked before any write. Originals
are backed up together; a failed write restores files already replaced.
The default backup directory is `./openclaw-hotfix-backups/`;
`OPENCLAW_PACKAGE_ROOT` and `OPENCLAW_HOTFIX_BACKUP_DIR` are supported.
Dry-run and check write nothing. Tests use disposable copies and mocked media
and Telegram transports, with no live messages. CI uses Node.js 26.

When combining this port with [Telegram Guest Mode](https://github.com/aspalagin/openclaw-telegram-guest-mode),
use guest kit **1.5.1 or later** and apply rich media first, threaded mode (if used)
next, and guest mode last. If guest mode was applied earlier, re-run its apply
command after rich media and before restarting. From the guest kit directory:

```bash
node apply-guest-mode.mjs --package-root /usr/lib/node_modules/openclaw --backup-dir /var/backups/openclaw-guest
node check-guest-mode.mjs --package-root /usr/lib/node_modules/openclaw
```

Keep `--with-ultrafast` on both guest commands if that option is in use, and
run the rich-media and threaded-mode checkers again after the guest apply.

Restart the gateway from an external shell after applying. To roll back,
restore the printed backup's `dist/` files to the same package and restart.
Run the version-specific commands above: the unsuffixed commands and the
legacy scripts below still target `2026.7.1-2`.

| OpenClaw version | Verification |
| --- | --- |
| `2026.12.21` | Exact hashes; checker rejects vanilla, non-writing dry-run, apply/check and repeated application on the pristine npm artifact, also in CI. Runtime behavior and composition with other kits are unverified. |
| `2026.12.15` | Static review only. Installation, runtime behavior and composition with other kits are unverified. |
| `2026.12.10` | Exact hashes, CLI and offline tests for media access, retry, cleanup, mixed delivery and repeated application. |
| `2026.11.3` | Same pristine-artifact guards and offline behavior checks; composition checked with Threaded Mode and Guest Mode 1.5.4. |
| `2026.11.1` | Pristine npm artifact: non-writing dry-run, checker rejects vanilla, apply/check, idempotence, version/drift guards, offline media and retry tests. |
| `2026.7.1-2` | Original scripts and CI job retained unchanged. |
| Other versions | Refused; require a new version-specific review. |

## Legacy OpenClaw 2026.7.1-2

Portable hotfix layer for **OpenClaw `2026.7.1-2`** that makes Telegram *rich messages*
(Bot API 10.1+) carry media **inside** the message instead of sending photos as
separate attachments:

- HTTP(S) images/videos/audio authored as HTML (`<figure><img src="https://…"/></figure>`,
  `<tg-slideshow>`, `<tg-collage>`) or Markdown (`![alt](https://…)`) survive the outbound
  pipeline and render as native rich blocks.
- **Local files** (`<img src="/abs/path.png">`, `![alt](/abs/path.png "caption")`, `MEDIA:` directives,
  `message` tool attachments) are uploaded through `InputRichMessage.media`
  (Bot API 10.2, `tg://photo|video|audio?id=` links, grammY `attach://` multipart) and embedded in place;
  attachments are appended as `<figure>` blocks after the text.
- Long rich messages with HTML media blocks are no longer split by the generic 4096-char markdown
  chunker (which cut galleries in half); the Telegram send module does HTML-aware splitting instead.

This repository is an operator patch, not an upstream OpenClaw release. It patches built
`dist/*.js` bundles of an installed OpenClaw package — review it before running on a production host.
Upstream context: the first fix (conditional plain-text sanitizer for rich accounts) was fixed in
OpenClaw `main` after `2026.7.1-2` (issue #122443); local media embedding and rich-aware chunking are
not in upstream as of August 2026.

## Support matrix

| OpenClaw version | Status | Verification |
| --- | --- | --- |
| `2026.7.1-2` from npm | Supported | CI: syntax checks, non-writing dry run, application to a disposable npm install, checker, idempotent re-apply |
| Any other version | Unsupported | Anchors are version-specific; do not apply without review |

Node.js 20 or later. Telegram side: `channels.telegram.richMessages: true`; a Bot API server ≥ 10.2
(cloud API or a local `telegram-bot-api` build) for local-file embedding.

## Usage

```bash
git clone https://github.com/aspalagin/openclaw-telegram-rich-media-hotfix.git
cd openclaw-telegram-rich-media-hotfix
npm run check:syntax
OPENCLAW_PACKAGE_ROOT=/usr/lib/node_modules/openclaw npm run dry-run      # prints what would change
OPENCLAW_PACKAGE_ROOT=/usr/lib/node_modules/openclaw npm run apply        # backups go to ~/openclaw-backups/…
OPENCLAW_PACKAGE_ROOT=/usr/lib/node_modules/openclaw npm run check:installed
```

Then restart the gateway (`openclaw gateway restart`) — running Node processes keep the old bundles.
Re-run `apply` after any in-place reinstall of the same version (it is idempotent); on an upgrade,
re-verify anchors before trusting it.

Kill-switch for local-file embedding without re-applying: `OPENCLAW_TELEGRAM_RICH_LOCAL_MEDIA=0` in the
gateway environment. `forceDocument`/`asDocument` sends are never embedded.

## What the agent has to write

```html
<tg-slideshow><img src="https://…/1.jpg"/><img src="/abs/workspace/2.png"/><figcaption>Gallery</figcaption></tg-slideshow>

<figure><img src="/abs/workspace/chart.png"/><figcaption>Local file, uploaded inline</figcaption></figure>
```

Markdown images (`![alt](url "caption")`) work too. Local paths must be inside the roots OpenClaw already
allows for attachments (agent workspace / configured local roots). Not embedded (kept as separate
attachments): GIF animations, documents, video notes, remote attachment URLs passed as `mediaUrls`
(author them as `<img src="https://…">` in the text instead).

## Patches

| Id | Bundle | Change |
| --- | --- | --- |
| `telegram-rich-keep-html-media-deliver` | `deliver-*.js` | pass `cfg`/`accountId` into `outbound.sanitizeText` |
| `telegram-rich-keep-html-media` | `outbound-adapter-*.js` (telegram) | rich accounts skip `sanitizeForPlainText` (mirrors upstream) |
| `telegram-rich-local-media-patterns` | `sent-message-cache-*.js` | accept `src="tg://(photo|video|audio|document)?id=…"` in rich HTML validators |
| `telegram-rich-local-media-send` | `send-*.js` (telegram) | `resolveTelegramRichLocalMedia` helper, `rich_message.media` per chunk, retry without media on failure, text path integration |
| `telegram-rich-local-media-delivery` | `delivery-*.js` (telegram) | reply path: embed local media before chunking, remaining media via legacy path |
| `telegram-rich-local-media-adapter` | `outbound-adapter-*.js` | `sendPayload`: text + local attachments in one rich message |
| `telegram-rich-local-media-core` | `deliver-*.js` | new adapter capability `preferPayloadForMedia` routes text+media payloads to `sendPayload` |
| `telegram-rich-local-media-prefer-payload` | `outbound-adapter-*.js` | Telegram opts in for rich accounts with local attachments |
| `telegram-rich-chunk-limit` | `outbound-adapter-*.js` | rich accounts: core chunk limit 32768 instead of 4096 |
| `telegram-rich-media-limit` | `send-*.js` (telegram) | `TELEGRAM_RICH_MEDIA_LIMIT` 50 → 20: Telegram silently drops everything from the 21st media on, so split instead |
| `telegram-rich-media-limit-groups` | `sent-message-cache-*.js` | `splitTelegramHtmlChunks` keeps `<tg-slideshow>`/`<tg-collage>` intact: a gallery that does not fit the media budget starts the next chunk |

See `HOTFIX_NOTES.md` for the investigation, verification method (Telethon `rich_message.blocks`) and limitations.

## License

MIT
