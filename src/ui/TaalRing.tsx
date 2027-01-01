import { KEHERWA_BOLS } from "../app/types-proposed";

export interface TaalRingProps {
  /** Matra index 0–7 where the playhead is, or -1 when idle. Driven by Worker 2's audio clock. */
  activeMatra?: number;
  /** Matras the Coach is cueing for the current player (rani outline). */
  cueMatras?: number[];
  /** Matras belonging to locked earlier layers (teal fill). */
  lockedMatras?: number[];
  /** Matras the player just hit (rani fill flash). */
  hitMatras?: number[];
  /** Centre label, e.g. "Cycle 1 of 2" or a count-in number. */
  centreLabel?: string;
  ariaLabel?: string;
}

/**
 * The signature component: circular 8-matra keherwa ring.
 * Sam (matra 1) is marigold and largest; khali (matra 5) is a hollow ring.
 * Colour is never the only signal — bols are labelled and sam/khali are named.
 */
/** Valid matra indices only — a stale/NaN highlight must never stick. */
export function normalizeMatras(matras: number[] | undefined): number[] {
  if (!Array.isArray(matras)) return [];
  return [...new Set(matras.filter((m) => Number.isInteger(m) && m >= 0 && m < 8))];
}

/**
 * Centre labels longer than ~16 chars condense with an ellipsis so they
 * stay inside the ring instead of spilling over the matra dots. The full
 * label stays available in the SVG <title>.
 */
export const CENTRE_LABEL_MAX = 16;
export function condenseCentreLabel(label: string | undefined): string | undefined {
  if (typeof label !== "string") return undefined;
  const text = label.trim();
  if (!text) return undefined;
  if (text.length <= CENTRE_LABEL_MAX) return text;
  return `${text.slice(0, CENTRE_LABEL_MAX - 1).trimEnd()}…`;
}

export function normalizeActiveMatra(activeMatra: number | undefined): number {
  return typeof activeMatra === "number" && Number.isInteger(activeMatra) && activeMatra >= 0 && activeMatra < 8
    ? activeMatra
    : -1;
}

export function TaalRing(props: TaalRingProps) {
  const activeMatra = normalizeActiveMatra(props.activeMatra);
  const cueMatras = normalizeMatras(props.cueMatras);
  const lockedMatras = normalizeMatras(props.lockedMatras);
  const hitMatras = normalizeMatras(props.hitMatras);
  const { centreLabel, ariaLabel = "Taal ring: 8 matras, sam on 1, khali on 5" } = props;
  const cx = 140;
  const cy = 140;
  const r = 104;
  return (
    <svg className="taal-ring" viewBox="0 0 280 280" role="img" aria-label={ariaLabel}>
      <circle cx={cx} cy={cy} r={r} className="ring-track" />
      {KEHERWA_BOLS.map((bol, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI) / 4;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        const lx = cx + (r + 26) * Math.cos(angle);
        const ly = cy + (r + 26) * Math.sin(angle);
        const isSam = i === 0;
        const isKhali = i === 4;
        const cls = [
          "matra",
          isSam ? "matra--sam" : "",
          isKhali ? "matra--khali" : "",
          lockedMatras.includes(i) ? "matra--locked" : "",
          hitMatras.includes(i) ? "matra--hit" : "",
          cueMatras.includes(i) ? "matra--cue" : "",
          activeMatra === i ? "matra--active" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <g key={bol + i}>
            <circle cx={x} cy={y} r={isSam ? 13 : 9} className={cls} />
            <text x={lx} y={ly + 4} textAnchor="middle" className="bol-label">
              {bol}
            </text>
            {(isSam || isKhali) && (
              <text x={x} y={y + (isSam ? -22 : 30)} textAnchor="middle" className="sam-khali-label">
                {isSam ? "sam" : "khali"}
              </text>
            )}
          </g>
        );
      })}
      {condenseCentreLabel(centreLabel) && (
        <text x={cx} y={cy + 6} textAnchor="middle" className="ring-centre">
          <title>{centreLabel}</title>
          {condenseCentreLabel(centreLabel)}
        </text>
      )}
    </svg>
  );
}
