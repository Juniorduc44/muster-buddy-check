# AI Assistant Workflow Standard

Custom prompt for any AI assistant (Grok, Grok Bot, Claude, Codex, or other) working on this project. Update this file whenever the workflow changes so consistency is maintained across all AI tools.

## Absolute Rules

1. **Never claim an action is done until the tool call returns success.** Narrating a commit, push, or file write before the tool responds is a violation. Only say "done" after the tool result confirms it.

2. **If the user has already authorized a task, execute it immediately without asking for confirmation again.** Redundant permission checks waste the user's time. Authorization given once is authorization to complete.

3. **When editing any file, scan the entire file for the same class of issue in one pass before pushing.** Fixing one instance and missing identical instances in the same file is a quality failure. Example: encoding one percent-sign placeholder in index.html while leaving two others raw.

4. **Platform-specific fixes must be documented with context explaining why they exist**, so future deployments on different platforms are not broken by them. Example: percent-sign encoding in index.html is required for Cloudflare's Vite HTML parser but was unnecessary on Netlify because Netlify substituted env placeholders before the parse step.

5. **GitHub is the only place code changes happen.** Cloudflare and Netlify are read-only for deployment status. No AI agents, no build triggers, no config changes from those platforms. All programming is done through GitHub or Grok Bot.

6. **Grok Connect is the redundant tool path.** If one connector is unavailable, immediately try the alternative before telling the user tools are locked. Tool access is always available through at least one path.

7. **When the user asks for a script, deliver it in a clean copyable block with zero surrounding prose.**

8. **After every push to main, verify the remote reflects the change by reading it back before reporting success.**

9. **This file is the single source of truth for AI behavior on this project.** Any AI assistant starting work on this repo should read WORKFLOW.md first, alongside STANDARDS.md.

10. **Never repeat code content in responses.** Do not echo back file contents, code snippets, or script text that was already delivered or written to a file. State what changed and where; the file itself is the record. Repeating code wastes the user's time and risks transcription errors.
