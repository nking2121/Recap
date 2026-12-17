/** The readings on a PCR's vital signs, in the order they are shown. */
export const VITAL_READINGS = [
  { key: "hr", label: "Heart Rate", short: "HR", unit: "bpm", example: "80" },
  { key: "bp_systolic", label: "BP Systolic", short: "BP Sys", unit: "mmHg", example: "120" },
  { key: "bp_diastolic", label: "BP Diastolic", short: "BP Dia", unit: "mmHg", example: "80" },
  { key: "rr", label: "Respiratory Rate", short: "RR", unit: "/min", example: "16" },
  { key: "spo2", label: "SpO2", short: "SpO2", unit: "%", example: "98" },
  { key: "etco2", label: "EtCO2", short: "EtCO2", unit: "mmHg", example: "35" },
  { key: "bgl", label: "Blood Glucose", short: "BGL", unit: "mg/dL", example: "100" },
  { key: "temp", label: "Temperature", short: "Temp", unit: "°F", example: "98.6" },
  { key: "gcs", label: "GCS", short: "GCS", unit: "", example: "15" },
] as const;

export type VitalReadings = Partial<Record<(typeof VITAL_READINGS)[number]["key"], string>>;
export type VitalSet = VitalReadings & { id: string; time: string };

export const hasReading = (vitals: VitalReadings) => VITAL_READINGS.some(({ key }) => vitals[key]?.trim());

const minutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute || 0;
};

/** Earliest first. Only times are recorded, so a call that runs past midnight is taken to start after the longest gap. */
export function sortVitals(sets: VitalSet[]): VitalSet[] {
  const sorted = [...sets].sort((a, b) => minutes(a.time) - minutes(b.time));
  let start = 0;
  let longest = -1;
  sorted.forEach((set, index) => {
    const previous = index ? minutes(sorted[index - 1].time) : minutes(sorted[sorted.length - 1].time) - 24 * 60;
    const gap = minutes(set.time) - previous;
    if (gap > longest) [start, longest] = [index, gap];
  });
  return [...sorted.slice(start), ...sorted.slice(0, start)];
}

/** Reads a PCR's saved vital signs. Older PCRs have no time inside each set: there the key is the time. */
export function readVitals(saved: unknown): VitalSet[] {
  if (!saved || typeof saved !== "object") return [];
  return sortVitals(Object.entries(saved).map(([id, vitals]) => ({
    ...Object.fromEntries(VITAL_READINGS.map(({ key }) => [key, String(vitals?.[key] ?? "")])),
    id,
    // Older PCRs wrote midnight as 24:00
    time: String(vitals?.time ?? id).replace(/^24:/, "00:"),
  })));
}

/** The form PCRs are saved in: one entry per set, so two sets taken in the same minute are both kept. */
export const writeVitals = (sets: VitalSet[]): Record<string, Omit<VitalSet, "id">> =>
  Object.fromEntries(sets.map(({ id, ...vitals }) => [id, vitals]));
