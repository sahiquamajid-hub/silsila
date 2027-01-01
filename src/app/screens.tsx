import { useEffect, useState } from "react";
import { TaalRing } from "../ui/TaalRing";
import {
  GhostButton,
  PrimaryButton,
  RoleCard,
  ShareLink,
  StateBlock,
  TapPad,
  DeleteButton,
  TextButton,
  TruckArtEdge,
} from "../ui/components";
import { AREA_SUGGESTIONS } from "./mockData";
import { ROLE_LABELS, ROLE_SOUNDS, type Mehfil, type PlayMode, type Role } from "./types-proposed";

/**
 * All screens, props-driven with mock data. Audio/gesture (Worker 2) and
 * persistence (Worker 3) arrive through the callbacks marked INTEGRATION.
 */

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <main className="screen" id="main">
        <TruckArtEdge />
        {children}
      </main>
    </>
  );
}

export function LandingScreen({ onStart, onExample, busy }: { onStart: () => void; onExample: () => void; busy?: boolean }) {
  // Living ring: playhead steps the keherwa so the promise is visible in
  // seconds. Static under reduced motion.
  const [matra, setMatra] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setMatra((m) => (m + 1) % 8), 60000 / 90);
    return () => window.clearInterval(id);
  }, []);
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing activeMatra={matra} lockedMatras={[0, 2, 4, 6]} cueMatras={[0, 4]} centreLabel="8 beats" />
          <p className="story-strip" aria-label="Example mehfil route: Saddar to Lyari to North Nazimabad">
            <span>Rafiq Bhai · Saddar</span>
            <span aria-hidden="true">→</span>
            <span>Shazia · Lyari</span>
            <span aria-hidden="true">→</span>
            <span className="story-strip__you">You · ?</span>
          </p>
        </div>
        <div className="controls">
          <h1>Silsila</h1>
          <p className="lead">Karachi ki Chain Mehfil.</p>
          <p className="promise">
            <strong>You play.</strong> Send the link. <strong>The city answers.</strong>
          </p>
          <PrimaryButton onClick={onStart} disabled={busy} aria-busy={busy}>{busy ? "Starting…" : "Start a mehfil"}</PrimaryButton>
          <GhostButton onClick={onExample}>Join the example mehfil</GhostButton>
          <p className="hint">
            Rafiq Bhai started in Saddar, Shazia answered from Lyari — the taali is
            missing. Example mehfil, clearly labelled; adding to it starts your own.
          </p>
          <p className="small">No login. No exact location. Just your area, your sound, your city.</p>
        </div>
      </div>
    </Shell>
  );
}

export function InviteScreen({
  mehfil,
  missingRole,
  onAdd,
  onPlayExisting,
}: {
  mehfil: Mehfil;
  missingRole: Role;
  onAdd: (name: string) => void;
  onPlayExisting: () => void; // INTEGRATION Worker 2: play locked layers
}) {
  const [name, setName] = useState("");
  const first = mehfil.layers[0];
  const last = mehfil.layers[mehfil.layers.length - 1];
  const effectiveName = name.trim() || "Guest";
  const samePlayer =
    last && effectiveName.toLowerCase() === last.playerName.trim().toLowerCase();
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing lockedMatras={[0, 2, 4, 6]} centreLabel={`${mehfil.layers.length} of 3 layers`} />
        </div>
        <div className="controls">
          <h2>
            {first ? `${first.playerName} in ${first.areaLabel} started this mehfil.` : "A mehfil is waiting for its first sound."}
          </h2>
          <p>
            The <strong>{ROLE_LABELS[missingRole]}</strong> is missing — that's you. Earlier layers are locked.
          </p>
          <p className="hint">{mehfil.layers.length} of 3 layers in. One sound from you and the city answers.</p>
          <GhostButton onClick={onPlayExisting}>Hear what's there</GhostButton>
          {/* Head tweak: same-player soft check BEFORE recording on the invite path. */}
          <div className="field">
            <label htmlFor="invitee-name">Your name</label>
            <input
              id="invitee-name" dir="auto" maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !samePlayer) onAdd(name.trim() || "Guest"); }}
              autoComplete="name"
              placeholder="So we can credit your layer"
            />
          </div>
          {samePlayer ? (
            <StateBlock kind="empty" title="You played the last layer">
              You played the last layer, so the next one belongs to someone else. Pass the link on and let the city answer.
            </StateBlock>
          ) : (
            <>
              <PrimaryButton onClick={() => onAdd(name.trim() || "Guest")}>
                Add my layer
              </PrimaryButton>
              {name.trim().length === 0 && (
                <p className="hint">No name? You'll play as Guest — add one if you want the credit.</p>
              )}
            </>
          )}
        </div>
      </div>
    </Shell>
  );
}

export function RoleSelectScreen({
  mehfil,
  selected,
  onSelect,
  onContinue,
}: {
  mehfil: Mehfil;
  selected: Role;
  onSelect: (r: Role) => void;
  onContinue: () => void;
}) {
  const taken = new Map(mehfil.layers.map((l) => [l.role, l.playerName]));
  const detail: Record<Role, string> = {
    dholak: "The drum sounds — tap Dha, Ge and Na",
    harmonium: "The tune notes — Sa, Re, Ga and Pa",
    taali: "Clap where the ring shows you",
  };
  return (
    <Shell>
      <div className="controls">
        <h2>Choose your sound</h2>
        {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
          <RoleCard
            key={role}
            title={ROLE_LABELS[role]}
            detail={detail[role]}
            selected={selected === role}
            takenBy={taken.get(role)}
            onSelect={() => onSelect(role)}
          />
        ))}
        <PrimaryButton disabled={taken.has(selected)} onClick={onContinue}>Continue</PrimaryButton>
      </div>
    </Shell>
  );
}

export function ModeSelectScreen({
  cameraDenied,
  onChoose,
}: {
  cameraDenied?: boolean;
  onChoose: (m: PlayMode) => void; // INTEGRATION Worker 2: camera permission + hand tracking
}) {
  return (
    <Shell>
      <div className="controls">
        <h2>How will you play?</h2>
        {cameraDenied ? (
          <StateBlock kind="empty" title="Camera's off — tapping works just as well">
            No problem at all. You can still add your layer by tapping.
          </StateBlock>
        ) : (
          <RoleCard
            title="Use my hands (camera)"
            detail="Play with your hands in front of the camera. The picture never leaves your phone — nothing is recorded or sent."
            onSelect={() => onChoose("camera")}
          />
        )}
        <RoleCard title="Tap instead" detail="Tap the pads on screen instead. Just as good, no camera needed." onSelect={() => onChoose("tap")} />
      </div>
    </Shell>
  );
}

export function PracticeScreen({
  role,
  activeMatra,
  onTapSound,
  onReady,
  onSkip,
  canSkip = true,
  onUseCamera,
}: {
  role: Role;
  activeMatra: number; // INTEGRATION Worker 2: theka clock at 90 BPM
  onTapSound: (s: string) => void;
  onReady: () => void;
  onSkip: () => void;
  /** Skip unlocks after one full practice cycle. */
  canSkip?: boolean;
  onUseCamera?: () => void;
}) {
  const cues = role === "taali" ? [0, 4] : role === "dholak" ? [0, 2, 4, 6] : [0, 3, 5];
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing activeMatra={activeMatra} cueMatras={cues} centreLabel="practice" />
        </div>
        <div className="controls">
          <h2>Practice with the beat</h2>
          <p>Tap or clap when the moving light reaches a pink mark. The big marigold dot is sam — home base, where every round begins. Practice isn't recorded, so play freely. On a keyboard, keys 1–4 play the pads.</p>
          <div className="tap-pads">
            {ROLE_SOUNDS[role].map((s) => (
              <TapPad key={s} label={s} onTap={() => onTapSound(s)} />
            ))}
          </div>
          <PrimaryButton onClick={onReady}>I'm ready</PrimaryButton>
          {onUseCamera && <TextButton onClick={onUseCamera}>Use my hands (camera) instead</TextButton>}
          <TextButton onClick={onSkip} disabled={!canSkip}>
            {canSkip ? "Skip practice" : "Skip after one cycle…"}
          </TextButton>
        </div>
      </div>
    </Shell>
  );
}

export function RecordScreen({
  role,
  phase,
  activeMatra,
  hitMatras,
  onTapSound,
  onRestart,
}: {
  role: Role;
  phase: "count-in" | "cycle-1" | "cycle-2";
  activeMatra: number;
  hitMatras: number[];
  onTapSound: (s: string) => void; // INTEGRATION Worker 2: capture events, quantize half-matra, keep raw
  onRestart: () => void;
}) {
  const label = phase === "count-in" ? "Get ready…" : phase === "cycle-1" ? "Cycle 1 of 2" : "Cycle 2 of 2";
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing activeMatra={activeMatra} hitMatras={hitMatras} centreLabel={label} />
        </div>
        <div className="controls">
          <h2>{phase === "count-in" ? "Listen first — 4 beats, then you" : "Play!"}</h2>
          <p className="sr-only" role="status">{phase === "count-in" ? "Count-in, get ready" : phase === "cycle-1" ? "Recording, cycle 1 of 2" : "Recording, cycle 2 of 2"}</p>
          <div className="tap-pads">
            {ROLE_SOUNDS[role].map((s) => (
              <TapPad key={s} label={s} onTap={() => onTapSound(s)} />
            ))}
          </div>
          <GhostButton onClick={onRestart}>Start over</GhostButton>
        </div>
      </div>
    </Shell>
  );
}

export function ReviewScreen({
  askNameArea,
  initialName,
  hasEvents = true,
  onKeep,
  onReplay,
  onPlayAgain,
}: {
  /** Creator path asks name/area here; invitee already gave name pre-record. */
  askNameArea: boolean;
  initialName?: string;
  /** False when capture heard no hits — offer a retake instead of keeping silence. */
  hasEvents?: boolean;
  onKeep: (name: string, area: string) => void;
  onReplay: () => void; // INTEGRATION Worker 2: layer over theka
  onPlayAgain: () => void;
}) {
  const [name, setName] = useState(initialName ?? "");
  const [area, setArea] = useState("");
  const valid = name.trim().length > 0 && area.trim().length > 0;
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing hitMatras={[0, 4, 6]} centreLabel="your layer" />
        </div>
        <div className="controls">
          <h2>{hasEvents ? "Shabash — that's your layer" : "That's your layer — listen back"}</h2>
          {askNameArea && <p className="hint">Tell us who played, and from which area.</p>}
          {!hasEvents && (
            <StateBlock kind="empty" title="We didn't hear that take">
              No problem at all. Play again and tap or clap when the light reaches a pink mark.
            </StateBlock>
          )}
          <GhostButton onClick={onReplay}>Hear it with the beat</GhostButton>
          {/* Name prefilled for invitees (checked pre-record); area asked here for everyone. */}
          {(
            <>
              <div className="field">
                <label htmlFor="player-name">Your name</label>
                <input id="player-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" dir="auto" maxLength={40} />
              </div>
              <div className="field">
                <label htmlFor="player-area">Your area</label>
                <input id="player-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Nazimabad" dir="auto" maxLength={40} />
                <div className="chips">
                  {AREA_SUGGESTIONS.map((a) => (
                    <button key={a} type="button" className="chip" aria-pressed={area === a} onClick={() => setArea(a)}>
                      {a}
                    </button>
                  ))}
                </div>
                <p className="hint">Just your area, like Nazimabad — never your exact location. Any area can answer any area.</p>
              </div>
            </>
          )}
          <PrimaryButton disabled={!valid || !hasEvents} onClick={() => onKeep(name.trim(), area.trim())}>
            Keep it
          </PrimaryButton>
          <TextButton onClick={onPlayAgain}>Play again</TextButton>
        </div>
      </div>
    </Shell>
  );
}

/** Creator flow only, once per mehfil, after review before share (Head tweak). */
export function ElderLineScreen({
  onRecord,
  onSkip,
  recordError,
}: {
  onRecord: () => void;
  onSkip: () => void;
  recordError?: boolean;
}) {
  return (
    <Shell>
      <div className="controls">
        <h2>Add a voice line from an elder?</h2>
        <p>One short line from an elder — a blessing, a laugh, a "shabash". Only once per mehfil, and completely optional. Your layer is already safe either way.</p>
        {recordError && (
          <StateBlock kind="error" title="Recording didn't start">
            The microphone didn't start. Check its permission and try again, or skip — your layer is already safe.
          </StateBlock>
        )}
        <PrimaryButton onClick={onRecord}>Record voice line</PrimaryButton>
        <GhostButton onClick={onSkip}>Skip</GhostButton>
      </div>
    </Shell>
  );
}

export function ShareScreen({
  url,
  isComplete,
  message,
  onDelete,
}: {
  url: string; // INTEGRATION Worker 3: unlisted link creation
  isComplete: boolean;
  /** Exact WhatsApp message text (see shareText.ts). */
  message?: string;
  onDelete?: () => void; // creator only; invitees never see delete
}) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  return (
    <Shell>
      <div className="controls">
        <h2>{isComplete ? "The mehfil is complete" : "Send it on"}</h2>
        <p>{isComplete ? "Three layers, one city. Share the Memory Capsule." : "Send this link to family or a friend. They'll hear your layer and add the next one."}</p>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <PrimaryButton
            onClick={() => {
              void navigator.share({
                title: "Silsila — Karachi ki Chain Mehfil",
                text: message ?? "You play. Send the link. The city answers. Add your layer to our mehfil:",
                url,
              }).catch(() => { /* user cancelled the share sheet — not an error */ });
            }}
          >
            Share on WhatsApp & more
          </PrimaryButton>
        )}
        <ShareLink
          url={url}
          copied={copied}
          onCopy={() => {
            if (!navigator.clipboard) { setCopyFailed(true); return; }
            void navigator.clipboard.writeText(url)
              .then(() => { setCopied(true); setCopyFailed(false); })
              .catch(() => setCopyFailed(true));
          }}
        />
        {copied && !copyFailed && (
          <StateBlock kind="success" title="Link copied">
            Send it on — the next layer is theirs to add.
          </StateBlock>
        )}
        {copyFailed && (
          <StateBlock kind="error" title="Copy didn't work">
            Tap the link above, copy it yourself, and send it on. It still works.
          </StateBlock>
        )}
        {onDelete && <DeleteButton onDelete={onDelete} />}
      </div>
    </Shell>
  );
}

export function TihaiScreen({
  mehfil,
  phrase,
  onPlay,
  onSkip,
}: {
  mehfil?: Mehfil;
  phrase: 1 | 2 | 3;
  onPlay: () => void; // INTEGRATION Worker 2: Dha Ge Na x3, ninth hit on sam
  onSkip: () => void;
}) {
  return (
    <Shell>
      <div className="stage-layout">
        <div className="stage">
          <TaalRing cueMatras={[0, 1, 2]} centreLabel={`Phrase ${phrase} of 3`} />
        </div>
        <div className="controls">
          <h2>Finish it together</h2>
          {mehfil && mehfil.layers.length >= 3 && (
            <p className="lead">
              {mehfil.layers.slice(0, 3).map((l, i) => (
                <span key={l.role}>{i > 0 ? "  →  " : ""}<bdi>{l.playerName}</bdi> · <bdi>{l.areaLabel}</bdi></span>
              ))}
              <br />Three layers. One city. You completed it.
            </p>
          )}
          <p>Everyone ends together: the same three beats, three times — Dha Ge Na, Dha Ge Na, Dha Ge Na — and the last hit lands home. That ending is called a tihai.</p>
          <PrimaryButton onClick={onPlay}>Play the ending together</PrimaryButton>
          <TextButton onClick={onSkip}>Skip for now</TextButton>
          <p className="hint">Miss it? No problem — the mehfil still sings, and you can try again from the capsule.</p>
        </div>
      </div>
    </Shell>
  );
}

/** Failure recovery: the take is safe locally; retry reuses the same layer. */
export function RecoveryScreen({
  title,
  body,
  retryLabel,
  onRetry,
  onBack,
  backLabel,
}: {
  title: string;
  body: string;
  retryLabel: string;
  onRetry: () => void | Promise<void>;
  onBack: () => void;
  backLabel: string;
}) {
  // A retry already in flight disables the button visibly instead of
  // silently swallowing taps (which read as a dead recovery button).
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    if (retrying) return;
    setRetrying(true);
    void Promise.resolve()
      .then(onRetry)
      .catch(() => { /* App routes failures back to a recovery screen */ })
      .finally(() => setRetrying(false));
  };
  return (
    <Shell>
      <div className="controls">
        <StateBlock kind="error" title={title}>
          {body}
        </StateBlock>
        <PrimaryButton onClick={retry} disabled={retrying} aria-busy={retrying}>
          {retrying ? "Trying again…" : retryLabel}
        </PrimaryButton>
        <GhostButton onClick={onBack}>{backLabel}</GhostButton>
      </div>
    </Shell>
  );
}

/** Loading / empty / error states, shown by App while Worker 3 resolves a link. */
export function LinkStateScreen({
  kind,
  onStartOwn,
  onRetry,
  title,
  body,
}: {
  kind: "loading" | "error" | "empty" | "timeout";
  onStartOwn: () => void;
  onRetry?: () => void;
  title?: string;
  body?: string;
}) {
  if (kind === "timeout")
    return (
      <Shell>
        <div className="controls">
          <StateBlock kind="error" title={title ?? "This is taking longer than usual"}>
            {body ?? "The mehfil may still be there — the connection is just slow."}
          </StateBlock>
          {onRetry && <PrimaryButton onClick={onRetry}>Try again</PrimaryButton>}
          <GhostButton onClick={onStartOwn}>Start your own mehfil</GhostButton>
        </div>
      </Shell>
    );
  if (kind === "loading")
    return (
      <Shell>
        <StateBlock kind="loading" title="Opening the mehfil…">
          Warming up the dholak…
        </StateBlock>
      </Shell>
    );
  if (kind === "empty")
    return (
      <Shell>
        <StateBlock
          kind="empty"
          title="No layers yet"
          action={<PrimaryButton onClick={onStartOwn}>Start the first layer</PrimaryButton>}
        >
          This mehfil is waiting for its first sound. That could be you.
        </StateBlock>
      </Shell>
    );
  return (
    <Shell>
      <StateBlock
        kind="error"
        title="This link doesn't open a mehfil"
        action={<PrimaryButton onClick={onStartOwn}>Start your own mehfil</PrimaryButton>}
      >
        It may have been deleted by its creator, or the link is incomplete.
      </StateBlock>
    </Shell>
  );
}
