# Placeholder-replacement checklist — Silsila Worker 3

Two placeholders must be replaced before any production deploy. They fail
closed: until replaced, only generic area labels and the placeholder taali
sound pass validation, in both SQL and TypeScript.

## 1. Karachi area allowlist (`PLACEHOLDER_AREA`)

Head supplies the list (area labels only, never exact addresses).
Change every place:

- [ ] `migrations/20261230120000_create_silsila_mehfils.sql`
      `private.silsila_validate_layer` — the `not in (...)` list.
      If the migration has already been applied anywhere, do NOT edit it
      (checksum mismatch); write a new migration that replaces the function.
- [ ] `src/data/constants.ts` — `AREA_LABELS`.
- [ ] Any UI area picker (Worker 1/2) — must offer exactly the same labels.
- [ ] `verification/access-matrix.mjs` — set `SILSILA_TEST_AREA` to a real
      label from the list when running (default `Other` still passes).

Decide and record:
- [ ] Keep `Karachi se bahar` / `Other`? (Worker 3 recommendation: yes.)
- [ ] Exact spelling/casing of each label — SQL comparison is exact after trim.

## 2. Taali sound name (`PLACEHOLDER_TAALI_SOUND`)

Head / shared types supply the exact string.
Change every place:

- [ ] `migrations/20261230120000_create_silsila_mehfils.sql`
      `private.silsila_validate_layer` — `when 'taali' then array[...]`.
      Same applied-migration rule: new migration, don't edit an applied file.
- [ ] `src/data/constants.ts` — `PLACEHOLDER_TAALI_SOUND` value and
      `SOUNDS_BY_ROLE.taali` (rename the constant once real).
- [ ] `src/data/validation.test.ts` — imports the constant, so it follows
      automatically; update the import name if the constant is renamed.
- [ ] Recording/playback code (Worker 1/2) — events it produces must use
      the same string, or every taali layer fails server validation.
- [ ] `verification/access-matrix.mjs` — set `SILSILA_TAALI_SOUND` when running.

## Verify no placeholder survives

- [ ] `grep -RIn "PLACEHOLDER" amplify.jsonc migrations src` returns nothing
      (except this checklist / historical notes, which don't ship).
- [ ] Client validation tests pass with a real area label and real taali sound.
- [ ] Access matrix passes against preview with `SILSILA_TEST_AREA` and
      `SILSILA_TAALI_SOUND` set to the real values, including a full
      dholak -> harmonium -> taali completion.
- [ ] A taali layer recorded by the real UI (not the script) is accepted.
      Phone/camera/ears: UNVERIFIED until Bjli tests on a real device.
- [ ] Screenshot/log evidence of the grep + matrix run kept with the
      proof pack (see pre-production checklist).
