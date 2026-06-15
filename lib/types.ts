/* ── lib/types.ts ── */
export interface Fridge {
  id:          string;
  name:        string;
  equipmentId: string;
  brand:       string;
  model:       string;
  location:    string;
  freezerMin:  number;
  freezerMax:  number;
  fridgeMin:   number;
  fridgeMax:   number;
  type?:       "both" | "refrigerator" | "freezer";
}

export type Session = "morning" | "afternoon";

export interface TempEntry {
  freezer:  number | string;
  fridge:   number | string;
  time:     string;
  recorder: string;
}

export interface MonthData {
  morning:   Record<number, TempEntry>;
  afternoon: Record<number, TempEntry>;
}

export interface MonthDataResponse {
  fridge: Fridge;
  data:   MonthData | null;
}

export interface RecordPayload {
  action:      "recordTemp";
  fridgeId:    string;
  session:     Session;
  day:         number;
  month:       number;
  year:        number;
  freezerTemp: string;
  fridgeTemp:  string;
  time:        string;
  recorder:    string;
}

export interface RecordResult {
  status:   "ok";
  warnings: string[];
}
