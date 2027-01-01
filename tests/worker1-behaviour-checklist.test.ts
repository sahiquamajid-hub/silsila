import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RouteMap, sanitizeStops, MAX_ROUTE_STOPS } from "../src/ui/RouteMap.tsx";
import { TaalRing, condenseCentreLabel, CENTRE_LABEL_MAX } from "../src/ui/TaalRing.tsx";
import { CapsuleScreen } from "../src/app/CapsuleScreen.tsx";
import { TihaiScreen } from "../src/app/screens.tsx";
import type { Mehfil } from "../src/app/types-proposed.ts";

/**
 * Worker 1 behaviour checklist (arrived 2027-01-01): observable behaviours
 * to confirm in the reconstructed app before the next branch push.
 */
const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");

const layer = (role: "dholak" | "harmonium" | "taali", playerName: string, areaLabel: string) => ({
  role, events: [], playerName, areaLabel, createdAt: "2027-01-01T00:00:00.000Z",
});

describe("1. four harmonium pads in one row at 360px", () => {
  it("pads never wrap and flex to fit the 320px content width", () => {
    const css = read("../src/ui/tokens.css");
    expect(css).toMatch(/\.tap-pads \{[^}]*flex-wrap: nowrap/);
    expect(css).toMatch(/\.tap-pad \{ flex: 1 1 0; \}/);
    expect(css).toMatch(/\.tap-pad \{\s*\n?\s*min-width: 0;/);
    // 360px viewport - 2x20px screen padding - 3x12px gaps = 284px for
    // 4 pads => 71px each, above the 44px minimum target.
    const padWidth = (360 - 2 * 20 - 3 * 12) / 4;
    expect(padWidth).toBe(71);
    expect(padWidth).toBeGreaterThanOrEqual(44);
  });
});

describe("2. Urdu capsule rows RTL, tihai route order preserved", () => {
  const mehfil: Mehfil = {
    id: "m1",
    createdAt: "2027-01-01T00:00:00.000Z",
    layers: [
      layer("dholak", "رفیق بھائی", "صدر"),
      layer("harmonium", "شازیہ", "لیاری"),
      layer("taali", "نانی", "نارتھ ناظم آباد"),
    ],
  };

  it("capsule rows isolate each Urdu name/area in <bdi> (own direction)", () => {
    const html = renderToStaticMarkup(
      createElement(CapsuleScreen, {
        mehfil, activeStop: -1,
        onReplay: () => {}, onShare: () => {},
      }),
    );
    expect(html).toContain("<bdi>رفیق بھائی</bdi>");
    expect(html).toContain("<bdi>صدر</bdi>");
    expect(html).toContain("<bdi>شازیہ</bdi>");
    // Row order is layer order: Saddar row before Lyari before Nazimabad.
    expect(html.indexOf("رفیق بھائی")).toBeLessThan(html.indexOf("شازیہ"));
    expect(html.indexOf("شازیہ")).toBeLessThan(html.indexOf("نانی"));
  });

  it("tihai screen keeps route order and shows only the first 3 layers", () => {
    const bad = {
      ...mehfil,
      layers: [...mehfil.layers, layer("taali", "چوتھا", "اضافی")],
    } as Mehfil;
    const html = renderToStaticMarkup(
      createElement(TihaiScreen, { mehfil: bad, phrase: 1, onPlay: () => {}, onSkip: () => {} }),
    );
    expect(html.indexOf("رفیق بھائی")).toBeLessThan(html.indexOf("شازیہ"));
    expect(html.indexOf("شازیہ")).toBeLessThan(html.indexOf("نانی"));
    expect(html).not.toContain("چوتھا");
  });
});

describe("3. bad payload 4th stop: only first 3, no crash, names condense", () => {
  const stops = [
    { areaLabel: "Saddar", playerName: "Rafiq Bhai With A Very Long Name Indeed" },
    { areaLabel: "Lyari", playerName: "Shazia" },
    { areaLabel: "North Nazimabad", playerName: "Nani" },
    { areaLabel: "Fourth Area", playerName: "Fourth Player" },
  ];

  it("sanitizeStops caps at the first 3 stops", () => {
    expect(MAX_ROUTE_STOPS).toBe(3);
    expect(sanitizeStops(stops)).toEqual(stops.slice(0, 3));
  });

  it("map renders 3 stops, 4th absent, long name condensed inside map", () => {
    const html = renderToStaticMarkup(createElement(RouteMap, { stops, activeStop: -1 }));
    expect(html.match(/class="route-stop"/g)).toHaveLength(3);
    expect(html).not.toContain("Fourth Player");
    expect(html).not.toContain("Fourth Area");
    // Long player name is truncated with ellipsis in the SVG text…
    expect(html).toContain("Rafiq Bhai With A…");
    // …while the full name stays in aria-label/title.
    expect(html).toContain("Rafiq Bhai With A Very Long Name Indeed in Saddar");
  });
});

describe("4. save-error Try saving again behaviour", () => {
  it("label is always 'Try saving again'; lost take -> review, kept take -> retry save", () => {
    const app = read("../src/app/App.tsx");
    expect(app).toContain('retryLabel="Try saving again"');
    expect(app).toContain('if (!pending) { setScreen("review"); return; }');
    expect(app).toContain("await attemptSave(pending)");
  });
});

describe("5. no stop lit after route playback ends", () => {
  it("App clears activeStop in finally; map with -1 lights nothing", () => {
    const app = read("../src/app/App.tsx");
    expect(app).toMatch(/playRoute\(mehfil, setActiveStop\);\s*\} finally \{\s*setActiveStop\(-1\);/);
    const stops = [
      { areaLabel: "Saddar", playerName: "Rafiq" },
      { areaLabel: "Lyari", playerName: "Shazia" },
    ];
    const idle = renderToStaticMarkup(createElement(RouteMap, { stops, activeStop: -1 }));
    expect(idle).not.toContain("route-stop--active");
    const playing = renderToStaticMarkup(createElement(RouteMap, { stops, activeStop: 1 }));
    expect(playing.match(/route-stop--active/g)).toHaveLength(1);
  });
});

describe("6. ring centre label longer than ~16 chars condenses", () => {
  it("condenseCentreLabel caps at 16 chars with ellipsis", () => {
    expect(CENTRE_LABEL_MAX).toBe(16);
    expect(condenseCentreLabel("Cycle 1 of 2")).toBe("Cycle 1 of 2");
    expect(condenseCentreLabel("1234567890123456")).toBe("1234567890123456");
    const long = condenseCentreLabel("A very long centre label here");
    expect(long).toBeDefined();
    expect(long!.length).toBeLessThanOrEqual(16);
    expect(long!.endsWith("…")).toBe(true);
    expect(condenseCentreLabel(undefined)).toBeUndefined();
    expect(condenseCentreLabel("   ")).toBeUndefined();
  });

  it("ring renders condensed label, full text kept in <title>", () => {
    const html = renderToStaticMarkup(
      createElement(TaalRing, { centreLabel: "A very long centre label here" }),
    );
    expect(html).toContain("<title>A very long centre label here</title>");
    expect(html).toContain("A very long cen…");
  });
});

describe("7. empty route screen-reader announcement", () => {
  it("empty map aria-label is exactly 'Route: no layers yet'", () => {
    const html = renderToStaticMarkup(createElement(RouteMap, { stops: [] }));
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Route: no layers yet"');
  });
});
