# Silsila — Karachi ki Chain Mehfil

*One mohalla starts the taal. The city answers.*

Play a dholak, harmonium or taali layer with your hands or by tapping over a
keherwa cycle (90 BPM), send the link, and the next person adds the missing
role. After three layers, a guided tihai lands on sam and the mehfil plays
back travelling across Karachi — Saddar, Lyari, North Nazimabad, wherever
your people are. No login. Camera frames stay on your device. Area labels
only, never exact location.

Built for the AWS Amplify Your Ideas hackathon, Personal Expression category.

## Run locally

```bash
npm install
npm run dev        # local app, mock backend persisted in localStorage
npm run build      # typecheck + production build
npm test           # Vitest suite (tests/)
npm run test:node  # Worker 2/3 node:test suites
```

Local mode uses Worker 3's mock client with the same interface and rules as
the Amplify backend (`amplify.jsonc`, `migrations/`). Cloud mode swaps in
`createSilsilaClient` after AWS activation.

## Structure

- `src/app`, `src/ui` — screens, taal ring, route map (Worker 1)
- `src/audio`, `src/input` — synthesized sounds, theka clock, gestures (Worker 2)
- `src/data` — backend client, mock, validation (Worker 3)
- `src/integration/realAdapters.ts` — Head integration boundary
- `tests/` — QA suite (Worker 4) + local chain flow smoke
- `docs/` — article draft, demo script, QA checklist

## Rules of the mehfil

Keherwa, 8 matras: Dha Ge Na Ti | Na Ka Dhi Na. 90 BPM, two cycles after a
4-beat count-in, quantized to the half matra with raw timing kept. Any area
may answer any area; the same player cannot add two layers in a row; earlier
layers are locked. Links are unlisted and the creator can delete.

MIT licence — see LICENSE. Credits — see CREDITS.md.
