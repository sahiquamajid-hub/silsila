import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  normalizeActiveStop, routeLabelAnchor, routeLabelX, routePoints,
  sanitizeStops, truncateRouteLabel, ROUTE_VIEWBOX,
} from "../src/ui/RouteMap.tsx";
import { normalizeActiveMatra, normalizeMatras } from "../src/ui/TaalRing.tsx";
import { safeBackScreen, restoreFlow } from "../src/app/navigation.ts";

/**
 * Worker 1 v48–v50 fixes reconstructed Head-side (v50 not in shared folder):
 * route-map crash, long-label overflow, dead recovery button, stuck highlight.
 */
describe("route-map crash fix", () => {
  it("points exist for 0, 1, 3 and more than 3 stops, inside the viewBox", () => {
    expect(routePoints(0)).toEqual([]);
    for (const n of [1, 2, 3, 4, 7, 20]) {
      const pts = routePoints(n);
      expect(pts).toHaveLength(n);
      for (const p of pts) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(ROUTE_VIEWBOX.width);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(ROUTE_VIEWBOX.height);
      }
    }
    expect(routePoints(Number.NaN)).toEqual([]);
    expect(routePoints(-3)).toEqual([]);
  });

  it("malformed stops are dropped/defaulted, never crash", () => {
    expect(sanitizeStops(null)).toEqual([]);
    expect(sanitizeStops("nope")).toEqual([]);
    // Only the first 3 stops are ever considered (behaviour checklist):
    // malformed entries among them drop out, a 4th entry never renders.
    expect(sanitizeStops([null, 42, { areaLabel: "Lyari", playerName: "Shazia" }, {}])).toEqual([
      { areaLabel: "Lyari", playerName: "Shazia" },
    ]);
    expect(sanitizeStops([{}])).toEqual([{ areaLabel: "Karachi", playerName: "Guest" }]);
  });
});

describe("long-label overflow fix", () => {
  it("40-char labels truncate with ellipsis for SVG display", () => {
    const long = "A".repeat(40);
    const shown = truncateRouteLabel(long);
    expect(shown.length).toBeLessThanOrEqual(18);
    expect(shown.endsWith("…")).toBe(true);
    expect(truncateRouteLabel("North Nazimabad")).toBe("North Nazimabad");
    expect(truncateRouteLabel("  Lyari  ")).toBe("Lyari");
  });

  it("edge labels anchor inward and stay on-canvas", () => {
    expect(routeLabelAnchor(52)).toBe("start");
    expect(routeLabelAnchor(180)).toBe("middle");
    expect(routeLabelAnchor(308)).toBe("end");
    for (const p of routePoints(3)) {
      expect(routeLabelX(p.x)).toBeGreaterThanOrEqual(0);
      expect(routeLabelX(p.x)).toBeLessThanOrEqual(ROUTE_VIEWBOX.width);
    }
  });

  it("review name input is length-capped like area/invitee inputs", () => {
    const screens = readFileSync(new URL("../src/app/screens.tsx", import.meta.url), "utf8");
    expect(screens).toContain('id="player-name"');
    expect(screens.match(/maxLength=\{40\}/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe("dead recovery button fix", () => {
  it("error screens never restore bare without live context", () => {
    expect(safeBackScreen("save-error", 0)).toBe("landing");
    expect(safeBackScreen("elder-error", 0)).toBe("landing");
    expect(safeBackScreen("load-timeout", 0)).toBe("landing");
    expect(safeBackScreen("delete-error", 0)).toBe("landing");
    expect(safeBackScreen("save-error", 2)).toBe("invite");
    expect(safeBackScreen("delete-error", 3)).toBe("capsule");
    expect(safeBackScreen("delete-error", 1)).toBe("share");
  });

  it("refresh-restore of a save-error lands somewhere usable", () => {
    const storage = {
      getItem: () => JSON.stringify({ screen: "save-error", mehfilId: "m1", role: "taali", inviteeName: "", isCreator: true }),
    };
    expect(restoreFlow(storage)?.screen).toBe("landing");
  });

  it("App retry handlers have no null-guarded no-op paths", () => {
    const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
    expect(app).not.toContain("pending && void guard");
    expect(app).not.toContain("deepLinkId.current && void loadDeepLink");
    expect(app).toContain("loadRetryId");
  });
});

describe("stuck highlight fix", () => {
  it("out-of-range active stop/matra normalize to none", () => {
    expect(normalizeActiveStop(2, 3)).toBe(2);
    expect(normalizeActiveStop(3, 3)).toBe(-1);
    expect(normalizeActiveStop(-1, 3)).toBe(-1);
    expect(normalizeActiveStop(Number.NaN, 3)).toBe(-1);
    expect(normalizeActiveStop(undefined, 3)).toBe(-1);
    expect(normalizeActiveMatra(7)).toBe(7);
    expect(normalizeActiveMatra(8)).toBe(-1);
    expect(normalizeActiveMatra(Number.NaN)).toBe(-1);
    expect(normalizeMatras([0, 0, 4, 9, -1, 2.5])).toEqual([0, 4]);
  });

  it("App clears route/playhead highlights on playback end and screen change", () => {
    const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
    expect(app).toContain("setActiveStop(-1); // highlight clears");
    expect(app).toContain('if (screen !== "capsule") setActiveStop(-1);');
    expect(app).toContain("setHitMatras([]);");
  });
});
