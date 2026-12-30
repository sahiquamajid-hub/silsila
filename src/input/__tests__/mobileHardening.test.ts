// Worker 2 build-11 supplement tests: mobile browser hardening paths.
// Synthetic/headless only; real-phone behaviour UNVERIFIED.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CAMERA_CONSTRAINT_LADDER,
  getCameraStream,
  mapCameraError,
} from "../cameraInput.ts";
import { LookaheadClock } from "../../audio/clock.ts";
import { pickRecorderMime, validateElderVoice } from "../../audio/elderVoice.ts";

test("camera error mapping: every failure offers Tap", () => {
  const cases: [string, string][] = [
    ["NotAllowedError", "denied"],
    ["NotFoundError", "no-camera"],
    ["OverconstrainedError", "no-camera"],
    ["NotReadableError", "busy"],
    ["TypeError", "insecure-context"],
    ["SomethingElse", "unknown"],
  ];
  for (const [name, kind] of cases) {
    const mapped = mapCameraError(Object.assign(new Error(name), { name }));
    assert.equal(mapped.kind, kind);
    assert.equal(mapped.offerTap, true);
  }
});

test("camera ladder degrades on constraint failure, stops on denial", async () => {
  let calls = 0;
  const stream = await getCameraStream(async () => {
    calls++;
    if (calls < 3)
      throw Object.assign(new Error("no"), { name: "OverconstrainedError" });
    return { id: "fake-stream" } as unknown as MediaStream;
  });
  assert.equal(calls, 3);
  assert.ok(stream);
  assert.equal(CAMERA_CONSTRAINT_LADDER.length, 3);

  let deniedCalls = 0;
  await assert.rejects(
    getCameraStream(async () => {
      deniedCalls++;
      throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
    }),
  );
  assert.equal(deniedCalls, 1); // no pointless retries after denial
});

test("clock drops missed time after backgrounding, no burst schedule", () => {
  const ctx = { currentTime: 100 };
  const scheduledAt: number[] = [];
  const clock = new LookaheadClock({
    context: ctx,
    onSchedule: (theka) => {
      for (const hit of theka) scheduledAt.push(hit.whenSec);
    },
    setTimer: () => 1,
    clearTimer: () => {},
  });
  clock.start(100.05, 0, undefined);
  const beforeBackground = scheduledAt.length;
  assert.ok(beforeBackground > 0);
  // Phone locked for 30 seconds; timer wakes late.
  ctx.currentTime = 130.05;
  clock.tick();
  const afterReturn = scheduledAt.slice(beforeBackground);
  assert.ok(clock.lastDroppedSec > 29);
  assert.ok(afterReturn.every((t) => t >= 130.05 - 0.01));
  assert.ok(afterReturn.length <= 2); // one lookahead window, not 30 s of hits
  clock.stop();
});

test("elder mime fallback walks candidates, tolerates throwing browsers", () => {
  assert.equal(
    pickRecorderMime((m) => m === "audio/mp4"),
    "audio/mp4", // iOS Safari shape
  );
  assert.equal(
    pickRecorderMime((m) => m.startsWith("audio/webm")),
    "audio/webm;codecs=opus", // Chrome/Android shape
  );
  assert.equal(pickRecorderMime(() => false), null);
  assert.equal(
    pickRecorderMime((m) => {
      if (m.includes("webm")) throw new Error("nope");
      return m === "audio/ogg";
    }),
    "audio/ogg",
  );
  // Whatever each browser produces must pass validation.
  for (const mime of ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"]) {
    assert.equal(
      validateElderVoice({ durationSec: 6, mimeType: mime, sizeBytes: 1000 }).ok,
      true,
      mime,
    );
  }
});
