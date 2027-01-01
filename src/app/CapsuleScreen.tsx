import { RouteMap, normalizeActiveStop } from "../ui/RouteMap";
import { GhostButton, PrimaryButton, StateBlock, DeleteButton,
  TextButton, TruckArtEdge } from "../ui/components";
import { ROLE_LABELS, type Mehfil } from "./types-proposed";

/** Code-split chunk: capsule + route map load after the judge path starts,
 *  never blocking landing/first tap. Loaded via React.lazy in App. */
export function CapsuleScreen({
  mehfil,
  activeStop,
  onReplay,
  onShare,
  onDelete,
  onRetryTihai,
}: {
  mehfil: Mehfil;
  activeStop: number;
  onReplay: () => void; // INTEGRATION Worker 2: route playback
  onShare: () => void;
  onDelete?: () => void;
  onRetryTihai?: () => void;
}) {
  // A mehfil has at most 3 layers; a bad payload's 4th layer never renders.
  const layers = mehfil.layers.slice(0, 3);
  const active = normalizeActiveStop(activeStop, layers.length);
  return (
    <><a className="skip-link" href="#main">Skip to main content</a><main className="screen" id="main"><TruckArtEdge />
      <div className="stage-layout">
        <div className="stage">
          <RouteMap
            stops={layers.map((l) => ({ areaLabel: l.areaLabel, playerName: l.playerName }))}
            activeStop={active}
          />
        </div>
        <div className="controls">
          <h2>Memory Capsule</h2>
          {layers.length === 3 && (
            <p className="lead">
              <bdi>{layers[0].areaLabel}</bdi> started. <bdi>{layers[1].areaLabel}</bdi> answered.{" "}
              <bdi>{layers[2].areaLabel}</bdi> brought it home.
            </p>
          )}
          {layers.length === 0 && (
            <StateBlock kind="empty" title="No layers yet">
              This mehfil is waiting for its first sound. That could be you.
            </StateBlock>
          )}
          {mehfil.isExample && <p className="hint">Example mehfil</p>}
          <div>
            {layers.map((l, i) => (
              <div className={`capsule-layer${i === active ? " capsule-layer--active" : ""}`} key={l.role}>
                <span>
                  <bdi>{l.playerName}</bdi> · <bdi>{l.areaLabel}</bdi>
                </span>
                <strong>{ROLE_LABELS[l.role]}</strong>
              </div>
            ))}
          </div>
          {mehfil.elderLineUrl && /^(https?:|blob:|data:audio)/.test(mehfil.elderLineUrl) && (
            <div className="field">
              <label htmlFor="elder-line">Elder voice line</label>
              <audio id="elder-line" controls src={mehfil.elderLineUrl} />
            </div>
          )}
          <PrimaryButton disabled={layers.length === 0} onClick={onReplay}>Replay the route</PrimaryButton>
          <GhostButton onClick={onShare}>Share</GhostButton>
          {onRetryTihai && <TextButton onClick={onRetryTihai}>Try the ending again</TextButton>}
          {onDelete && <DeleteButton onDelete={onDelete} />}
        </div>
      </div>
    </main></>
  );
}

