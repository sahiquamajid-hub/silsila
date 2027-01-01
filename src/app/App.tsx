import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { mockAdapters, type SilsilaAdapters } from "./adapters";
import { exampleMehfil } from "./mockData";
import {
  ElderLineScreen,
  InviteScreen,
  LandingScreen,
  LinkStateScreen,
  ModeSelectScreen,
  PracticeScreen,
  RecordScreen,
  RecoveryScreen,
  ReviewScreen,
  RoleSelectScreen,
  ShareScreen,
  TihaiScreen,
} from "./screens";
import { MS_PER_MATRA, ROLE_SOUNDS, type LayerEvent, type Mehfil, type PlayMode, type Role, type Sound } from "./types-proposed";
import { quantizeHit, resolveTakeEvents } from "./capture";
import { shareMessage } from "./shareText";
import { sanitizeMehfil } from "./sanitizeMehfil";
import {
  createSubmitGuard, parseMehfilId, restoreFlow, routeForMehfil, safeBackScreen, saveFlow,
} from "./navigation";
import {
  classifyLoadError, clearPendingLayer, loadFailureCopy, loadPendingLayer,
  newIdempotencyKey, savePendingLayer, withTimeout, type PendingLayer,
} from "./recovery";
import "../ui/tokens.css";

const CapsuleScreen = lazy(() =>
  import("./CapsuleScreen").then((m) => ({ default: m.CapsuleScreen })),
);

/**
 * App shell / flow state machine — v3 integration-ready.
 * Worker 2 implements adapters.audio, Worker 3 implements adapters.data.
 * Mock adapters are the default so preview/local dev run standalone.
 * No dead buttons: every action routes through an adapter or a screen change.
 */

type Screen =
  | "landing" | "invite" | "role" | "mode" | "practice" | "record"
  | "review" | "elder" | "share" | "tihai" | "capsule" | "link-error" | "loading"
  | "save-error" | "elder-error" | "delete-error" | "load-timeout";

const ALL_ROLES: Role[] = ["dholak", "harmonium", "taali"];

/** Last-resort boundary: a render crash becomes a reload offer, never a blank page. */
class ErrorBoundary extends Component<{ children: ReactNode }, { crashed: boolean }> {
  state = { crashed: false };
  static getDerivedStateFromError() { return { crashed: true }; }
  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="screen" id="main">
        <div className="controls">
          <h2>Something stopped the music</h2>
          <p>Your saved layers are safe. Reload and the mehfil will be right where you left it.</p>
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            Reload Silsila
          </button>
        </div>
      </main>
    );
  }
}

export default function App(props: { adapters?: SilsilaAdapters }) {
  return (
    <ErrorBoundary>
      <AppInner {...props} />
    </ErrorBoundary>
  );
}

function AppInner({ adapters = mockAdapters }: { adapters?: SilsilaAdapters }) {
  const [screen, setScreen] = useState<Screen>("landing");
  const [mehfil, setMehfil] = useState<Mehfil>(exampleMehfil);
  const [isCreator, setIsCreator] = useState(true);
  const [role, setRole] = useState<Role>("dholak");
  const [mode, setMode] = useState<PlayMode>("tap");
  const [cameraDenied, setCameraDenied] = useState(false);
  const [inviteeName, setInviteeName] = useState("");
  const [activeMatra, setActiveMatra] = useState(0);
  const [hitMatras, setHitMatras] = useState<number[]>([]);
  const [recordPhase, setRecordPhase] = useState<"count-in" | "cycle-1" | "cycle-2">("count-in");
  const [activeStop, setActiveStop] = useState(-1);
  const [recordKey, setRecordKey] = useState(0);
  const [canSkipPractice, setCanSkipPractice] = useState(false);
  const [elderError, setElderError] = useState(false);
  const [status, setStatus] = useState("");
  const stopTheka = useRef<(() => void) | null>(null);
  const guard = useRef(createSubmitGuard());
  const playing = useRef(false);
  const playOnce = (fn: () => Promise<void>) => {
    if (playing.current) return; // double-tap never overlaps playback
    playing.current = true;
    void fn().catch(() => {}).finally(() => { playing.current = false; });
  };
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingLayer | null>(null);
  const [loadError, setLoadError] = useState<{ title: string; body: string } | null>(null);
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && !navigator.onLine);
  const deepLinkId = useRef<string | null>(null);
  // What "Try again" on load-timeout retries: a deep-link id or the example.
  // (Example-load failures previously left deepLinkId null, so the retry
  // button did nothing — dead recovery button.)
  const loadRetryId = useRef<string | null>(null);
  const tapEvents = useRef<LayerEvent[]>([]);
  const recordStartedAt = useRef<number | null>(null);

  const missingRole = useMemo(
    () => ALL_ROLES.find((r) => !mehfil.layers.some((l) => l.role === r)) ?? "taali",
    [mehfil],
  );

  // Deep link: /mehfil/<id> (or ?mehfil= / #/mehfil/) -> load -> invite/capsule/error.
  // No deep link: restore mid-flow session state so refresh doesn't lose the user.
  useEffect(() => {
    const savedPending = loadPendingLayer(window.localStorage);
    if (savedPending) setPending(savedPending); // a take survived a refresh/failure
    const id = parseMehfilId(window.location.href);
    if (id) {
      deepLinkId.current = id;
      void loadDeepLink(id);
      return;
    }
    const saved = restoreFlow(window.sessionStorage);
    if (saved && saved.screen !== "landing") {
      setRole((["dholak", "harmonium", "taali"].includes(saved.role) ? saved.role : "dholak") as Role);
      setInviteeName(saved.inviteeName);
      setIsCreator(saved.isCreator);
      setScreen(saved.screen as Screen);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist + reflect screen in history so back/refresh are safe.
  useEffect(() => {
    saveFlow(
      { screen, mehfilId: mehfil.id, role, inviteeName, isCreator },
      window.sessionStorage,
    );
    const url = new URL(window.location.href);
    url.searchParams.set("screen", screen);
    window.history.replaceState({ screen }, "", url);
  }, [screen, mehfil.id, role, inviteeName, isCreator]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const target = (e.state?.screen as string) ?? "landing";
      setScreen(safeBackScreen(target, mehfil.layers.length) as Screen);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [mehfil.layers.length]);

  // Highlights never stick across screens: route-stop highlight only lives
  // on the capsule, playhead/hit highlights only in practice/record.
  useEffect(() => {
    if (screen !== "capsule") setActiveStop(-1);
    if (screen !== "practice" && screen !== "record") {
      setActiveMatra(0);
      setHitMatras([]);
    }
  }, [screen]);

  // A11y: focus lands on the new screen heading on every screen change.
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>("main h1, main h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [screen]);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Theka clock via Worker 2 adapter (mock = visual stepping playhead).
  useEffect(() => {
    if (screen !== "practice" && screen !== "record") return;
    stopTheka.current = adapters.audio.startTheka(setActiveMatra);
    return () => stopTheka.current?.();
  }, [screen, recordKey, adapters]);

  useEffect(() => {
    if (screen !== "record") return;
    tapEvents.current = [];
    setHitMatras([]);
    recordStartedAt.current = performance.now() + MS_PER_MATRA * 4; // layer starts after count-in
    setRecordPhase("count-in");
    const t1 = window.setTimeout(() => setRecordPhase("cycle-1"), MS_PER_MATRA * 4);
    const t2 = window.setTimeout(() => setRecordPhase("cycle-2"), MS_PER_MATRA * 12);
    const t3 = window.setTimeout(() => setScreen("review"), MS_PER_MATRA * 20);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [screen, recordKey]);

  // Hidden tab throttles timers and would corrupt take timing: restart the
  // record pass cleanly when the player returns instead of saving drift.
  useEffect(() => {
    if (screen !== "record") return;
    const onVis = () => { if (!document.hidden) setRecordKey((k) => k + 1); };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [screen]);

  useEffect(() => {
    if (screen !== "practice") return;
    setCanSkipPractice(false);
    const t = window.setTimeout(() => setCanSkipPractice(true), MS_PER_MATRA * 8);
    return () => clearTimeout(t);
  }, [screen]);

  const loadDeepLink = async (id: string) => {
    loadRetryId.current = id;
    setScreen("loading");
    try {
      const loaded = sanitizeMehfil(await withTimeout(adapters.data.loadMehfil(id), 8000));
      if (loaded) {
        setMehfil(loaded);
        setIsCreator(false);
      }
      setScreen(routeForMehfil(loaded ? loaded.layers.length : null) as Screen);
    } catch (err) {
      const kind = classifyLoadError(err);
      if (kind === "not-found") {
        setScreen("link-error");
      } else {
        setLoadError(loadFailureCopy(kind)); // timeout/offline/server != not-found
        setScreen("load-timeout");
      }
    }
  };

  const startOwn = () =>
    void guard.current.run("create", async () => {
      setBusy(true);
      try {
        setIsCreator(true);
        const created = sanitizeMehfil(await adapters.data.createMehfil());
        if (!created) throw new Error("invalid mehfil payload");
        setMehfil(created);
        setRole("dholak");
        setScreen("role");
      } catch {
        setStatus("We couldn't start a new mehfil just now. Check your connection and try again.");
      } finally {
        setBusy(false);
      }
    });

  const openExample = async () => {
    loadRetryId.current = "example";
    let loaded: Mehfil | null;
    try {
      loaded = sanitizeMehfil(await withTimeout(adapters.data.loadMehfil("example"), 8000));
    } catch (err) {
      setLoadError(loadFailureCopy(classifyLoadError(err)));
      return setScreen("load-timeout");
    }
    if (!loaded) return setScreen("link-error");
    setIsCreator(false);
    setMehfil(loaded);
    setRole("taali"); // example has dholak + harmonium; taali is missing
    setScreen("invite");
  };

  const chooseMode = async (m: PlayMode) => {
    if (m === "camera") {
      const result = await adapters.audio.requestCamera().catch(() => "unavailable" as const);
      if (result !== "granted") {
        setCameraDenied(true);
        setMode("tap");
        return; // stay on mode screen, Tap offered — no dead end
      }
    }
    setCameraDenied(false);
    setMode(m);
    setScreen("practice");
  };

  const attemptSave = async (p: PendingLayer) => {
    const savedRaw = await adapters.data.saveLayer(p.mehfilId, p.layer, p.idempotencyKey);
    const saved = sanitizeMehfil(savedRaw);
    if (!saved) throw new Error("invalid mehfil payload");
    const merged: Mehfil = {
      ...saved,
      layers: saved.layers.some((l) => l.role === p.layer.role && l.playerName === p.layer.playerName)
        ? saved.layers
        : [...saved.layers, p.layer].slice(0, 3),
    };
    clearPendingLayer(window.localStorage);
    setPending(null);
    setMehfil(merged);
    if (isCreator && !merged.elderLineUrl) setScreen("elder");
    else if (merged.layers.length >= 3) setScreen("tihai");
    else setScreen("share");
  };

  const keepLayer = (name: string, area: string) =>
    void guard.current.run("save-layer", async () => {
      if (takeEvents().length === 0 && !pending) return; // no silent empty layer ever saves
      if (mehfil.layers.some((l) => l.role === role && l.playerName === name)) {
        setScreen(mehfil.layers.length >= 3 ? "tihai" : "share");
        return;
      }
      const p: PendingLayer = pending && pending.layer.playerName === name
        ? pending // retry reuses the same layer + idempotency key
        : {
            mehfilId: mehfil.id,
            layer: {
              role, events: resolveTakeEvents(adapters.audio.capturedEvents(), tapEvents.current, role),
              playerName: name, areaLabel: area, createdAt: new Date().toISOString(),
            },
            idempotencyKey: newIdempotencyKey(),
            savedAt: new Date().toISOString(),
          };
      setPending(p);
      savePendingLayer(p, window.localStorage); // safe locally before any network
      try {
        await attemptSave(p);
      } catch {
        setScreen("save-error"); // take is safe; retry reuses p, no duplicate
      }
    });

  // Connection returns while a take waits: retry automatically, same key.
  useEffect(() => {
    if (screen !== "save-error" || !pending) return;
    const onOnline = () =>
      void guard.current.run("save-layer", async () => {
        try { await attemptSave(pending); } catch { setScreen("save-error"); }
      });
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, pending]);

  const recordElder = () =>
    void guard.current.run("elder", async () => {
    try {
      const handle = await adapters.audio.recordElderLine();
      try {
        const withElder = sanitizeMehfil(await adapters.data.saveElderLine(mehfil.id, handle));
        if (!withElder) throw new Error("invalid mehfil payload");
        setMehfil(withElder);
      } catch {
        setScreen("elder-error"); // layer already kept; elder line can retry/skip
        return;
      }
      setElderError(false);
      setScreen(mehfil.layers.length >= 3 ? "tihai" : "share");
    } catch {
      setElderError(true);
    }
    });

  const deleteMehfil = () =>
    void guard.current.run("delete", async () => {
      try {
        await adapters.data.deleteMehfil(mehfil.id);
        setStatus("Mehfil deleted.");
        setScreen("landing");
      } catch {
        setScreen("delete-error");
      }
    });

  const tap = (sound: string) => {
    const s = sound.toLowerCase() as Sound;
    adapters.audio.playSound(role, s);
    setHitMatras((h) => [...new Set([...h, activeMatra])]);
    if (screen === "record" && recordStartedAt.current !== null) {
      const hit = quantizeHit(performance.now() - recordStartedAt.current, role, s);
      if (hit) tapEvents.current = [...tapEvents.current, hit]; // Tap take guaranteed by UI
    }
  };
  const takeEvents = () => resolveTakeEvents(adapters.audio.capturedEvents(), tapEvents.current, role);

  // Desktop/keyboard play: number keys 1-4 map to the role's pads in practice/record.
  useEffect(() => {
    if (screen !== "practice" && screen !== "record") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      const sound = idx >= 0 ? ROLE_SOUNDS[role][idx] : undefined;
      if (sound) tap(sound);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, role, activeMatra, adapters]);

  if (screen === "loading") return <LinkStateScreen kind="loading" onStartOwn={startOwn} />;
  switch (screen) {
    case "landing":
      return (
        <>
          {offline && (
            <p className="hint" role="status">
              You're offline — you can still join the example mehfil and play by tapping.
              Your layer will save when the connection returns.
            </p>
          )}
          <LandingScreen onStart={startOwn} onExample={openExample} busy={busy} />
        </>
      );
    case "link-error":
      return <LinkStateScreen kind="error" onStartOwn={startOwn} />;
    case "invite":
      return (
        <InviteScreen
          mehfil={mehfil}
          missingRole={missingRole}
          onPlayExisting={() => playOnce(() => adapters.audio.playLayers(mehfil))}
          onAdd={(name) => {
            setInviteeName(name);
            setRole(missingRole);
            setMode("tap"); // judge path: no mode screen, camera offered in practice
            setScreen("practice");
          }}
        />
      );
    case "role":
      return <RoleSelectScreen mehfil={mehfil} selected={role} onSelect={setRole} onContinue={() => setScreen("mode")} />;
    case "mode":
      return <ModeSelectScreen cameraDenied={cameraDenied} onChoose={chooseMode} />;
    case "practice":
      return (
        <>
          {mode === "camera" && <p className="hint">Camera mode — frames stay on your device.</p>}
          <PracticeScreen
          role={role}
          activeMatra={activeMatra}
          onTapSound={tap}
          onReady={() => setScreen("record")}
          onSkip={() => setScreen("record")}
            canSkip={canSkipPractice}
            onUseCamera={() => setScreen("mode")}
          />
        </>
      );
    case "record":
      return (
        <RecordScreen
          role={role}
          phase={recordPhase}
          activeMatra={activeMatra}
          hitMatras={hitMatras}
          onTapSound={tap}
          onRestart={() => {
            setHitMatras([]);
            setRecordKey((k) => k + 1);
          }}
        />
      );
    case "review":
      return (
        <ReviewScreen
          askNameArea={isCreator}
          initialName={inviteeName}
          hasEvents={takeEvents().length > 0}
          onReplay={() =>
            playOnce(() => adapters.audio.playLayerOverTheka({
              role, events: takeEvents(), playerName: inviteeName, areaLabel: "", createdAt: new Date().toISOString(),
            }))
          }
          onPlayAgain={() => setScreen("record")}
          onKeep={keepLayer}
        />
      );
    case "elder":
      return (
        <ElderLineScreen
          recordError={elderError}
          onRecord={recordElder}
          onSkip={() => setScreen(mehfil.layers.length >= 3 ? "tihai" : "share")}
        />
      );
    case "tihai":
      return (
        <TihaiScreen
          mehfil={mehfil}
          phrase={1}
          onPlay={async () => {
            try { await adapters.audio.playTihai(); } catch { /* capsule still opens */ }
            setScreen("capsule");
          }}
          onSkip={() => setScreen("capsule")}
        />
      );
    case "capsule":
      return (
        <Suspense fallback={<LinkStateScreen kind="loading" onStartOwn={startOwn} />}>
        <CapsuleScreen
          mehfil={mehfil}
          activeStop={activeStop}
          onReplay={() => playOnce(async () => {
            try {
              await adapters.audio.playRoute(mehfil, setActiveStop);
            } finally {
              setActiveStop(-1); // highlight clears when playback ends/errors
            }
          })}
          onShare={() => setScreen("share")}
          onDelete={isCreator ? deleteMehfil : undefined}
          onRetryTihai={() => setScreen("tihai")}
        />
        </Suspense>
      );
    case "save-error":
      return (
        <RecoveryScreen
          title="Your layer didn't save yet"
          body="Don't worry — your take is safe on this device. Check your connection and try again; retrying won't add it twice."
          retryLabel="Try saving again"
          onRetry={() => {
            // No pending take (e.g. restored state): never a dead button —
            // send the player back to their take instead of doing nothing.
            if (!pending) { setScreen("review"); return; }
            void guard.current.run("save-layer", async () => {
              try { await attemptSave(pending); } catch { setScreen("save-error"); }
            });
          }}
          backLabel="Back to my take"
          onBack={() => setScreen("review")}
        />
      );
    case "elder-error":
      return (
        <RecoveryScreen
          title="The voice line didn't save"
          body="Your layer is already kept — only the elder line needs another try."
          retryLabel="Try the voice line again"
          onRetry={() => setScreen("elder")}
          backLabel="Skip the voice line"
          onBack={() => setScreen(mehfil.layers.length >= 3 ? "tihai" : "share")}
        />
      );
    case "delete-error":
      return (
        <RecoveryScreen
          title="This mehfil didn't delete yet"
          body="It is still there. Check your connection and try again, or go back — nothing else changed."
          retryLabel="Try deleting again"
          onRetry={deleteMehfil}
          backLabel="Back"
          onBack={() => setScreen("capsule")}
        />
      );
    case "load-timeout":
      return (
        <LinkStateScreen
          kind="timeout"
          title={loadError?.title}
          body={loadError?.body}
          onRetry={() => void loadDeepLink(loadRetryId.current ?? deepLinkId.current ?? "example")}
          onStartOwn={startOwn}
        />
      );
    case "share":
    default:
      return (
        <>
          {status && <p className="hint" role="status">{status}</p>}
          <ShareScreen
            url={adapters.data.shareUrl(mehfil.id)}
            isComplete={mehfil.layers.length >= 3}
            message={shareMessage(mehfil)}
            onDelete={isCreator ? deleteMehfil : undefined}
          />
        </>
      );
  }
}
