# Silsila — No-Spend / Cost Guardrail Test Design (Worker 4)

Status: design for Head (Pookie). Rule from the product brief: no
paid AI service, new AWS Amplify free tier, and no cost number is
claimed without a bill/console record behind it. **No paid service
is assumed anywhere in this design.** Amplify's actual free-tier
limits, meters and alert mechanisms are NOT stated from memory —
they are verified from current official documentation and the
account console at activation (expected around 2027-01-03 to
2027-01-04 per Head), and only then written into this document.
Until activation every cloud row is BLOCKED (cloud).

## 1. What could spend money (inventory to verify at activation)

For each item: confirm whether it exists in the deployed
architecture at all, which meter counts it, what the free-tier
allowance is (official source + date checked), and what happens
when the allowance ends (throttle, stop, or bill — never assume).

- [ ] Hosting/bandwidth: page, JS bundle, hand-tracking model
      download per visitor. Model size × judge/tester traffic is
      likely the largest bandwidth item — measure, don't guess.
- [ ] Storage: chain records, elder voice files (only audio).
      Growth per chain measured from synthetic fixtures + one real
      chain when it exists.
- [ ] Requests/compute: save, add-layer, link-open, delete calls.
      Abuse case: a forwarded link opened by many people, or
      automated hammering of save/add endpoints.
- [ ] Data transfer out: elder voice playback per listener.
- [ ] Build/deploy minutes and preview environments, if metered.
- [ ] Logs/metrics retention, if enabled by default.
- [ ] Domain/DNS, if any custom domain is added (Head decision;
      default assumption: none).
- [ ] Anything a dependency phones home to that could be metered
      (fonts, model CDN, map tiles) — also a privacy row.

Evidence: inventory table with official-source link + date for
each limit, console screenshots of enabled services. Fail: any
enabled metered service not in the inventory, or any limit quoted
from memory/blog instead of official source.

## 2. Guardrails to set up before real traffic (Head/user actions,
Worker 4 verifies and records)

- [ ] Billing alert / budget alarm at a low threshold chosen by
      Head/user, plus a second at the free-tier boundary —
      mechanism per official docs at activation; test that the
      alert address actually receives a test notification.
- [ ] Usage dashboard checked on a schedule during testing and
      judging window; readings logged with dates (evidence log).
- [ ] Hard-stop behaviour understood in advance: if allowance
      ends mid-judging, does the app stop, throttle, or bill?
      Wording/plan for each outcome decided by Head before, not
      during, the incident.
- [ ] No paid add-on enabled by default left unexamined; every
      console toggle that can spend is listed with its state.
- [ ] Abuse throttling: save/add/delete endpoints rate-limited or
      size-capped (event cap, elder file cap per A7/A8 decisions)
      so one forwarded link cannot generate unbounded requests
      or storage. Verification is BLOCKED (cloud); request rates
      in testing stay ordinary, stopping at any limit response.

Evidence: alert configuration screenshots (amounts are Head/user's
private choice — record that alerts exist and were test-fired,
not necessarily the amounts, in shared docs), usage log.
Fail: no alert, alert to an unread inbox, or unknown hard-stop
behaviour.

## 3. Load sanity checks (own deployment, ordinary rates)

- [ ] Judge-window simulation: repeated landing + example +
      chain-open loads at ordinary human pace; record bandwidth
      per visit and requests per loop from console/network log.
- [ ] Storage per chain and per elder line measured; projection
      for proof-target scale (3 chains, 12–20 participants) and
      for a link forwarded widely (state the multiplier assumed).
- [ ] Dense/max fixtures saved repeatedly (soak counts) do not
      create unbounded records; duplicates rejected as designed.

Evidence: per-visit bytes/requests table, projection arithmetic
shown. Fail: projection exceeds free-tier allowance at expected
traffic with no Head decision recorded.

## 4. Article running-cost number — provenance rules

The article/README cost placeholder fills only from records:
- Source: actual bill or console cost report for the account,
  screenshotted/exported with date; free-tier credits shown
  separately from gross cost.
- Period: exact dates stated ("from X to Y"), never "per month"
  extrapolated from a few days without saying so.
- Scope: which services included; domain or anything paid
  outside the account either included or explicitly excluded.
- If total is zero: wording is "cost so far: $0 within free tier
  as of <date>, at <traffic level>" — not "free forever" and not
  a promise about judging-scale traffic.
- If no billing period has completed: placeholder stays, or the
  sentence is cut. A forecast is labelled a forecast with its
  assumptions, never presented as a measured cost.

Evidence: bill/console export filed with placeholder tracker row.
Fail: any cost number without source + period + scope.

## Reporting

Rows enter the evidence log at activation; before that they are
BLOCKED (cloud) and the cost placeholder stays open. A guardrail
found missing after real traffic starts is a blocker to Head
immediately, not a note for later.

## Counts (audit 2026-12-30)

User rule: no money spent anywhere on this project.
5 guardrails: billing alerts test-fired, free-tier meters
verified from official docs/console, hard-stop behaviour,
abuse throttling, running cost from the actual bill with
period and scope for the article. Blocked on activation:
all 5 until AWS activation and console access. Desk
preparation only today: all 5. Zero-cost wording bounded by
date, traffic and free-tier context, never "free forever".

Re-audit 2026-12-30: 5 guardrails, all 5 blocked on
activation, all 5 desk preparation only today.
Zero-cost wording bounded by date/traffic/free-tier
context, never "free forever."

Re-audit 2026-12-30: 5 guardrails, activation-blocked
5/5, desk preparation 5/5.

Re-audit 2026-12-30: guardrails 5, activation-blocked 5/5, desk
preparation 5/5.
