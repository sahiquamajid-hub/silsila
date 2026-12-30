# Silsila — Share-Link Journey Test Design (Worker 4)

Status: design for Head (Pookie). The share link is the product's
spine: a chain lives or dies in a family WhatsApp thread. Every
step: expected behaviour, evidence, fail condition. Cloud steps
are BLOCKED (cloud) until a deployed build exists; wording/desk
steps are runnable now. Own synthetic chains only for testing —
never a real family's link.

## 1. Creating and sending the link

- [ ] After save, share action offers native share sheet where
      available AND copy-link always (copy is the universal
      fallback, not a hidden long-press).
      Evidence: recording + clipboard contents pasted into log.
      Fail: share sheet only, or copied text is not exactly the
      working link (extra tracking text that breaks opening is a
      fail; accompanying message text is Head-decided: “Maine taal shuru ki
hai — suno aur apni layer jodo. Silsila, Karachi ki Chain
Mehfil:” then the link, no larger claim).
- [ ] Creator token is NOT in the shared link/text; delete
      capability is explained to creator separately.
      Evidence: copied text inspected. Fail: token in share text.
- [ ] Before sharing, wording states: anyone with the link can
      listen and add the missing layer; link can be forwarded;
      name/area visible to link holders; creator can delete.
      Evidence: screenshot (Urdu/Roman per wording checklist).
      Fail: wording implies link is private to named people.

## 2. Preview metadata (WhatsApp/in-app unfurl)

- [ ] Link preview shows generic Silsila title/image only — no
      player names, no area labels, no elder voice, no exact
      date/time, no chain contents.
      Evidence: WhatsApp preview screenshot with synthetic chain
      whose names/areas would be visible if leaked; page source
      meta tags listed. Fail: any participant data in preview or
      meta tags, including in image alt/og fields.
- [ ] Preview fetch (crawler) does not create a layer, consume
      the missing role, or alter chain state.
      Evidence: chain state before/after preview generated.
      Fail: preview changes state.
- [ ] Deleted/unknown link preview reveals nothing and does not
      confirm the chain ever existed.
      Evidence: preview screenshot after delete. Fail: stale
      preview with participant data after deletion (note platform
      caching honestly if observed — record, don't hide).

## 3. Opening in WhatsApp / in-app browser

- [ ] Link tapped inside WhatsApp opens chain in in-app browser:
      landing idea clear, existing layers playable, missing role
      obvious, Tap mode fully usable if camera blocked there.
      Evidence: recording on real phone, app + OS versions noted.
      Fail: blank page, forced app install, login wall, or dead
      end without Tap path.
- [ ] Audio unlock on first gesture inside in-app browser; elder
      voice plays in-flow; muted visual cues present.
      Evidence: recording with sound state noted.
      Fail: silent playback with no visual signal.
- [ ] "Open in browser" escape exists if in-app limits bite, and
      chain state survives the switch (same link, same missing
      role). Evidence: recording. Fail: switching loses chain.
- [ ] Same journey repeated: SMS/Messages link, email link,
      copied-into-browser link. Evidence per surface.
      Fail: any surface where link opens broken/truncated.

## 4. Adding a layer from the second phone

- [ ] Second phone (different device, fresh profile) adds missing
      role end-to-end: coach → record → review → save → chain
      updated; first phone reopening link sees new layer.
      Evidence: both recordings + timestamps. Fail: layer saved
      but invisible, duplicated, or overwrites earlier layer
      (earlier layers locked).
- [ ] Same-name consecutive add blocked with kind wording;
      different name on same phone allowed (Head decision).
      Evidence: recordings. Fail: block missing or device-based.
- [ ] Concurrent adds from two phones: first wins, second gets
      clear "chain updated / role already taken" and can listen.
      Evidence: simultaneous recordings. Fail: silent overwrite
      or cryptic error.
- [ ] Third layer completion triggers guided tihai for third
      player; route playback + Memory Capsule (date only, Head
      decision) reachable from same link afterwards.
      Evidence: recording. Fail: completion state unreachable or
      exact time shown.

## 5. Forwarding beyond the intended person

- [ ] Forwarded link behaviour matches wording: a third person
      with the link can listen/add — app never claims otherwise;
      creator delete remains the remedy and is explained.
      Evidence: wording screenshot + forwarded-open recording.
      Fail: any "only your family can see this" style claim.
- [ ] Elder voice consent wording covers forwarding reality
      (privacy abuse-case design §5).
      Evidence: consent screenshot. Fail: consent promises
      containment the link model doesn't provide.
- [ ] Link opened many times / by many people: no degradation
      beyond ordinary load, no state corruption (soak counts).
      Evidence: reopen counts from evidence log.
      Fail: state changes from mere opening.

## 6. Broken-link journeys

- [ ] Truncated link (copy cut short), mistyped character,
      deleted chain, never-existed ID: uniform, kind not-found
      in Urdu/Roman, path back to start own chain, no data leak.
      Evidence: screenshots. Fail: distinguishable errors, raw
      technical text, or other chain's data.
- [ ] Link opened offline: honest offline state, retry works,
      no half-added layer. Evidence: recording.
      Fail: silent failure or duplicate layer after retry.

## Reporting

Rows in evidence log with device/app versions; in-app browser
rows are GAP if no real phone/app available, never pass.
Preview-metadata or token-in-link fails are blockers to Head
before any real chain is shared.

## Counts (audit 2026-12-30)

Share wording verbatim: "Maine taal shuru ki hai — suno aur
apni layer jodo. Silsila, Karachi ki Chain Mehfil:" then the
link; no larger claim. 5 journey steps: open in WhatsApp
in-app browser; layer 1 plays on the second phone; missing
role pre-selected by default; same name blocked; incomplete
chain opened days later. Cloud: 5 of 5 end-to-end (live link
needed). Device/in-app browser: 2 (WhatsApp in-app open,
second-phone playback). None run yet.

Re-audit 2026-12-30: 5 journey steps, cloud 5 of 5
end-to-end, device/in-app browser 2, none run yet.
Share wording verbatim, no larger claim. Creator token
never in share text/link. Preview must not leak name,
area, elder voice, or exact time.

Re-audit 2026-12-30: 5 steps, cloud 5/5, device/
in-app browser 2, run 0, token never in link/text,
preview no name/area/voice/exact time.

Re-audit 2026-12-30: steps 5, cloud 5/5, run 0.
