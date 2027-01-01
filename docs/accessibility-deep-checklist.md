# Silsila — Accessibility Deep Checklist (Worker 4)

Status: checklist for Head (Pookie), expanding manual QA section H.
Every check has evidence and a fail condition. Nothing here has
been run against the real app; all rows UNVERIFIED until executed
on the integrated build with evidence in the evidence log.
Targets accepted by Head: tap targets ≥48×48dp, contrast WCAG AA,
beat cue no more than 3 flashes/second.

## 1. Sound off — the whole loop must still make sense

- [ ] Landing, example, coach, recording, review, share, tihai and
      capsule are understandable with device muted: every sound
      event has a visual counterpart (bol name shown as it plays,
      beat indicator moving through the 8 matras).
      Evidence: muted screen recording of full loop.
      Fail: any step where the only signal is audio (count-in,
      "your turn", tihai start, landing on sam).
- [ ] Elder voice line has transcript/caption where provided, and
      is labelled by speaker in text.
      Evidence: screenshot. Fail: voice plays with no text trace.
- [ ] Errors and confirmations are visual, never a beep alone.
      Evidence: muted recording of empty-layer and save states.
      Fail: state change detectable only by sound.

## 2. Sam/khali without colour

- [ ] Sam (matra 1) and khali (matra 5) differ by word label and
      shape/position, not colour alone; distinguishable in
      greyscale screenshot.
      Evidence: greyscale screenshots of coach and playback.
      Fail: removing colour removes the distinction.
- [ ] Beat position within the cycle is readable without colour
      (numbered or labelled matras, progress shape).
      Evidence: greyscale recording. Fail: position shown only by
      a coloured highlight.
- [ ] Role identity (dholak/harmonium/taali) is by name/icon shape,
      not colour alone, in chain view and capsule.
      Evidence: greyscale screenshot. Fail: colour-coded roles only.
- [ ] Text/background contrast readable in bright light on the
      reference phone (Head-accepted target: WCAG AA, 4.5:1 body text).
      Evidence: contrast values noted per screen. Fail: below
      target on any decision-point text.

## 3. Tap targets and one-handed use

- [ ] Every tappable control ≥ 48×48dp (Head-accepted target), including bol
      pads in Tap mode, with spacing that prevents neighbour hits
      during fast playing (dense taali fixture, live).
      Evidence: measured sizes + dense-play recording, missed/
      wrong hits counted. Fail: pads smaller than target, or
      wrong-pad hits in normal play.
- [ ] Full loop completable one-handed with thumb reach on a
      large phone: primary actions in lower half, no required
      top-corner taps mid-flow.
      Evidence: one-handed recording, each hand.
      Fail: any required two-handed or stretch-and-hold action.
- [ ] No action requires precise timing of a UI tap (musical
      timing is quantized; UI timing must not gate progress).
      Evidence: slow deliberate walkthrough. Fail: timeouts that
      discard a take or layer.
- [ ] Accidental taps are recoverable: redo/discard always
      available before save; destructive actions (delete) need
      deliberate confirmation.
      Evidence: recording. Fail: one stray tap destroys work.

## 4. Large text and zoom

- [ ] System font size at maximum: no clipped instructions,
      buttons, bol names, or names/areas; layout scrolls instead
      of truncating decision text.
      Evidence: screenshots at max font, each screen.
      Fail: any truncated action/consent/permission text.
- [ ] Pinch zoom (where browser allows) does not break coach or
      recording layout. Evidence: recording.
      Fail: controls unreachable when zoomed.
- [ ] Long synthetic name (cap length) and Urdu-script name render
      fully in chain view and capsule at large text.
      Evidence: screenshots with synthetic fixtures.
      Fail: overflow hides name/area or breaks layout.

## 5. Keyboard and screen reader

- [ ] Full loop keyboard-only on desktop: visible focus order
      follows flow order, focus always visible, no keyboard trap,
      bol pads operable by keys with the mapping stated on screen.
      Evidence: keyboard walkthrough recording + focus order list.
      Fail: any step mouse/touch-only, invisible focus, trap.
- [ ] Screen reader (TalkBack/VoiceOver) announces: screen purpose,
      mode choice, count-in start, recording state, layer saved,
      missing role, tihai start/landing, errors — without
      announcing every beat so fast it becomes noise (beat
      announcements, if any, are Head's design decision to verify,
      not assumed).
      Evidence: screen-reader recording/transcript per screen.
      Fail: unlabelled controls, state changes silent to reader,
      or announcement flood.
- [ ] All images/icons/map have text alternatives that carry the
      meaning (route playback described in words: areas in order).
      Evidence: alt-text list vs screens. Fail: meaning in image
      only.
- [ ] Headings/labels in Urdu/Roman are announced in the correct
      language where the platform supports it; mixed-direction
      text reads in correct order.
      Evidence: reader transcript with Urdu fixture.
      Fail: reversed/garbled name or instruction.

## 6. Reduced motion and flashing

- [ ] prefers-reduced-motion honoured: route/map animation,
      coach ghost-hand and transitions reduce to fades or static
      states; musical information (beat, sam/khali) still conveyed.
      Evidence: recording with setting on. Fail: animation
      unchanged, or information lost with animation.
- [ ] No flashing above safe thresholds on beat cues (Head-accepted target:
      nothing flashes more than 3 times/second; beat cue is a
      pulse, not a strobe).
      Evidence: recording frame check. Fail: strobe-like cue.
- [ ] Motion never required to understand state (recording,
      playing, saved each have static indicators too).
      Evidence: screenshots of each state. Fail: spinner-only or
      animation-only state.

## 7. Camera mode accessibility

- [ ] Camera denied/unavailable path (Tap) is presented as equal,
      not a lesser fallback, in wording and placement.
      Evidence: screenshots. Fail: Tap hidden, apologised for, or
      missing features.
- [ ] Gesture targets are forgiving: coach states which gesture,
      shows detection state, and a missed detection is visible
      (not silent), with Tap switch available mid-flow without
      losing the take.
      Evidence: recording incl. deliberate missed gesture.
      Fail: silent non-detection, or switching mode discards work.
- [ ] No requirement to hold phone and gesture simultaneously in
      a way that excludes one-handed or seated use; guidance says
      phone can rest on a surface.
      Evidence: wording screenshot + seated walkthrough.
      Fail: instructions assume standing/two hands.

## Reporting

Each row: PASS/FAIL with evidence filename in the evidence log;
fails filed as bugs with severity by loop impact (cannot complete
loop = blocker). A check that needs a real assistive-tech user
beyond desk testing is marked as such and waits for the recruiting
decision — desk results are never presented as user results.

## Check classification (audit 2026-12-30)

Targets verbatim: tap targets at least 48x48dp, contrast WCAG
AA (4.5:1 body text), beat cue no more than 3 flashes/second.
Also checked: sound-off loop, greyscale sam/khali, large text,
keyboard/screen-reader, reduced motion, one-handed use.

24 checks total, by primary need:
- Desk 4: contrast pairs from design values, greyscale design
  review, focus order list, flash-rate maths at 90 BPM.
- Build 8: sound-off loop, sam/khali cues, large text/zoom,
  reduced-motion behaviour on build screenshots/recordings.
- Device 7: tap targets and one-handed thumb reach, camera-mode
  seated/one-handed use, real-phone large text.
- Assistive-tech user 5: screen-reader loop, keyboard-only with
  real user, elder/low-vision reader checks.

A desk result is never an assistive-tech user result. No check
above has run on a build, device, or with an AT user yet.

Re-audit 2026-12-30: 24 checks, desk 4, build 8, device
7, assistive-tech user 5. Targets: tap at least 48x48dp,
contrast WCAG AA, beat cue no more than 3 flashes/second.
Desk result is never an assistive-tech result. No check
run on build, device, or assistive-tech user yet.

Re-audit 2026-12-30: 24 checks, desk 4, build 8,
device 7, assistive-tech user 5, targets tap 48x48dp,
contrast WCAG AA, beat cue at most 3 flashes per
second, none run on build, device, or AT user.

Re-audit 2026-12-30: checks 24 (desk 4, build 8, device 7, assistive-tech user 5),
run on build/device/assistive-tech user 0, targets tap >=48x48dp, contrast WCAG AA,
beat cue <=3 flashes per second.
