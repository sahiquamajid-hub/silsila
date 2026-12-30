export interface RouteStop {
  areaLabel: string;
  playerName: string;
}

export interface RouteMapProps {
  stops: RouteStop[];
  /** Stop currently sounding during route playback; -1 = none yet. */
  activeStop?: number;
}

/**
 * Stylised SVG Karachi route map. Original artwork: abstract coastline and
 * route line, no traced map data. Stops are labelled with area + player so
 * the route reads without colour and without motion.
 */
export function RouteMap({ stops, activeStop = -1 }: RouteMapProps) {
  const points = [
    { x: 52, y: 168 },
    { x: 180, y: 128 },
    { x: 308, y: 62 },
  ];
  const label = `Route: ${stops.map((s) => `${s.playerName} in ${s.areaLabel}`).join(", then ")}`;
  return (
    <svg className="route-map" viewBox="0 0 360 210" role="img" aria-label={label}>
      {/* Stylised coastline (original, abstract) */}
      <path d="M0 196 Q90 178 170 190 T360 168 L360 210 L0 210 Z" className="route-sea" />
      <path d="M0 196 Q90 178 170 190 T360 168" className="route-coast" />
      {/* Route line through the stops present */}
      {stops.length > 1 && (
        <polyline
          points={stops.map((_, i) => `${points[i].x},${points[i].y}`).join(" ")}
          className="route-line"
        />
      )}
      {stops.map((stop, i) => (
        <g key={stop.areaLabel + i}>
          <circle
            cx={points[i].x}
            cy={points[i].y}
            r={activeStop === i ? 13 : 10}
            className={activeStop === i ? "route-stop route-stop--active" : "route-stop"}
          />
          <text x={points[i].x} y={points[i].y - 20} textAnchor="middle" className="route-area">
            {stop.areaLabel}
          </text>
          <text x={points[i].x} y={points[i].y + 30} textAnchor="middle" className="route-player">
            {stop.playerName}
          </text>
        </g>
      ))}
    </svg>
  );
}
