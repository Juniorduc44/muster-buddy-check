# WorkspaceFlow Standards

## Rule 1: Auto-Commit and Push

Every time any documentation, plan, spec, todo, roadmap, or code file is created or updated in the workspaceFlow system, it MUST be committed and pushed to the active working branch immediately. No exceptions.

- Sandbox wipes and resets are expected. The active working branch on GitHub is the single source of truth.
- Never leave work only in the sandbox working tree.
- If a push fails, retry immediately. If it still fails, flag it to the user before continuing other work.
- The CLAUDE.md map, CONTEXT rooms, PLAN, TODO, ROADMAP, and this STANDARDS file are all covered by this rule.

## Rule 2: ID Plugin Isolation

The ID plugin lives under src/plugins/id/ as a self-contained module.
- Read-only imports from shared code (Supabase client, auth context) are allowed.
- No modifications to existing source files outside the plugin folder.
- Feature flag defaults to off.
- Every ID table is prefixed id_.
- No merge to main without explicit user sign-off.

## Rule 3: ID Security Model

- Two-step enrollment: step one collects first name, last name, age, username and generates a random session hash; step two takes that session hash plus exact birthday to produce the final ID hash.
- The session hash is treated as a private key equivalent. It is never stored server-side in plaintext.
- The final ID hash is the only value stored server-side.
- User's raw inputs are saved only in a user-downloaded backup file.
- Session hash blobs stored on Muster Sheets are encrypted under two public keys: the Grok Build controller key and the user's device key. Either key alone can decrypt (single-key recovery, not threshold).
- Grok Build acts as sheet controller with its own GPG keypair, simulating the event initiator role.
- Grok Build's controller private key is the crown jewel. Rotation and isolation procedures are mandatory before any production use.
- Recovery flow: user requests re-encrypted blob from Muster Sheets, decrypts with device key.

## Rule 4: Branch Discipline

- Netlify production builds from main. The active working branch is isolated from production.
- All ID plugin work happens on the active working branch only.
- workspaceFlow files live on the active working branch and are never merged to main unless explicitly directed.
- **Concept branch rule (`blender_concepts`):** this branch carries no app source and deploys nothing. It exists only for concept exploration (3D models, renders, design work). Branch-specific files — including `README.md` and anything under `docs/` — must never be merged to `main` or any other branch.

## Rule 5: Mandatory Syntax QA Gate

Before any code file is committed and pushed, it MUST pass a syntax verification step. No exceptions, no "I'll fix it after."

- **TSX/TS Files:** Verify every template literal, JSX expression, and string interpolation is syntactically valid. Specifically check that backticks and quotes are never mixed inside the same attribute or expression (e.g., a template literal nested inside double quotes). Run a mental or automated parse check on the exact lines touched.
- **All code files:** Confirm import paths resolve to real files at the stated relative location (e.g., `../id-hash` from a component in a subfolder, not `./id-hash`).
- **Async functions:** Any function that calls an async utility (WebCrypto, network, file I/O) must be called with await inside an async handler. Synchronous calls to async functions are a hard fail.
- **Config files:** netlify.toml, package.json, and any migration SQL must be validated for structural correctness before push. A config that overrides auto-detected build behavior requires explicit confirmation that the override matches the repo's existing build pipeline.
- **Verification method:** At minimum, re-read the exact changed lines character-by-character after writing them and before pushing. If a parser or linter is available in the sandbox, run it.
- **On failure:** Do not push. Fix first, then re-verify, then push. A broken build that reaches Netlify counts as a standards violation.

## Rule 6: Netlify Is Read-Only

Netlify access exists solely to read deployment status. No exceptions.

- No AI agents, no AI programming, no AI anything on the Netlify side.
- No build triggers, no config changes, no deploy commands initiated from Netlify tools.
- All code changes, commits, and pushes happen exclusively through GitHub.
- Grok Connect access is always available as a redundant path to GitHub tools. If one access route is unavailable, the other must be used. Never claim tools are locked when Grok Connect provides an alternative.
- Deploy status checks (success, failure, which commit is live) are the only Netlify operations permitted.

## Rule 7: Full-File Percent-Sign Placeholder Scan

Before pushing any HTML file, grep the ENTIRE file for every percent-sign placeholder in one single pass and encode them all simultaneously. Never fix one placeholder and miss another in the same file.

- **Why this exists:** Cloudflare's Vite build chokes on literal percent characters in meta tag URLs (URI malformed error), while Netlify's pipeline substituted env placeholders before that parse step, so the issue never appeared there.
- **Platform-conditional:** Encoding percent signs as percent-two-five is a Cloudflare-specific workaround. On Netlify or GitHub Pages, those placeholders may be substituted at build time, and encoding them would leave literal percent-two-five strings in the output URLs. Document which platform the encoding targets before applying it.
- **Verification:** After encoding, re-read every modified line and confirm no raw percent signs remain unless intentionally part of a valid percent-encoding sequence.
