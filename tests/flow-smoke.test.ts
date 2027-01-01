import { describe, expect, it } from "vitest";
import { createMockSilsilaClient } from "../src/data/mock.ts";

const ev = (role: string, sound: string) => [{ t_ms: 0, role, sound, raw_offset_ms: 5 }] as never;

describe("local chain flow: create -> share -> add -> add -> complete", () => {
  it("completes Saddar -> Lyari -> North Nazimabad and locks rules", async () => {
    const c = createMockSilsilaClient({ storageKey: null, playerSecret: "p1" });
    const m1 = await c.createMehfil({ role: "dholak", playerName: "Rafiq Bhai", areaLabel: "Saddar", events: ev("dholak", "dha") });
    expect(m1.ok).toBe(true); if (!m1.ok) return;
    c.setPlayerSecret("p2");
    const m2 = await c.addLayer(m1.id, m1.version, { role: "harmonium", playerName: "Shazia", areaLabel: "Lyari", events: ev("harmonium", "sa") }, "k2");
    expect(m2.ok).toBe(true); if (!m2.ok) return;
    const dup = await c.addLayer(m1.id, m2.version, { role: "harmonium", playerName: "Shazia", areaLabel: "Lyari", events: ev("harmonium", "sa") }, "k2");
    expect(dup.ok && dup.duplicate).toBe(true);
    c.setPlayerSecret("p3");
    const m3 = await c.addLayer(m1.id, m2.version, { role: "taali", playerName: "Nani", areaLabel: "North Nazimabad", events: ev("taali", "taali") }, "k3");
    expect(m3.ok).toBe(true); if (!m3.ok) return;
    expect(m3.status).toBe("complete");
    expect(m3.layers.map((l) => l.areaLabel)).toEqual(["Saddar", "Lyari", "North Nazimabad"]);
    const loaded = await c.getMehfil(m1.id);
    expect(loaded.ok && loaded.layers.length).toBe(3);
  });
});
