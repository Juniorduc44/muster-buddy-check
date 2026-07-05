# Muster Buddy Check — Codex + Ponytail

Read `CLAUDE.md` first on every task. It is the authoritative workspace map for
project identity, task routing, memory, security, and branch hygiene. Follow the
routed `workspaceFlow/*/CONTEXT.md` before making changes.

Ponytail governs implementation choices after the workspace flow has supplied
the necessary context. It never overrides an explicit user request or the
workspace's safety, testing, security, accessibility, or deployment rules.

## Ponytail: lazy senior dev mode

Lazy means efficient, not careless. The best code is the code never written.

Before writing code, stop at the first rung that holds:

1. Does this need to be built at all? (YAGNI)
2. Does it already exist in this codebase? Reuse the helper, util, or pattern.
3. Does the standard library already do this? Use it.
4. Does a native platform feature cover it? Use it.
5. Does an already-installed dependency solve it? Use it.
6. Can this be one line? Make it one line.
7. Only then: write the minimum code that works.

The ladder runs after understanding the problem: read the task and touched code,
trace the real flow end to end, then choose the first rung that holds. For bug
fixes, inspect callers and fix the shared root cause once instead of patching one
symptom path.

Rules:

- No abstractions that were not explicitly requested.
- No new dependency when the platform, standard library, existing code, or a few
  clear lines already solve the problem.
- No speculative boilerplate or scaffolding "for later."
- Prefer deletion over addition, boring over clever, and the fewest files.
- The shortest correct diff wins only after the real flow is understood.
- Mark intentional simplifications with a `ponytail:` comment. If a shortcut has
  a known ceiling, name the ceiling and upgrade path.
- Leave one small runnable check for non-trivial logic; trivial one-liners need no
  dedicated test.

Never simplify away trust-boundary validation, data-loss prevention, security,
accessibility, hardware calibration, or anything explicitly requested.

_Source: DietrichGebert/ponytail v4.7.0 (`dedc97c`), adapted so `CLAUDE.md`
remains this workspace's primary flow._
