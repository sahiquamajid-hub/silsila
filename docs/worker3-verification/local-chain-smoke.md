# Local chain smoke scenario — Worker 3 (mock, no AWS)

Verify integration in minutes. Automated twin:
`src/data/chain-smoke.test.ts` (runs in the test suite, same steps,
same expected results). Manual version below for the real UI.

Setup: `const client = createMockSilsilaClient()` (persists locally).

1. **Create** — dholak layer (name, area label, events) + elder line.
   Expect: `ok:true`, `status:"collecting"`,
   `missingRoles:["harmonium","taali"]`, elder metadata present,
   warm `nextStep`, `creatorToken` returned once.
2. **Share link** — open `/m/<id>` (reload the page).
   Expect: same mehfil, 1 layer, missing roles named in the message.
3. **Second player adds** — `client.setPlayerSecret(generateToken())`
   (or a second browser profile), add harmonium with the current
   `version`. Expect: `ok:true`, version +1, one missing role left.
   Same-player retry without switching secret: `SAME_PLAYER` + warm
   message, recording kept.
4. **Third completes** — switch secret again, add taali.
   Expect: `status:"complete"`, 3 layers, `nextStep` points to
   playback/Capsule. A fourth add: `LAYER_TAKEN`.
5. **Example playback data** — `getMehfil(EXAMPLE_MEHFIL_ID)`.
   Expect: `isExample:true`, complete, areas
   Saddar → Lyari → North Nazimabad, events in every layer, labelled
   example message.
6. **Elder placeholder** — `getElderAudio(id)` on the created mehfil.
   Expect: `ok:true`, `contentType`, `audioBase64` decodable via
   `base64ToBlob`. State responses never embed the audio.
7. **Delete** — `deleteMehfil(id)` as creator.
   Expect: `status:"deleted"`; a later `getMehfil` returns generic
   `NOT_FOUND` with a warm next step (start your own / hear the example),
   never a raw code or dead end.

UNVERIFIED: this proves the local chain only. Real backend, second
device/network, and elder playback on real hardware await activation.
