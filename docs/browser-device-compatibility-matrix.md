# Silsila — Browser / Device Compatibility Matrix (Worker 4)

Status: matrix for Head (Pookie). Expected behaviour below is what
must be verified on the integrated build; nothing is a result yet.
**A device/browser not actually available is recorded as a GAP,
never a pass** — emulator/simulator results are labelled as such
and do not close a real-device row. Record exact device model, OS
and browser versions in the evidence log for every run; "Android
Chrome" without versions is not evidence.

## Matrix

| Platform | Camera mode | Audio unlock | Tap mode | Share link | Fallback if something fails |
|---|---|---|---|---|---|
| Android Chrome (mid-range, reference) | Permission prompt after value shown; hand tracking starts; denied → Tap offered equally | First tap/gesture unlocks audio; theka + bols audible, latency vs Head targets | Full loop, pads ≥48dp | Link opens chain; share sheet/copy works | Tap mode; copy-link if share sheet absent |
| Android Chrome (older phone / low RAM) | Model load may be slow/fail — must fail visibly to Tap, never hang or crash tab | Audio may crackle under load — record honestly, dense fixture check | Full loop even if camera impossible | Link opens; save completes on slow CPU | Tap-first presentation if Head decides; reduced animation |
| iPhone Safari | Permission behaviour and camera constraints verified on real device; in-app browsers (WhatsApp etc.) tested separately — links often open there | Audio unlock strictly on user gesture; silent-switch behaviour noted; elder voice plays in-flow | Full loop; no hover-dependent UI | Link opens from Messages/WhatsApp in-app browser and full Safari | "Open in Safari" guidance only if verified necessary, wording Head's |
| Desktop Chrome | Webcam permission; tracking with seated framing | Click unlock; keyboard bol mapping stated | Mouse + keyboard full loop | Link opens; copy works | Keyboard-only path (accessibility checklist) |
| Desktop Edge | As Chrome; verify no Edge-specific permission/share quirk | As Chrome | As Chrome | Share/copy verified, not assumed same as Chrome | Copy-link |
| Desktop Firefox | Camera permission + tracking performance verified separately — do not assume Chrome results transfer | Audio unlock + latency measured separately | Full loop | Link opens; copy works | Tap/keyboard; if tracking unusable, visible Tap offer |
| Slow network (any platform) | Model download progress/failure state clear; Tap usable before model arrives | Samples load progressively; no silent dead pads | Usable first, camera enhances later | Chain opens with loading state; save shows progress, offline error honest | Tap mode + retry; never silent data loss |
| In-app browsers (WhatsApp/Instagram/etc.) | Camera often blocked — detect and offer Tap without blaming user | Audio unlock verified per app where feasible | Full loop is the expectation | This is where family links actually travel — highest priority after reference device | Copy/open-in-browser guidance, wording Head's |

## Per-platform checks (each row, evidence each)

- [ ] Landing load + first sound vs Head performance targets
      (cold/warm), device/browser versions recorded.
- [ ] Camera: grant, deny, revoke mid-session, no camera present.
- [ ] Audio: unlock gesture, elder voice in-flow, theka/layer/
      tihai playback, muted visual cues.
- [ ] Tap: full loop, dense fixture, one-handed (phones).
- [ ] Share: create link, open fresh profile, add layer, complete
      chain, delete with token, unknown link.
- [ ] Urdu/Roman rendering + RTL + large text (wording checklist).
- [ ] Refresh/back/double-save behaviour (soak checks).

## Gaps register (fill honestly at run time)

| Platform | Available? | If not, gap + risk | Mitigation |
|---|---|---|---|
| Android mid-range | ? | Reference device — run cannot start without it | Head/user device |
| Android older/low RAM | ? | Elder/family reality untested | Borrowed device; throttled CPU is not a substitute, label it |
| iPhone Safari (real) | ? | Half the family may be iPhone; Safari audio/camera quirks unknown | Borrowed iPhone; simulator labelled, row stays GAP |
| Desktop Chrome/Edge/Firefox | ? | Judge may open on desktop | Any desktop; versions recorded |
| In-app browsers | ? | Link-open reality untested | Own phone apps with synthetic chain |

A GAP row in the final report is honest; a PASS without the device
is not. Article/README compatibility claims may name only
platforms actually run, with versions where it matters.

## Priority and evidence fields (audit 2026-12-30)

8 platform rows. Priority: high 4 (Android mid-range reference,
older/low-RAM Android because family phones are the reality,
iPhone Safari because audio/camera rules differ, WhatsApp
in-app browser because family links actually open there),
medium 2 (slow network, desktop Chrome for judges), low 2
(desktop Edge, desktop Firefox).

Every row records exact device model, OS version, browser
version, build ID, network, and result with evidence filename.
"Android Chrome" without versions is not evidence. Emulator or
simulator results are labelled and never close a real-device
row. A missing device is GAP, never pass. Compatibility claims
name only platforms actually run.

Current state: 8 rows, 0 run, 8 GAP.

## Device day-one order (audit 2026-12-30)

Compatibility 8 rows, performance 5 targets,
accessibility device checks 7, camera gestures, Tap
latency. Emulator is not evidence. Exact model, OS and
browser are required on every row. A missing device is
GAP, never pass.

Re-audit 2026-12-30: 8 platform rows, priority high 4,
medium 2, low 2. WhatsApp in-app browser high priority.
Run 0, GAP 8. Emulator/simulator labelled and never closes
a real-device row; missing device stays GAP, never pass.

Re-audit 2026-12-30: 8 platform rows, priority high
4, medium 2, low 2, run 0, GAP 8, WhatsApp in-app
browser high priority, emulator never closes a real
device row, missing device is GAP never pass.

Re-audit 2026-12-30: platform rows 8 (high 4, medium 2, low 2),
run 0, GAP 8, WhatsApp in-app high priority.
