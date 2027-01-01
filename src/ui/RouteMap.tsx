export interface RouteStop {
  areaLabel: string;
  playerName: string;
}

export interface RouteMapProps {
  stops: RouteStop[];
  /** Stop currently sounding during route playback; -1 = none yet. */
  activeStop?: number;
}

export const ROUTE_VIEWBOX = { width: 360, height: 210 } as const;

/**
 * Route points along the rising route line, always inside the viewBox.
 * The v47 map hard-coded three points and crashed (points[i] undefined)
 * on a fourth stop. Per Worker 1's behaviour checklist a bad payload with
 * a 4th stop shows only the first 3 stops (a mehfil has at most 3 layers),
 * so sanitizeStops caps at MAX_ROUTE_STOPS instead of rendering extras.
 */
export const MAX_ROUTE_STOPS = 3;
export function routePoints(count: number): { x: number; y: number }[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (n === 0) return [];
  if (n === 1) return [{ x: 180, y: 118 }];
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return { x: Math.round(52 + t * 256), y: Math.round(168 - t * 106) };
  });
}

/** Drop malformed stops instead of crashing the capsule render. */
export function sanitizeStops(stops: unknown): RouteStop[] {
  if (!Array.isArray(stops)) return [];
  const clean: RouteStop[] = [];
  for (const s of stops.slice(0, MAX_ROUTE_STOPS)) {
    if (!s || typeof s !== "object") continue;
    const stop = s as Partial<RouteStop>;
    clean.push({
      areaLabel: typeof stop.areaLabel === "string" && stop.areaLabel.trim() ? stop.areaLabel.trim() : "Karachi",
      playerName: typeof stop.playerName === "string" && stop.playerName.trim() ? stop.playerName.trim() : "Guest",
    });
  }
  return clean;
}

/**
 * Long names/areas (40 chars allowed) overflowed the 360-wide SVG when
 * centre-anchored near an edge. Truncate for display; the full text stays
 * in the aria-label and the <title> tooltip.
 */
export function truncateRouteLabel(label: string, maxChars = 18): string {
  const text = typeof label === "string" ? label.trim() : "";
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

/** Anchor labels inward near the edges so they cannot spill off-canvas. */
export function routeLabelAnchor(x: number): "start" | "middle" | "end" {
  if (x < 90) return "start";
  if (x > ROUTE_VIEWBOX.width - 90) return "end";
  return "middle";
}

export function routeLabelX(x: number): number {
  const anchor = routeLabelAnchor(x);
  if (anchor === "start") return Math.max(4, x - 14);
  if (anchor === "end") return Math.min(ROUTE_VIEWBOX.width - 4, x + 14);
  return x;
}

/** Out-of-range / NaN activeStop means "none", never a stuck highlight. */
export function normalizeActiveStop(activeStop: number | undefined, stopCount: number): number {
  if (typeof activeStop !== "number" || !Number.isInteger(activeStop)) return -1;
  return activeStop >= 0 && activeStop < stopCount ? activeStop : -1;
}

/**
 * Stylised SVG Karachi route map. Original artwork: abstract coastline and
 * route line, no traced map data. Stops are labelled with area + player so
 * the route reads without colour and without motion.
 */
export function RouteMap({ stops, activeStop = -1 }: RouteMapProps) {
  const cleanStops = sanitizeStops(stops);
  const points = routePoints(cleanStops.length);
  const active = normalizeActiveStop(activeStop, cleanStops.length);
  const label = cleanStops.length
    ? `Route: ${cleanStops.map((s) => `${s.playerName} in ${s.areaLabel}`).join(", then ")}`
    : "Route: no layers yet";
  return (
    <svg className="route-map" viewBox={`0 0 ${ROUTE_VIEWBOX.width} ${ROUTE_VIEWBOX.height}`} role="img" aria-label={label}>
      {/* Stylised coastline (original, abstract) */}
      <path d="M0 196 Q90 178 170 190 T360 168 L360 210 L0 210 Z" className="route-sea" />
      <path d="M0 196 Q90 178 170 190 T360 168" className="route-coast" />
      {/* Route line through the stops present */}
      {cleanStops.length > 1 && (
        <polyline
          points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          className="route-line"
        />
      )}
      {cleanStops.map((stop, i) => {
        const point = points[i];
        const anchor = routeLabelAnchor(point.x);
        const labelX = routeLabelX(point.x);
        return (
          <g key={`${stop.areaLabel}-${stop.playerName}-${i}`}>
            <title>{`${stop.playerName} · ${stop.areaLabel}`}</title>
            <circle
              cx={point.x}
              cy={point.y}
              r={active === i ? 13 : 10}
              className={active === i ? "route-stop route-stop--active" : "route-stop"}
            />
            <text x={labelX} y={point.y - 20} textAnchor={anchor} className="route-area">
              {truncateRouteLabel(stop.areaLabel)}
            </text>
            <text x={labelX} y={point.y + 30} textAnchor={anchor} className="route-player">
              {truncateRouteLabel(stop.playerName)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
