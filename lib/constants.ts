/* ── lib/constants.ts ── */
export const TH_MONTHS = [
  "มกราคม","กุมภาพันธ์","มีนาคม","เมษายน","พฤษภาคม","มิถุนายน",
  "กรกฎาคม","สิงหาคม","กันยายน","ตุลาคม","พฤศจิกายน","ธันวาคม"
];

export const HOSPITAL_NAME  = "โรงพยาบาลศรีนครินทร์";
export const DEPT_NAME      = "งานห้องปฏิบัติการเวชศาสตร์ชันสูตร";
export const DOC_NUMBER     = "FM-CL-00-045-04";

export const DEFAULT_APPS_SCRIPT_URL =
  process.env.NEXT_PUBLIC_APPS_SCRIPT_URL || "";

export const DEFAULT_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/1lg7HczFBUG-rlzpTEcVC3-snDD6C3G6iFTUxYOOWwZU/edit?gid=1658105981#gid=1658105981";

// Design tokens
export const C = {
  bg:     "#f3f7f4",
  surf:   "#ffffff",
  pri:    "#016502",
  priL:   "#e8f5e9",
  priD:   "#083209",
  ok:     "#1e7e34",
  okL:    "#d4edda",
  warn:   "#b45309",
  warnL:  "#fef3c7",
  err:    "#c0392b",
  errL:   "#fdecea",
  morn:   "#e8f4fd",
  mornA:  "#1565c0",
  aft:    "#fef9e7",
  aftA:   "#c45100",
  txt:    "#1a2332",
  muted:  "#6c757d",
  bdr:    "#dee2e6",
} as const;

export const pad2  = (n: number) => String(n).padStart(2, "0");
export const toBE  = (y: number) => y + 543;
export const daysIn = (m: number, y: number) => new Date(y, m, 0).getDate();
export const nowTime = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};
export const autoSess = () =>
  new Date().getHours() < 12 ? "morning" : "afternoon";
export const today = () => {
  const d = new Date();
  return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
};
