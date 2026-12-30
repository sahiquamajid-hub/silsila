# Licence Comparison — MIT vs Apache-2.0 (Worker 4, for Head/user decision)

Status: comparison only. **Final choice is Head/user's; Worker 4 does
not decide.** Both are OSI-approved, permissive licences and either
satisfies a "public repo with OSI-approved licence" requirement.
This is a plain-language summary, not legal advice.

| Aspect | MIT | Apache-2.0 |
|---|---|---|
| Length / readability | Very short (~170 words); anyone can read it in a minute | Long legal text; standard but heavy |
| What others may do | Use, copy, modify, merge, publish, distribute, sublicense, sell | Same, with an explicit copyright licence grant |
| Conditions | Keep the copyright + permission notice in copies | Keep licence + notices; mark changed files; include NOTICE file contents if present |
| Patent grant | Silent — no explicit patent licence | Explicit patent licence from contributors; if a user sues over patents in the work, their patent licence terminates |
| Trademark | Silent | Explicitly no trademark rights granted |
| Warranty / liability | "As is", no warranty, liability limited | Same, spelled out in more detail |
| Contribution terms | Silent | Contributions are under Apache-2.0 unless stated otherwise |
| Compatibility | Can be included in almost anything, incl. GPL projects | Compatible with GPLv3, not GPLv2 |
| Common in | Small JS/web projects, demos, hackathon entries | Larger projects, anything with patent-sensitive contributors, Apache/Google ecosystems |

## How the choice plays out for Silsila

- **If simplicity wins:** MIT. One short file, zero friction for anyone
  remixing the mehfil, typical for a competition demo repo.
- **If explicit patent protection matters** (e.g. contributors want the
  patent grant/retaliation clause): Apache-2.0, at the cost of a longer
  licence file and NOTICE/changed-file obligations for redistributors.
- Neither licence restricts commercial use, and neither requires
  derivatives to stay open source. If the user wants copyleft instead,
  that is a different conversation (e.g. GPL) — say the word and
  Worker 4 will compare those too.
- Asset licences in CREDITS.md are separate: the repo licence covers
  the code; each sound/art asset keeps its own licence, which must
  allow redistribution in a public repo.

## Once chosen

1. Head adds the full licence text as `LICENSE` in the repo root
   (exact text from opensource.org / choosealicense.com, with the
   copyright holder name the user wants).
2. README licence line filled in (see README-draft.md placeholder).
3. Competition checklist box ticked only after the public repo shows it.

## State counts (audit 2026-12-30)

2 licence options compared, MIT and Apache-2.0. Decision
closed: MIT. The LICENSE file is added by Head at
integration. Asset licences stay separate in CREDITS and
are never merged with the code licence: 13 asset rows with
unknown-yet placeholders, 18 empty cells made explicit.

Re-audit 2026-12-30: 2 options compared, MIT locked,
LICENSE added by Head at integration, asset licences
separate in CREDITS, 13 asset rows unknown placeholder,
18 explicit unknown cells.

Re-audit 2026-12-30: 2 options compared, decision
closed MIT, LICENSE added by Head at integration, asset
licences separate, 13 asset rows unknown placeholder.
