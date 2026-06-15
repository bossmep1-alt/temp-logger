"use client";
/* ── app/view/page.tsx ── */
import { useCallback, useEffect, useMemo, useState } from "react";
import TopBar    from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import { C, TH_MONTHS, toBE, today, daysIn, DEFAULT_APPS_SCRIPT_URL } from "@/lib/constants";
import { LS }   from "@/lib/storage";
import { getMonthData, recordTemp } from "@/lib/api";
import type { Fridge, MonthData } from "@/lib/types";

const GROUPS = [
  { key: "morning" as const,   label: "เช้า",  bg: "#e8f4fd", ac: "#1565c0",
    fields: [
      { k: "freezer" as const, l: "❄️ แช่แข็ง", t: "fz" as const },
      { k: "fridge"  as const, l: "💧 แช่เย็น",  t: "fd" as const },
      { k: "time"    as const, l: "⏰ เวลา" },
      { k: "recorder"as const, l: "👤 ผู้บันทึก" },
    ]},
  { key: "afternoon" as const, label: "บ่าย", bg: "#fef9e7", ac: "#c45100",
    fields: [
      { k: "freezer" as const, l: "❄️ แช่แข็ง", t: "fz" as const },
      { k: "fridge"  as const, l: "💧 แช่เย็น",  t: "fd" as const },
      { k: "time"    as const, l: "⏰ เวลา" },
      { k: "recorder"as const, l: "👤 ผู้บันทึก" },
    ]},
] as const;

/* ═══════════════════════════════════════════
   SVG LINE CHART COMPONENT
═══════════════════════════════════════════ */
interface ChartSeries {
  label: string;
  color: string;
  dash?: string;
  points: (number | null)[];
}

function LineChart({
  series,
  days,
  minBound,
  maxBound,
}: {
  series: ChartSeries[];
  days: number;
  minBound?: number;
  maxBound?: number;
}) {
  const W = 820, H = 320, PAD = { t: 24, r: 24, b: 40, l: 48 };
  const chartW = W - PAD.l - PAD.r;
  const chartH = H - PAD.t - PAD.b;

  // Determine y-axis range from actual data and bounds
  const allVals = series.flatMap(s => s.points).filter((v): v is number => v !== null);
  if (allVals.length === 0) return (
    <div style={{ textAlign: "center", color: C.muted, padding: 40 }}>ไม่มีข้อมูลในเดือนนี้</div>
  );

  const rangeVals = [...allVals];
  if (minBound !== undefined) rangeVals.push(minBound);
  if (maxBound !== undefined) rangeVals.push(maxBound);

  const rawMin = Math.min(...rangeVals);
  const rawMax = Math.max(...rangeVals);
  const pad = Math.max((rawMax - rawMin) * 0.15, 2);
  const yMin = Math.floor(rawMin - pad);
  const yMax = Math.ceil(rawMax + pad);
  const yRange = yMax - yMin || 1;

  const xStep = chartW / Math.max(days - 1, 1);
  const toX = (d: number) => PAD.l + d * xStep;             // d = 0-based day index
  const toY = (v: number) => PAD.t + chartH - ((v - yMin) / yRange) * chartH;

  // Y grid lines
  const yTicks: number[] = [];
  const step = Math.ceil(yRange / 6);
  for (let v = Math.ceil(yMin); v <= yMax; v += step) yTicks.push(v);

  // Build polyline path for each series
  const buildPath = (pts: (number | null)[]) => {
    let d = "";
    pts.forEach((v, i) => {
      if (v === null) return;
      const x = toX(i), y = toY(v);
      d += d === "" ? `M${x},${y}` : ` L${x},${y}`;
    });
    return d;
  };

  // Reference lines (fridge/freezer bounds)
  const refLines = [];
  if (minBound !== undefined) refLines.push({ v: minBound, color: "#dc2626", label: `Min ${minBound}°` });
  if (maxBound !== undefined) refLines.push({ v: maxBound, color: "#dc2626", label: `Max ${maxBound}°` });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxHeight: 340, overflow: "visible" }}>
      {/* Grid lines */}
      {yTicks.map(v => (
        <g key={v}>
          <line
            x1={PAD.l} x2={W - PAD.r}
            y1={toY(v)} y2={toY(v)}
            stroke="#e2e8f0" strokeWidth={1}
          />
          <text x={PAD.l - 6} y={toY(v) + 4} textAnchor="end" fontSize={10} fill={C.muted}>
            {v}°
          </text>
        </g>
      ))}

      {/* Reference bound lines */}
      {refLines.map(r => r.v >= yMin && r.v <= yMax ? (
        <g key={r.label}>
          <line
            x1={PAD.l} x2={W - PAD.r}
            y1={toY(r.v)} y2={toY(r.v)}
            stroke={r.color} strokeWidth={1.5} strokeDasharray="6 3"
          />
        </g>
      ) : null)}

      {/* X axis day labels */}
      {Array.from({ length: days }, (_, i) => {
        if (days <= 15 || (i + 1) % 5 === 0 || i === 0) {
          return (
            <text key={i} x={toX(i)} y={H - PAD.b + 14} textAnchor="middle" fontSize={10} fill={C.muted}>
              {i + 1}
            </text>
          );
        }
        return null;
      })}

      {/* Axes */}
      <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} stroke="#cbd5e1" strokeWidth={1.5} />
      <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} stroke="#cbd5e1" strokeWidth={1.5} />

      {/* Series lines + dots */}
      {series.map(s => {
        const path = buildPath(s.points);
        if (!path) return null;
        return (
          <g key={s.label}>
            <path
              d={path}
              fill="none"
              stroke={s.color}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dash}
              style={{ filter: `drop-shadow(0 1px 2px ${s.color}55)` }}
            />
            {s.points.map((v, i) => v !== null ? (
              <circle key={i} cx={toX(i)} cy={toY(v)} r={3.5} fill={s.color} opacity={0.85}>
                <title>{`วันที่ ${i + 1}: ${v}°C`}</title>
              </circle>
            ) : null)}
          </g>
        );
      })}
    </svg>
  );
}

/* ═══════════════════════════════════════════
   TOGGLE PILL
═══════════════════════════════════════════ */
function TogglePill({
  label, color, dash, active, onClick,
}: { label: string; color: string; dash?: boolean; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "5px 12px", borderRadius: 99, cursor: "pointer",
        border: `2px solid ${color}`,
        background: active ? color : "transparent",
        color: active ? "#fff" : color,
        fontSize: 12, fontWeight: 700, transition: "all .15s",
        opacity: active ? 1 : 0.55,
      }}
    >
      <span style={{
        display: "inline-block", width: 22, height: 3,
        background: active ? "#fff" : color,
        borderRadius: 2,
        borderTop: dash ? `3px dashed ${active ? "#fff" : color}` : undefined,
      }} />
      {label}
    </button>
  );
}

/* ═══════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════ */
export default function ViewPage() {
  const t = today();
  const [mounted, setMounted] = useState(false);
  const [apiUrl]   = useState(() => LS.get<string>("tlApiUrl", DEFAULT_APPS_SCRIPT_URL));
  const [fridges]  = useState<Fridge[]>(() => LS.get<Fridge[]>("tlFridges", []));
  const [fid, setFid]     = useState(() => fridges[0]?.id || "");
  const [month, setMonth] = useState(t.month);
  const [year,  setYear]  = useState(t.year);
  const [data,  setData]  = useState<MonthData | null>(null);
  const [fridge, setFridge] = useState<Fridge | undefined>(undefined);
  const [busy,  setBusy]  = useState(false);
  const [err,   setErr]   = useState("");

  // Edit states
  const [editCell, setEditCell] = useState<{ day: number; session: "morning" | "afternoon" } | null>(null);
  const [editFreezer, setEditFreezer] = useState("");
  const [editFridge, setEditFridge] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editRecorder, setEditRecorder] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveErr, setSaveErr] = useState("");

  // Chart states
  const [showChart, setShowChart] = useState(false);
  const [showFzMorn, setShowFzMorn] = useState(true);
  const [showFzAft,  setShowFzAft]  = useState(true);
  const [showFdMorn, setShowFdMorn] = useState(true);
  const [showFdAft,  setShowFdAft]  = useState(true);

  useEffect(() => { setMounted(true); }, []);

  const startEdit = (day: number, session: "morning" | "afternoon") => {
    if (!data) return;
    const entry = data[session]?.[day];
    setEditCell({ day, session });
    setEditFreezer(entry?.freezer !== undefined && entry?.freezer !== null ? String(entry.freezer) : "");
    setEditFridge(entry?.fridge !== undefined && entry?.fridge !== null ? String(entry.fridge) : "");
    setEditTime(entry?.time !== undefined && entry?.time !== null ? String(entry.time) : "");
    setEditRecorder(entry?.recorder !== undefined && entry?.recorder !== null ? String(entry.recorder) : "");
    setSaveErr("");
    setSaveBusy(false);
  };

  const closeEdit = () => setEditCell(null);

  const saveChanges = async () => {
    if (!editCell || !apiUrl || !fid) return;
    if (!window.confirm(`ยืนยันการแก้ไขข้อมูล วันที่ ${editCell.day} รอบ ${editCell.session === "morning" ? "เช้า" : "บ่าย"}?`)) return;
    setSaveBusy(true);
    setSaveErr("");
    try {
      await recordTemp(apiUrl, {
        fridgeId: fid,
        month, year,
        day: editCell.day,
        session: editCell.session,
        freezerTemp: editFreezer,
        fridgeTemp: editFridge,
        time: editTime,
        recorder: editRecorder,
      });
      setData(prev => {
        if (!prev) return prev;
        const next = { ...prev };
        const sessData = { ...(next[editCell.session] || {}) };
        const fzNum = parseFloat(editFreezer);
        const fdNum = parseFloat(editFridge);
        sessData[editCell.day] = {
          freezer: editFreezer !== "" && !isNaN(fzNum) ? fzNum : editFreezer,
          fridge: editFridge !== "" && !isNaN(fdNum) ? fdNum : editFridge,
          time: editTime,
          recorder: editRecorder,
        };
        next[editCell.session] = sessData;
        return next;
      });
      setEditCell(null);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaveBusy(false);
    }
  };

  const load = useCallback(async () => {
    if (!fid || !apiUrl) return;
    setBusy(true); setErr(""); setData(null);
    try {
      const r = await getMonthData(apiUrl, fid, month, year);
      setFridge(r.fridge);
      setData(r.data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally { setBusy(false); }
  }, [apiUrl, fid, month, year]);

  useEffect(() => { load(); }, [load]);

  const days = daysIn(month, year);

  function oor(val: string | number | undefined, type: "fz"|"fd") {
    if (!fridge || val === "" || val === undefined || val === null) return false;
    const n = parseFloat(String(val));
    if (isNaN(n)) return false;
    return type === "fz"
      ? (n < fridge.freezerMin || n > fridge.freezerMax)
      : (n < fridge.fridgeMin  || n > fridge.fridgeMax);
  }

  function prevMonth() {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  // Build chart series from data
  const chartSeries = useMemo<ChartSeries[]>(() => {
    if (!data) return [];
    const series: ChartSeries[] = [];
    const useFreezer = fridge && !(fridge.type === "refrigerator" || (fridge.freezerMin === 0 && fridge.freezerMax === 0));
    const useFridge  = fridge && !(fridge.type === "freezer" || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0));

    if (useFreezer && showFzMorn) {
      series.push({
        label: "❄️ แช่แข็ง (เช้า)",
        color: "#2563eb",
        points: Array.from({ length: days }, (_, i) => {
          const v = data.morning?.[i + 1]?.freezer;
          return (v !== "" && v !== undefined && v !== null && v !== "—") ? parseFloat(String(v)) : null;
        }),
      });
    }
    if (useFreezer && showFzAft) {
      series.push({
        label: "❄️ แช่แข็ง (บ่าย)",
        color: "#7c3aed",
        dash: "6 3",
        points: Array.from({ length: days }, (_, i) => {
          const v = data.afternoon?.[i + 1]?.freezer;
          return (v !== "" && v !== undefined && v !== null && v !== "—") ? parseFloat(String(v)) : null;
        }),
      });
    }
    if (useFridge && showFdMorn) {
      series.push({
        label: "💧 แช่เย็น (เช้า)",
        color: "#059669",
        points: Array.from({ length: days }, (_, i) => {
          const v = data.morning?.[i + 1]?.fridge;
          return (v !== "" && v !== undefined && v !== null && v !== "—") ? parseFloat(String(v)) : null;
        }),
      });
    }
    if (useFridge && showFdAft) {
      series.push({
        label: "💧 แช่เย็น (บ่าย)",
        color: "#d97706",
        dash: "6 3",
        points: Array.from({ length: days }, (_, i) => {
          const v = data.afternoon?.[i + 1]?.fridge;
          return (v !== "" && v !== undefined && v !== null && v !== "—") ? parseFloat(String(v)) : null;
        }),
      });
    }
    return series;
  }, [data, days, fridge, showFzMorn, showFzAft, showFdMorn, showFdAft]);

  const useFreezer = fridge && !(fridge.type === "refrigerator" || (fridge.freezerMin === 0 && fridge.freezerMax === 0));
  const useFridgeComp  = fridge && !(fridge.type === "freezer" || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0));

  if (!mounted) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: 68 }}>
        <TopBar />
        <div style={{ padding: 16, maxWidth: 540, margin: "0 auto", textAlign: "center", color: C.muted, paddingTop: 60 }} className="animate-pulse">
          ⏳ กำลังโหลดตารางข้อมูล...
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: 68 }}>
      <TopBar />
      <div style={{ padding: 16, maxWidth: 1400, margin: "0 auto" }} className="fade-in">

        {/* Wrapper for top selectors */}
        <div style={{ maxWidth: 600, margin: "0 auto 16px auto" }}>
          {/* Fridge selector */}
          <div className="card">
            <label className="lbl" htmlFor="view-fridge">🧊 ตู้เย็น</label>
            <select id="view-fridge" value={fid} onChange={e => setFid(e.target.value)} className="sel">
              {fridges.map(f => <option key={f.id} value={f.id}>{f.name || f.id}</option>)}
            </select>
          </div>

          {/* Month navigator */}
          <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 0 }}>
            <button
              id="btn-prev-month"
              onClick={prevMonth}
              style={{ padding: "8px 20px", background: C.priL, color: C.pri, border: "none", borderRadius: 9, fontSize: 20, cursor: "pointer", fontWeight: 700 }}
            >‹</button>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontWeight: 800, fontSize: 19, color: C.txt }}>{TH_MONTHS[month - 1]}</div>
              <div style={{ fontSize: 12, color: C.muted }}>พ.ศ. {toBE(year)}</div>
            </div>
            <button
              id="btn-next-month"
              onClick={nextMonth}
              style={{ padding: "8px 20px", background: C.priL, color: C.pri, border: "none", borderRadius: 9, fontSize: 20, cursor: "pointer", fontWeight: 700 }}
            >›</button>
          </div>

          {/* 📈 Chart Button */}
          {!busy && data && (
            <button
              id="btn-show-chart"
              onClick={() => setShowChart(true)}
              style={{
                marginTop: 10,
                width: "100%",
                padding: "11px 18px",
                background: `linear-gradient(135deg, ${C.priD} 0%, ${C.pri} 100%)`,
                color: "#fff",
                border: "none",
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: `0 4px 14px ${C.pri}44`,
                transition: "opacity .15s, transform .1s",
              }}
              onMouseOver={e => (e.currentTarget.style.opacity = "0.88")}
              onMouseOut={e => (e.currentTarget.style.opacity = "1")}
            >
              <span style={{ fontSize: 20 }}>📈</span>
              ดูกราฟอุณหภูมิประจำเดือน
            </button>
          )}

          {/* States */}
          {err  && <div className="alert alert-err" style={{ marginTop: 12, marginBottom: 0 }}>⚠️ {err}</div>}
          {busy && <div style={{ textAlign: "center", color: C.muted, padding: 20 }} className="animate-pulse">⏳ กำลังโหลด...</div>}

          {!busy && data === null && !err && (
            <div className="card" style={{ textAlign: "center", padding: 32, color: C.muted, marginTop: 12, marginBottom: 0 }}>
              <div style={{ fontSize: 44, marginBottom: 8 }}>📭</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>ยังไม่มีข้อมูลเดือนนี้</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>เริ่มบันทึกได้ที่แท็บ 📝 บันทึก</div>
            </div>
          )}
        </div>

        {/* Data table */}
        {!busy && data && (
          <div style={{
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
            borderRadius: 10,
            boxShadow: "0 1px 4px rgba(0,0,0,.07)",
            width: "fit-content",
            maxWidth: "100%",
            margin: "0 auto"
          }}>
            <table style={{ borderCollapse: "collapse", fontSize: 11, minWidth: Math.max(600, days * 29 + 150) }}>
              <thead>
                <tr>
                  <th className="th-cell" style={{ minWidth: 36 }} colSpan={2}>รอบ / ข้อมูล</th>
                  {Array.from({ length: days }, (_, i) => (
                    <th key={i} className="th-cell" style={{ width: 29, fontSize: 10, padding: "5px 2px" }}>{i + 1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GROUPS.map((g, gi) => [
                  gi > 0 && (
                    <tr key="sep">
                      <td colSpan={days + 2} style={{ height: 4, background: "#d1d5db", padding: 0, border: "none" }} />
                    </tr>
                  ),
                  g.fields.map((field, fi) => {
                    const fieldDisabled =
                      (fridge?.type === "refrigerator" && field.k === "freezer") ||
                      (fridge?.type === "freezer" && field.k === "fridge") ||
                      (field.k === "freezer" && fridge?.freezerMin === 0 && fridge?.freezerMax === 0) ||
                      (field.k === "fridge" && fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0);
                    return (
                      <tr key={g.key + fi} style={{ background: fieldDisabled ? "#f1f5f9" : fi % 2 === 0 ? g.bg : C.surf, opacity: fieldDisabled ? 0.75 : 1 }}>
                        {fi === 0 && (
                          <td rowSpan={4} style={{
                            ...({ padding: "2px 4px", border: `1px solid ${C.bdr}`, fontSize: 12, textAlign: "center", verticalAlign: "middle", minWidth: 28 }),
                            background: g.bg, color: g.ac, fontWeight: 800,
                          }}>{g.label}</td>
                        )}
                        <td className="td-cell" style={{
                          background: fieldDisabled ? "#e2e8f0" : fi % 2 === 0 ? "#f0f7ff" : "#fafcff",
                          color: fieldDisabled ? "#94a3b8" : undefined,
                          whiteSpace: "nowrap", padding: "3px 6px", textAlign: "left", fontSize: 10
                        }}>
                          {field.l} {fieldDisabled && <span style={{ fontSize: 9 }}>[ไม่ได้ใช้]</span>}
                        </td>
                        {Array.from({ length: days }, (_, di) => {
                          const entry = data[g.key]?.[di + 1];
                          const val   = entry?.[field.k] ?? "";
                          const bad   = !fieldDisabled && "t" in field && field.t && oor(val, field.t as "fz"|"fd");
                          return (
                            <td
                              key={di}
                              className={fieldDisabled ? "td-cell" : "td-cell td-cell-editable"}
                              style={{
                                background: fieldDisabled ? "#f1f5f9" : bad ? "#fee2e2" : undefined,
                                color:      fieldDisabled ? "#cbd5e1" : bad ? C.err     : C.txt,
                                fontWeight: bad && !fieldDisabled ? 700       : 400,
                                cursor:     fieldDisabled ? "not-allowed" : "pointer",
                              }}
                              onClick={fieldDisabled ? undefined : () => startEdit(di + 1, g.key)}
                              title={fieldDisabled ? undefined : `คลิกเพื่อแก้ไขข้อมูล วันที่ ${di + 1} รอบ ${g.label}`}
                            >
                              {fieldDisabled ? "—" : val !== "" && val !== undefined && val !== null ? String(val) : ""}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                ])}
              </tbody>
            </table>
          </div>
        )}

        {fridge && (
          <div style={{ marginTop: 8, fontSize: 11, color: C.muted, textAlign: "center" }}>
            🔴 เซลล์สีแดง = อุณหภูมิออกนอกช่วง ({
              fridge.type === "refrigerator" || (fridge.freezerMin === 0 && fridge.freezerMax === 0) ? (
                <>💧 {fridge.fridgeMin}~{fridge.fridgeMax}°C</>
              ) : fridge.type === "freezer" || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0) ? (
                <>❄️ {fridge.freezerMin}~{fridge.freezerMax}°C</>
              ) : (
                <>❄️ {fridge.freezerMin}~{fridge.freezerMax}°C | 💧 {fridge.fridgeMin}~{fridge.fridgeMax}°C</>
              )
            })
          </div>
        )}
      </div>

      {/* ═══════════ CHART MODAL ═══════════ */}
      {showChart && (
        <div
          style={{
            position: "fixed", inset: 0,
            background: "rgba(8,50,9,0.55)",
            backdropFilter: "blur(6px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 2000, padding: 16,
          }}
          onClick={() => setShowChart(false)}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 22,
              width: "100%",
              maxWidth: 920,
              maxHeight: "90vh",
              overflow: "auto",
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
              position: "relative",
              animation: "slideUp 0.25s ease",
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              background: `linear-gradient(135deg, ${C.priD}, ${C.pri})`,
              padding: "20px 24px 16px",
              borderRadius: "22px 22px 0 0",
              color: "#fff",
              display: "flex", alignItems: "flex-start", justifyContent: "space-between",
            }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 2 }}>
                  📈 กราฟอุณหภูมิ — {fridge?.name || fid}
                </div>
                <div style={{ fontSize: 13, opacity: 0.8 }}>
                  {TH_MONTHS[month - 1]} พ.ศ. {toBE(year)}
                </div>
              </div>
              <button
                onClick={() => setShowChart(false)}
                style={{
                  background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 99,
                  color: "#fff", fontSize: 20, width: 36, height: 36,
                  cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}
              >✕</button>
            </div>

            {/* Toggle pills */}
            <div style={{ padding: "14px 24px 0", display: "flex", flexWrap: "wrap", gap: 8 }}>
              {useFreezer && (
                <>
                  <TogglePill label="❄️ แช่แข็ง เช้า"  color="#2563eb" active={showFzMorn} onClick={() => setShowFzMorn(v => !v)} />
                  <TogglePill label="❄️ แช่แข็ง บ่าย"  color="#7c3aed" dash  active={showFzAft}  onClick={() => setShowFzAft(v  => !v)} />
                </>
              )}
              {useFridgeComp && (
                <>
                  <TogglePill label="💧 แช่เย็น เช้า"   color="#059669" active={showFdMorn} onClick={() => setShowFdMorn(v => !v)} />
                  <TogglePill label="💧 แช่เย็น บ่าย"   color="#d97706" dash  active={showFdAft}  onClick={() => setShowFdAft(v  => !v)} />
                </>
              )}
            </div>

            {/* Chart area */}
            <div style={{ padding: "12px 24px 24px" }}>
              <LineChart
                series={chartSeries}
                days={days}
                minBound={
                  (useFreezer && (showFzMorn || showFzAft)) ? fridge?.freezerMin :
                  (useFridgeComp && (showFdMorn || showFdAft)) ? fridge?.fridgeMin : undefined
                }
                maxBound={
                  (useFreezer && (showFzMorn || showFzAft)) ? fridge?.freezerMax :
                  (useFridgeComp && (showFdMorn || showFdAft)) ? fridge?.fridgeMax : undefined
                }
              />

              {/* Legend */}
              <div style={{
                display: "flex", flexWrap: "wrap", gap: "6px 16px",
                marginTop: 10, fontSize: 11, color: C.muted, justifyContent: "center",
              }}>
                {chartSeries.map(s => (
                  <span key={s.label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{
                      display: "inline-block", width: 20, height: 3,
                      background: s.color, borderRadius: 2,
                      borderTop: s.dash ? `3px dashed ${s.color}` : undefined,
                    }} />
                    {s.label}
                  </span>
                ))}
                {fridge && (
                  <>
                    {useFreezer && (
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ display: "inline-block", width: 20, height: 0, borderTop: "2px dashed #dc2626" }} />
                        ขอบเขต ❄️ {fridge.freezerMin}~{fridge.freezerMax}°C
                      </span>
                    )}
                    {useFridgeComp && (
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ display: "inline-block", width: 20, height: 0, borderTop: "2px dashed #dc2626" }} />
                        ขอบเขต 💧 {fridge.fridgeMin}~{fridge.fridgeMax}°C
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal Overlay */}
      {editCell && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
          padding: 16,
          backdropFilter: "blur(4px)"
        }} onClick={closeEdit}>
          <div style={{
            background: C.surf,
            borderRadius: 16,
            width: "100%",
            maxWidth: 400,
            padding: 24,
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)",
            position: "relative"
          }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 16px 0", fontSize: 18, fontWeight: 800, color: C.txt }}>
              ✏️ แก้ไขข้อมูล วันที่ {editCell.day}
            </h3>
            <div style={{ fontSize: 13, color: C.muted, marginBottom: 16 }}>
              ตู้เย็น: <strong>{fridge?.name || fid}</strong> | รอบ: <strong style={{ color: editCell.session === "morning" ? "#1565c0" : "#c45100" }}>{editCell.session === "morning" ? "เช้า" : "บ่าย"}</strong>
            </div>

            {saveErr && <div className="alert alert-err" style={{ marginBottom: 12 }}>⚠️ {saveErr}</div>}

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="lbl" style={{ color: (fridge?.type === "refrigerator" || (fridge?.freezerMin === 0 && fridge?.freezerMax === 0)) ? "#cbd5e1" : undefined }}>❄️ ช่องแช่แข็ง (°C)</label>
                <input
                  type="number" step="0.1" className="inp"
                  value={(fridge?.type === "refrigerator" || (fridge?.freezerMin === 0 && fridge?.freezerMax === 0)) ? "" : editFreezer}
                  onChange={e => setEditFreezer(e.target.value)}
                  placeholder={(fridge?.type === "refrigerator" || (fridge?.freezerMin === 0 && fridge?.freezerMax === 0)) ? "N/A (ไม่ได้ใช้งาน)" : "เช่น -20.5"}
                  disabled={saveBusy || fridge?.type === "refrigerator" || (fridge?.freezerMin === 0 && fridge?.freezerMax === 0)}
                />
              </div>
              <div>
                <label className="lbl" style={{ color: (fridge?.type === "freezer" || (fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0)) ? "#cbd5e1" : undefined }}>💧 ช่องแช่เย็น (°C)</label>
                <input
                  type="number" step="0.1" className="inp"
                  value={(fridge?.type === "freezer" || (fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0)) ? "" : editFridge}
                  onChange={e => setEditFridge(e.target.value)}
                  placeholder={(fridge?.type === "freezer" || (fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0)) ? "N/A (ไม่ได้ใช้งาน)" : "เช่น 4.2"}
                  disabled={saveBusy || fridge?.type === "freezer" || (fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0)}
                />
              </div>
              <div>
                <label className="lbl">⏰ เวลา</label>
                <input type="text" className="inp" value={editTime} onChange={e => setEditTime(e.target.value)} placeholder="เช่น 08:30" disabled={saveBusy} />
              </div>
              <div>
                <label className="lbl">👤 ผู้บันทึก</label>
                <input type="text" className="inp" value={editRecorder} onChange={e => setEditRecorder(e.target.value)} placeholder="ชื่อผู้บันทึก" disabled={saveBusy} />
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
              <button onClick={closeEdit} className="btn btn-ghost btn-full" disabled={saveBusy}>ยกเลิก</button>
              <button onClick={saveChanges} className="btn btn-pri btn-full" disabled={saveBusy}>
                {saveBusy ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .td-cell-editable { cursor: pointer; transition: all 0.15s ease; }
        .td-cell-editable:hover { background-color: #e2e8f0 !important; opacity: 0.9; }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}} />

      <BottomNav />
    </div>
  );
}
