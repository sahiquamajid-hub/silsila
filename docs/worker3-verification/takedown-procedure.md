# Manual takedown procedure — Silsila (Head only, post-activation)

Creator delete is the user path. Beyond that, takedown is a Head action
directly on the database. No public endpoint, nothing that bills.
UNVERIFIED until activation: exact console/SQL access route for the
Gen 3 backend must be confirmed then; the SQL below matches the
delivered schema (`private.mehfils`, `private.layers`).

## When
A complaint about a specific mehfil link (abusive name/area/elder audio),
or a junk layer blocking a family mehfil where creator delete is not
possible (creator lost token/device).

## Procedure
1. Record: complaint, mehfil UUID from the link, date/time, who approved
   (Bjli/Head). Never act on an unnamed request alone.
2. Inspect before acting (read-only): confirm the mehfil exists, is not
   the example, and see layer names/areas/elder presence.
   ```sql
   select id, status, is_example, elder_audio is not null as has_elder
   from private.mehfils where id = '<uuid>';
   select position, role, player_name, area_label
   from private.layers where mehfil_id = '<uuid>' order by position;
   ```
3. Takedown = same end-state as creator delete (soft-delete + wipe
   elder audio). Do not hard-delete rows; status flip keeps an audit
   trail and every RPC already treats `deleted` as generic `NOT_FOUND`.
   ```sql
   update private.mehfils
   set status = 'deleted', elder_audio = null,
       elder_content_type = null, elder_duration_ms = null,
       elder_bytes = null, deleted_at = now(),
       version = version + 1, updated_at = now()
   where id = '<uuid>' and not is_example;
   ```
   Column names match the delivered migration; re-confirm against the
   applied schema before running.
4. Verify: open the link — generic "Mehfil nahi mili" warm message;
   `get_elder_audio` returns `NOT_FOUND`. Screenshot for the record.
5. Reply to the complainant: mehfil removed, link no longer works.
   Do not share creator/player details (none are known anyway).
6. Log the action with the proof pack. If takedowns become frequent,
   that is a product decision for Head/Bjli — not a silent new endpoint.

## Never
- Never takedown the example mehfil (`is_example` guard above).
- Never edit layer content in place to "fix" a name — delete or leave.
- Never expose a takedown API, admin key, or service credential to the
  frontend or through chat.
