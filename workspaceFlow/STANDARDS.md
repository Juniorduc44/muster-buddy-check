# WorkspaceFlow Standards

## Rule 1: Auto-Commit and Push

Every time any documentation, plan, spec, todo, roadmap, or code file is created or updated in the workspaceFlow system, it MUST be committed and pushed to the grok branch immediately. No exceptions.

- Sandbox wipes and resets are expected. The grok branch on GitHub is the single source of truth.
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

- Netlify production builds from main. The grok branch is isolated from production.
- All ID plugin work happens on grok only.
- workspaceFlow files live on grok and are never merged to main unless explicitly directed.
