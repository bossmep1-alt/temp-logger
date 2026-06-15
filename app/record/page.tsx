"use client";
/* ── app/record/page.tsx ── */
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import TopBar      from "@/components/TopBar";
import BottomNav   from "@/components/BottomNav";
import TempInput   from "@/components/TempInput";
import CameraCapture from "@/components/CameraCapture";
import { C, TH_MONTHS, toBE, today, autoSess, nowTime, DEFAULT_APPS_SCRIPT_URL } from "@/lib/constants";
import { LS }       from "@/lib/storage";
import { getFridges, recordTemp } from "@/lib/api";
import type { Fridge, Session } from "@/lib/types";

function RecordContent() {
  const params  = useSearchParams();
  const qrFrid  = params.get("fridge") ?? "";
  const t       = today();

  // ── All state must be declared before any conditional return ──
  const [apiUrl]              = useState(() => LS.get<string>("tlApiUrl", DEFAULT_APPS_SCRIPT_URL));
  const [fridges, setFridges] = useState<Fridge[]>(() => LS.get<Fridge[]>("tlFridges", []));
  const [fid,    setFid]      = useState(() => qrFrid || LS.get<string>("tlFid", ""));
  const [sess,   setSess]     = useState<Session>(autoSess());
  const [fzT,    setFzT]      = useState("");
  const [fdT,    setFdT]      = useState("");
  const [time,   setTime]     = useState(nowTime());
  const [rec,    setRec]      = useState(() => LS.get<string>("tlRecorder", ""));
  const [busy,   setBusy]     = useState(false);
  const [result, setResult]   = useState<{ type: "ok"|"err"; msg: string; warnings?: string[] } | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ── All useEffect must be declared before any conditional return ──
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;
    if (fridges.length === 0 && apiUrl) {
      getFridges(apiUrl).then(list => {
        setFridges(list);
        LS.set("tlFridges", list);
        if (!fid && list.length > 0) setFid(list[0].id);
      }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, apiUrl]);

  useEffect(() => {
    if (fid) LS.set("tlFid", fid);
  }, [fid]);

  // ── Derived values ──
  const fridge = fridges.find(f => f.id === fid);
  const sColor = sess === "morning" ? C.mornA : C.aftA;
  const sBg    = sess === "morning" ? C.morn  : C.aft;

  const handleAIResult = useCallback((freezer: number|null, fridge2: number|null) => {
    if (freezer !== null) setFzT(String(freezer));
    if (fridge2 !== null) setFdT(String(fridge2));
  }, [setFzT, setFdT]);

  async function submit() {
    if (!fid)          return setResult({ type: "err", msg: "เลือกตู้เย็นก่อน" });
    if (!fzT && !fdT)  return setResult({ type: "err", msg: "กรอกอุณหภูมิอย่างน้อย 1 ช่อง" });
    if (!rec.trim())   return setResult({ type: "err", msg: "กรอกชื่อผู้บันทึก" });

    if (!window.confirm("ยืนยันการบันทึกข้อมูลอุณหภูมิ?")) return;

    setBusy(true); setResult(null);
    try {
      const res = await recordTemp(apiUrl, {
        fridgeId: fid, session: sess,
        day: t.day, month: t.month, year: t.year,
        freezerTemp: fzT, fridgeTemp: fdT,
        time, recorder: rec,
      });
      setResult({ type: "ok", msg: "✅ บันทึกสำเร็จ!", warnings: res.warnings });
      setFzT(""); setFdT(""); setTime(nowTime()); setShowCamera(false);
    } catch (e) {
      setResult({ type: "err", msg: e instanceof Error ? e.message : "เกิดข้อผิดพลาด" });
    } finally {
      setBusy(false);
    }
  }

  // ── Conditional renders (after all hooks) ──
  if (!mounted) {
    return (
      <div style={{ padding: 32, textAlign: "center", color: C.muted }} className="animate-pulse">
        ⏳ กำลังโหลดแบบบันทึก...
      </div>
    );
  }

  if (!apiUrl) {
    return (
      <div style={{ padding: 24, textAlign: "center", color: C.muted, paddingTop: 60 }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔧</div>
        <div style={{ fontWeight: 700, fontSize: 16, color: C.txt, marginBottom: 6 }}>ยังไม่ได้ตั้งค่า</div>
        <div style={{ fontSize: 13 }}>ไปที่ ⚙️ ตั้งค่า เพื่อใส่ Apps Script URL ก่อน</div>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 480, margin: "0 auto" }} className="fade-in">

      {/* QR auto-select banner */}
      {qrFrid && fridge && (
        <div style={{
          background: "linear-gradient(135deg, #e8f5e9, #c8e6c9)",
          border: `1px solid ${C.pri}`,
          borderRadius: 11, padding: "10px 14px", marginBottom: 12,
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <span style={{ fontSize: 20 }}>🔲</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: C.pri }}>สแกน QR Code สำเร็จ</div>
            <div style={{ fontSize: 12, color: C.txt }}>เลือกตู้เย็น: <strong>{fridge.name}</strong> อัตโนมัติ</div>
          </div>
        </div>
      )}

      {/* Fridge selector */}
      <div className="card">
        <label className="lbl" htmlFor="select-fridge">🧊 ตู้เย็น</label>
        <select
          id="select-fridge"
          value={fid}
          onChange={e => setFid(e.target.value)}
          className="sel"
        >
          <option value="">-- เลือกตู้เย็น --</option>
          {fridges.map(f => <option key={f.id} value={f.id}>{f.name || f.id}</option>)}
        </select>
        {fridge && (
          <div style={{ fontSize: 11, color: C.muted, marginTop: 6, lineHeight: 1.6 }}>
            📍 {fridge.location || "ไม่ระบุ"}
            {fridge.type !== "refrigerator" && (fridge.freezerMin !== 0 || fridge.freezerMax !== 0) && <> &nbsp;|&nbsp; ❄️ {fridge.freezerMin}~{fridge.freezerMax}°C</>}
            {fridge.type !== "freezer" && (fridge.fridgeMin !== 0 || fridge.fridgeMax !== 0) && <> &nbsp;|&nbsp; 💧 {fridge.fridgeMin}~{fridge.fridgeMax}°C</>}
          </div>
        )}
      </div>

      {/* Session toggle */}
      <div className="card">
        <label className="lbl">⏰ รอบบันทึก</label>
        <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
          {([["morning", "🌅 เช้า"], ["afternoon", "🌆 บ่าย"]] as const).map(([v, label]) => (
            <button
              key={v}
              id={`btn-sess-${v}`}
              onClick={() => setSess(v)}
              style={{
                flex: 1, padding: "11px 8px",
                border: `2px solid ${sess === v ? sColor : C.bdr}`,
                borderRadius: 10,
                background: sess === v ? sBg : C.surf,
                color: sess === v ? sColor : C.muted,
                fontWeight: sess === v ? 700 : 400,
                cursor: "pointer", fontSize: 15,
                transition: "all .15s",
              }}
            >{label}</button>
          ))}
        </div>
        <div style={{ fontSize: 11, color: C.muted }}>
          วันที่ {t.day} {TH_MONTHS[t.month - 1]} พ.ศ. {toBE(t.year)}
        </div>
      </div>

      {/* AI Camera */}
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showCamera ? 12 : 0 }}>
          <label className="lbl" style={{ marginBottom: 0 }}>📷 AI อ่านตัวเลข</label>
          <button
            id="btn-toggle-camera"
            onClick={() => setShowCamera(s => !s)}
            style={{
              padding: "5px 12px",
              background: showCamera ? C.errL : "linear-gradient(135deg,#6366f1,#8b5cf6)",
              color: showCamera ? C.err : "#fff",
              border: "none", borderRadius: 7,
              fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}
          >
            {showCamera ? "✕ ปิด" : "เปิดกล้อง 📷"}
          </button>
        </div>
        {showCamera && <CameraCapture onResult={handleAIResult} />}
      </div>

      {/* Temperature inputs */}
      <div className="card">
        <label className="lbl">🌡️ อุณหภูมิ</label>
        <div style={{ display: "flex", gap: 14 }}>
          <TempInput
            id="input-freezer"
            label="ช่องแช่แข็ง" icon="❄️"
            value={fzT} onChange={setFzT}
            range={fridge ? { min: fridge.freezerMin, max: fridge.freezerMax } : null}
            disabled={fridge?.type === "refrigerator" || (fridge?.freezerMin === 0 && fridge?.freezerMax === 0)}
          />
          <TempInput
            id="input-fridge"
            label="ช่องแช่เย็น" icon="💧"
            value={fdT} onChange={setFdT}
            range={fridge ? { min: fridge.fridgeMin, max: fridge.fridgeMax } : null}
            disabled={fridge?.type === "freezer" || (fridge?.fridgeMin === 0 && fridge?.fridgeMax === 0)}
          />
        </div>
      </div>

      {/* Time & Recorder */}
      <div className="card">
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <label className="lbl" htmlFor="input-time">⏰ เวลา</label>
            <input id="input-time" type="time" value={time} onChange={e => setTime(e.target.value)} className="inp" />
          </div>
          <div style={{ flex: 2 }}>
            <label className="lbl" htmlFor="input-recorder">👤 ผู้บันทึก</label>
            <input
              id="input-recorder"
              type="text" value={rec}
              onChange={e => { setRec(e.target.value); LS.set("tlRecorder", e.target.value); }}
              placeholder="ชื่อ-สกุล"
              className="inp"
            />
          </div>
        </div>
      </div>

      {/* Result banner */}
      {result && (
        <div className={`alert ${result.type === "ok" ? "alert-ok" : "alert-err"} slide-up`}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{result.msg}</div>
          {result.warnings?.map((w, i) => (
            <div key={i} style={{ fontSize: 12, marginTop: 3, color: C.warn }}>⚠️ {w}</div>
          ))}
        </div>
      )}

      {/* Submit */}
      <button
        id="btn-submit"
        onClick={submit}
        disabled={busy}
        style={{
          width: "100%", padding: "16px",
          background: busy ? C.muted : `linear-gradient(135deg, ${C.priD}, ${C.pri})`,
          color: "#fff", border: "none", borderRadius: 14,
          fontSize: 16, fontWeight: 700, cursor: busy ? "not-allowed" : "pointer",
          boxShadow: busy ? "none" : "0 4px 16px rgba(11,83,148,.35)",
          transition: "all .15s",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}
      >
        {busy ? <><span className="animate-spin">⏳</span> กำลังบันทึก...</> : "💾 บันทึกอุณหภูมิ"}
      </button>

      <div style={{ height: 80 }} /> {/* bottom nav spacing */}
    </div>
  );
}

export default function RecordPage() {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: 68 }}>
      <TopBar />
      <Suspense fallback={<div style={{ padding: 32, textAlign: "center", color: C.muted }}>⏳ กำลังโหลด...</div>}>
        <RecordContent />
      </Suspense>
      <BottomNav />
    </div>
  );
}
