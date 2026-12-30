// Worker 2 build-20 tests: local resilience data model.
// Drop connection at every step; nothing recorded lost, no duplicates.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  appendOutcome,
  createDraft,
  DRAFT_EXPIRY_MS,
  isDraftExpired,
  RETRY_POLICY,
  transitionDraft,
  validateDraft,
  type LayerDraft,
} from "../draftResilience.ts";
import { EXAMPLE_MEHFIL } from "../exampleMehfil.ts";

function sampleDraft(nowMs = 1_000_000): LayerDraft {
  const layer = EXAMPLE_MEHFIL.layers[0];
  return createDraft(
    "mehfil-123",
    {
      role: layer.role,
      playerName: layer.playerName,
      areaLabel: layer.areaLabel,
      events: layer.events,
    },
    {
      mimeType: "audio/webm;codecs=opus",
      durationMs: 8000,
      sizeBytes: 120_000,
      localKey: "elder-local-1",
    },
    nowMs,
    "idem-key-abc",
  );
}

test("draft saved before upload; cleared only on confirm or explicit delete", () => {
  const draft = sampleDraft();
  assert.equal(draft.status, "draft-saved");
  // Network drop during upload returns to draft-saved, never deleted.
  const uploading = transitionDraft(draft, "uploading", draft.updatedAtMs + 1);
  const dropped = transitionDraft(uploading, "draft-saved", draft.updatedAtMs + 2);
  assert.equal(dropped.payload.events.length, draft.payload.events.length);
  assert.equal(dropped.elder?.localKey, "elder-local-1");
  // Illegal transitions throw (no silent clearing).
  assert.throws(() => transitionDraft(draft, "confirmed", 0));
  assert.throws(() =>
    transitionDraft(
      transitionDraft(uploading, "confirmed", 0),
      "uploading",
      0,
    ),
  );
  // Explicit delete always available from draft states.
  assert.equal(transitionDraft(draft, "deleted", 0).status, "deleted");
});

test("privacy: field allowlist, no frames/location sneak in", () => {
  assert.ok(validateDraft(sampleDraft()).ok);
  const withFrame = { ...sampleDraft(), cameraFrame: "data:..." };
  assert.ok(!validateDraft(withFrame).ok);
  const withLocation = {
    ...sampleDraft(),
    elder: { ...sampleDraft().elder!, latitude: 24.86 },
  };
  assert.ok(!validateDraft(withLocation).ok);
  const coordLabel = sampleDraft();
  coordLabel.payload = { ...coordLabel.payload, areaLabel: "24.86, 67.00" };
  assert.ok(!validateDraft(coordLabel).ok);
});

test("retry queue bounded with backoff; idempotency prevents duplicates", () => {
  let draft = sampleDraft();
  for (let attempt = 0; attempt < RETRY_POLICY.maxAttempts; attempt++) {
    const outcome = appendOutcome(draft, { server: "network-drop" });
    assert.equal(outcome.kind, "retry");
    if (outcome.kind === "retry")
      assert.equal(outcome.delayMs, RETRY_POLICY.backoffMs[attempt]);
    draft = { ...draft, attempts: draft.attempts + 1 };
  }
  const exhausted = appendOutcome(draft, { server: "network-drop" });
  assert.equal(exhausted.kind, "exhausted");
  // Same key retried after a lost response: confirmed as duplicate,
  // never a second layer.
  assert.deepEqual(appendOutcome(draft, { server: "duplicate-key" }), {
    kind: "confirmed",
    duplicate: true,
  });
  // Conflicts map to respectful Build 19 recovery states.
  assert.deepEqual(appendOutcome(draft, { server: "role-taken" }), {
    kind: "conflict",
    recovery: "link-complete",
  });
  assert.deepEqual(appendOutcome(draft, { server: "same-player" }), {
    kind: "conflict",
    recovery: "same-player-twice",
  });
});

test("simulation: drop at every step record->review->share, nothing lost", () => {
  const steps = ["record", "review", "share-upload", "share-confirm"] as const;
  for (const dropAt of steps) {
    // Simulated server keyed by idempotency key.
    const serverLayers = new Map<string, LayerDraft>();
    let draft = sampleDraft();
    const originalEvents = draft.payload.events.length;

    // record: draft exists locally before any network.
    assert.equal(draft.status, "draft-saved");
    if (dropAt === "record") {
      // App closed/reopened: draft restored as-is.
      draft = JSON.parse(JSON.stringify(draft)) as LayerDraft;
      assert.equal(draft.payload.events.length, originalEvents);
    }
    // review: still local.
    if (dropAt === "review") {
      draft = JSON.parse(JSON.stringify(draft)) as LayerDraft;
      assert.ok(validateDraft(draft).ok);
    }
    // share-upload: attempt append; drop may lose the response.
    draft = transitionDraft(draft, "uploading", draft.updatedAtMs + 1);
    serverLayers.set(draft.idempotencyKey, draft); // server accepted
    if (dropAt === "share-upload") {
      // Response lost: client retries with the SAME key.
      draft = transitionDraft(draft, "draft-saved", draft.updatedAtMs + 2);
      const outcome = appendOutcome(draft, { server: "duplicate-key" });
      assert.equal(outcome.kind, "confirmed");
    }
    if (dropAt === "share-confirm") {
      draft = JSON.parse(JSON.stringify(draft)) as LayerDraft;
    }
    // Exactly one layer on the server, events intact.
    assert.equal(serverLayers.size, 1, `drop at ${dropAt}`);
    assert.equal(
      serverLayers.get("idem-key-abc")!.payload.events.length,
      originalEvents,
    );
    assert.equal(draft.elder?.localKey, "elder-local-1");
  }
});

test("draft expiry documented and bounded", () => {
  const draft = sampleDraft(0);
  assert.ok(!isDraftExpired(draft, DRAFT_EXPIRY_MS - 1));
  assert.ok(isDraftExpired(draft, DRAFT_EXPIRY_MS + 1));
  const confirmed = transitionDraft(
    transitionDraft(draft, "uploading", 0),
    "confirmed",
    0,
  );
  assert.ok(!isDraftExpired(confirmed, DRAFT_EXPIRY_MS * 10));
});
