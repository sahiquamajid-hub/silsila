import type { Mehfil } from "./types-proposed";

/** Mock data only — replaced by Worker 3 backend integration. */
export const exampleMehfil: Mehfil = {
  id: "example",
  isExample: true,
  createdAt: "2026-12-30T00:00:00.000Z",
  layers: [
    {
      role: "dholak",
      playerName: "Rafiq Bhai",
      areaLabel: "Saddar",
      createdAt: "2026-12-30T00:00:00.000Z",
      events: [
        { t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 12 },
        { t_ms: 1333, role: "dholak", sound: "na", raw_offset_ms: -20 },
        { t_ms: 2667, role: "dholak", sound: "dha", raw_offset_ms: 8 },
      ],
    },
    {
      role: "harmonium",
      playerName: "Shazia",
      areaLabel: "Lyari",
      createdAt: "2026-12-30T00:00:00.000Z",
      events: [
        { t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 5 },
        { t_ms: 2000, role: "harmonium", sound: "ga", raw_offset_ms: -11 },
      ],
    },
  ],
};

export const completeMehfil: Mehfil = {
  ...exampleMehfil,
  id: "mock-complete",
  isExample: false,
  elderLineUrl: undefined,
  layers: [
    ...exampleMehfil.layers,
    {
      role: "taali",
      playerName: "Nani",
      areaLabel: "North Nazimabad",
      createdAt: "2026-12-30T00:00:00.000Z",
      events: [
        { t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 3 },
        { t_ms: 2667, role: "taali", sound: "taali", raw_offset_ms: -6 },
      ],
    },
  ],
};

export const AREA_SUGGESTIONS = [
  "Clifton", "DHA", "Saddar", "PECHS", "Bahadurabad", "Gulshan-e-Iqbal",
  "Gulistan-e-Johar", "North Nazimabad", "Nazimabad", "Lyari", "Korangi",
  "Landhi", "Malir", "Shah Faisal", "Orangi", "Kemari",
  "Karachi se bahar", "Other",
]; // Head-approved chips; free-text area also allowed, label only
