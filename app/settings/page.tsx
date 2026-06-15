"use client";
/* ── app/settings/page.tsx ── */
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import TopBar    from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import { C, DEFAULT_APPS_SCRIPT_URL, DEFAULT_SHEET_URL, DOC_NUMBER, DEPT_NAME } from "@/lib/constants";
import { LS }    from "@/lib/storage";
import { ping, saveFridge, getFridges, deleteFridge } from "@/lib/api";
import type { Fridge } from "@/lib/types";

const QRCodePanel = dynamic(() => import("@/components/QRCodePanel"), { ssr: false });

const emptyFridge = (): Fridge => ({
  id: "", name: "", equipmentId: "", brand: "Mitsubishi", model: "",
  location: "", freezerMin: -30, freezerMax: -15, fridgeMin: 2, fridgeMax: 8,
  type: "both",
});

export default function SettingsPage() {
  const [mounted, setMounted]  = useState(false);
  const [apiUrl,  setApiUrl]   = useState(() => LS.get<string>("tlApiUrl", DEFAULT_APPS_SCRIPT_URL));
  const [tUrl,    setTUrl]     = useState(apiUrl);
  const [fridges, setFridges]  = useState<Fridge[]>(() => LS.get<Fridge[]>("tlFridges", []));
  const [testing, setTesting]  = useState(false);
  const [testRes, setTestRes]  = useState<{ ok: boolean; msg: string } | null>(null);
  const [adding,  setAdding]   = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [nf,      setNf]       = useState<Fridge>(emptyFridge());
  const [saving,  setSaving]   = useState(false);
  const [saveErr, setSaveErr]  = useState("");
  const [qrFrid,  setQrFrid]   = useState<string | null>(null);
  const [baseUrl, setBaseUrl]  = useState("");
  const [sheetUrl, setSheetUrl] = useState(() => LS.get<string>("tlSheetUrl", DEFAULT_SHEET_URL));
  const [tSheetUrl, setTSheetUrl] = useState("");

  useEffect(() => { setMounted(true); }, []);


  useEffect(() => { LS.set("tlApiUrl", apiUrl); }, [apiUrl]);
  useEffect(() => { LS.set("tlSheetUrl", sheetUrl); }, [sheetUrl]);
  useEffect(() => { LS.set("tlFridges", fridges); }, [fridges]);
  useEffect(() => { setBaseUrl(window.location.origin); setTSheetUrl(LS.get<string>("tlSheetUrl", DEFAULT_SHEET_URL)); }, []);

  // Sync fridges from API if empty
  useEffect(() => {
    if (fridges.length === 0 && apiUrl) {
      getFridges(apiUrl).then(list => { setFridges(list); LS.set("tlFridges", list); }).catch(() => {});
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function testConn() {
    if (!tUrl.trim()) return;
    setTesting(true); setTestRes(null);
    try {
      await ping(tUrl.trim());
      setApiUrl(tUrl.trim());
      setTestRes({ ok: true, msg: "✓ เชื่อมต่อสำเร็จ บันทึก URL แล้ว" });
      // Reload fridges
      const list = await getFridges(tUrl.trim());
      setFridges(list);
    } catch (e) {
      setTestRes({ ok: false, msg: "✗ " + (e instanceof Error ? e.message : "เชื่อมต่อไม่ได้") });
    } finally { setTesting(false); }
  }

  async function saveFrid() {
    if (!nf.id.trim() || !nf.name.trim()) return setSaveErr("กรอก ID และชื่อตู้เย็น");
    if (!window.confirm(`ยืนยันการบันทึกข้อมูลตู้เย็น "${nf.name}"?`)) return;
    setSaving(true); setSaveErr("");
    try {
      await saveFridge(apiUrl, nf);
      setFridges(prev => {
        const idx = prev.findIndex(f => f.id === nf.id);
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = { ...nf };
          return next;
        } else {
          return [...prev, { ...nf }];
        }
      });
      setAdding(false); setNf(emptyFridge());
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally { setSaving(false); }
  }

  async function delFrid(id: string, name: string) {
    if (!window.confirm(`คุณต้องการลบตู้เย็น "${name}" ใช่หรือไม่?\nการลบนี้จะมีผลทั้งในระบบเว็บแอปและบน Google Sheets`)) return;
    try {
      await deleteFridge(apiUrl, id);
      setFridges(prev => prev.filter(x => x.id !== id));
      if (qrFrid === id) setQrFrid(null);
    } catch (e) {
      alert("ลบตู้เย็นไม่สำเร็จ: " + (e instanceof Error ? e.message : "เกิดข้อผิดพลาด"));
    }
  }

  const SCRIPT_STEPS = [
    "สร้าง Google Spreadsheet ใหม่ → คัดลอก ID จาก URL (ส่วนระหว่าง /d/ และ /edit)",
    "ไปที่ script.google.com → สร้าง Project ใหม่ → ลบโค้ดเดิมทั้งหมด",
    "เปิดไฟล์ apps_script.js ในโปรเจกต์นี้ → คัดลอกโค้ดทั้งหมดวางใน Apps Script",
    "Deploy → New Deployment → Web App → Execute as: Me → Who has access: Anyone → Deploy",
    "คัดลอก Web App URL → วางในช่อง Apps Script URL ด้านบน → กดทดสอบ",
  ];

  if (!mounted) {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: 68 }}>
        <TopBar />
        <div style={{ padding: 16, maxWidth: 520, margin: "0 auto", textAlign: "center", color: C.muted, paddingTop: 60 }} className="animate-pulse">
          ⏳ กำลังโหลดตั้งค่า...
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, paddingBottom: 68 }}>
      <TopBar />
      <div style={{ padding: 16, maxWidth: 520, margin: "0 auto" }} className="fade-in">

        {/* API URL */}
        <div className="card">
          <label className="lbl">🔗 Apps Script URL</label>
          <input
            id="input-api-url"
            type="url"
            value={tUrl}
            onChange={e => setTUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/..."
            className="inp"
            style={{ fontSize: 12, marginBottom: 8 }}
          />
          <button id="btn-test-conn" onClick={testConn} disabled={testing} className="btn btn-pri btn-full">
            {testing ? <><span className="animate-spin">⏳</span> กำลังทดสอบ...</> : "🧪 ทดสอบและบันทึก URL"}
          </button>
          {testRes && (
            <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: testRes.ok ? C.ok : C.err }}>
              {testRes.msg}
            </div>
          )}
        </div>

        {/* Sheet URL */}
        <div className="card">
          <label className="lbl">📊 URL ของ Google Sheet</label>
          <input
            id="input-sheet-url"
            type="url"
            value={tSheetUrl}
            onChange={e => setTSheetUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className="inp"
            style={{ fontSize: 12, marginBottom: 8 }}
          />
          <button
            id="btn-save-sheet-url"
            onClick={() => { const u = tSheetUrl.trim(); if (u) { setSheetUrl(u); LS.set("tlSheetUrl", u); } }}
            className="btn btn-pri btn-full"
          >
            💾 บันทึก URL Sheet
          </button>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
            ใช้ใน QR Code ตัวเลือก &quot;ดู Google Sheet&quot; — ทุกตู้เย็นจะใช้ URL นี้ร่วมกัน
          </div>
        </div>

        {/* Fridges list */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <label className="lbl" style={{ marginBottom: 0 }}>🧊 รายการตู้เย็น</label>
            <button
              id="btn-add-fridge"
              onClick={() => { setAdding(true); setIsEditMode(false); setNf(emptyFridge()); setSaveErr(""); }}
              className="btn btn-ok"
              style={{ padding: "6px 14px", fontSize: 12, borderRadius: 8 }}
            >+ เพิ่มตู้</button>
          </div>

          {fridges.length === 0 && (
            <div style={{ color: C.muted, fontSize: 13, padding: "8px 0" }}>
              ยังไม่มีตู้เย็น กด &quot;+ เพิ่มตู้&quot; เพื่อเริ่ม
            </div>
          )}

          {fridges.map(f => (
            <div key={f.id} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 12px", background: "#f8fafc",
              borderRadius: 10, marginBottom: 8, border: `1px solid ${C.bdr}`,
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.txt }}>{f.name}</div>
                <div style={{ fontSize: 11, color: C.muted }}>ID: {f.id} &nbsp;|&nbsp; 📍 {f.location || "ไม่ระบุ"}</div>
                <div style={{ fontSize: 10, color: C.muted }}>
                  {f.type === "refrigerator" || (f.freezerMin === 0 && f.freezerMax === 0) ? (
                    <>💧 แช่เย็น: {f.fridgeMin}~{f.fridgeMax}°C (ตู้เย็น)</>
                  ) : f.type === "freezer" || (f.fridgeMin === 0 && f.fridgeMax === 0) ? (
                    <>❄️ แช่แข็ง: {f.freezerMin}~{f.freezerMax}°C (ตู้แช่แข็ง)</>
                  ) : (
                    <>❄️ {f.freezerMin}~{f.freezerMax}°C &nbsp;|&nbsp; 💧 {f.fridgeMin}~{f.fridgeMax}°C</>
                  )}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  id={`btn-edit-${f.id}`}
                  onClick={() => { setAdding(true); setIsEditMode(true); setNf(f); setSaveErr(""); }}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, padding: 4 }}
                  title="แก้ไขข้อมูลตู้เย็น"
                >✏️</button>
                <button
                  id={`btn-qr-${f.id}`}
                  onClick={() => setQrFrid(qrFrid === f.id ? null : f.id)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, padding: 4 }}
                  title="สร้าง QR Code"
                >🔲</button>
                <button
                  id={`btn-del-${f.id}`}
                  onClick={() => delFrid(f.id, f.name)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: C.err, fontSize: 20, padding: 4 }}
                >🗑</button>
              </div>
            </div>
          ))}

          {/* QR Code panel (inline) */}
          {qrFrid && fridges.find(f => f.id === qrFrid) && (
            <div style={{ background: C.priL, borderRadius: 12, padding: 16, marginTop: 8, border: `1px solid ${C.bdr}` }}>
              <div style={{ fontWeight: 700, color: C.pri, marginBottom: 12, fontSize: 14, textAlign: "center" }}>
                🔲 QR Code — {fridges.find(f => f.id === qrFrid)?.name}
              </div>
              <QRCodePanel
                fridge={fridges.find(f => f.id === qrFrid)!}
                baseUrl={baseUrl}
              />
            </div>
          )}

          {/* Add fridge form */}
          {adding && (
            <div style={{ padding: 14, background: C.priL, borderRadius: 12, marginTop: 10, border: `1px solid ${C.pri}` }}>
              <div style={{ fontWeight: 700, color: C.pri, marginBottom: 12, fontSize: 14 }}>
                {isEditMode ? "✏️ แก้ไขข้อมูลตู้เย็น" : "➕ เพิ่มตู้เย็นใหม่"}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {([
                  { k: "id" as const,          l: "ID ตู้ *",      p: "F001" },
                  { k: "name" as const,        l: "ชื่อตู้ *",      p: "ตู้สิ่งส่งตรวจ 1" },
                  { k: "equipmentId" as const, l: "เลขครุภัณฑ์",   p: "SCH-001" },
                  { k: "brand" as const,       l: "ยี่ห้อ",         p: "Mitsubishi" },
                  { k: "model" as const,       l: "รุ่น",           p: "MR-F..." },
                  { k: "location" as const,    l: "สถานที่ตั้ง",    p: "ห้อง Lab" },
                ] as const).map(f2 => (
                  <div key={f2.k} style={{ gridColumn: f2.k === "location" ? "1/-1" : undefined }}>
                    <div className="lbl" style={{ fontSize: 10 }}>{f2.l}</div>
                    <input
                      id={`nf-${f2.k}`}
                      value={nf[f2.k]}
                      onChange={e => setNf(p => ({ ...p, [f2.k]: e.target.value }))}
                      placeholder={f2.p}
                      className="inp"
                      style={{ fontSize: 13, padding: "8px 10px" }}
                      disabled={f2.k === "id" && isEditMode}
                    />
                  </div>
                ))}
              </div>

              {/* Fridge Type Selector */}
              <div style={{ marginTop: 12 }}>
                <label className="lbl" htmlFor="nf-type">❄️💧 ประเภทตู้เย็น *</label>
                <select
                  id="nf-type"
                  value={nf.type || "both"}
                  onChange={e => {
                    const val = e.target.value as "both" | "refrigerator" | "freezer";
                    setNf(p => ({
                      ...p,
                      type: val,
                      freezerMin: val === "refrigerator" ? 0 : p.freezerMin,
                      freezerMax: val === "refrigerator" ? 0 : p.freezerMax,
                      fridgeMin: val === "freezer" ? 0 : p.fridgeMin,
                      fridgeMax: val === "freezer" ? 0 : p.fridgeMax,
                    }));
                  }}
                  className="sel"
                  style={{ fontSize: 13, padding: "8px 10px" }}
                >
                  <option value="both">❄️💧 แช่ทั้งเย็นและแข็ง (Refrigerator & Freezer)</option>
                  <option value="refrigerator">💧 แช่เย็นอย่างเดียว (Refrigerator)</option>
                  <option value="freezer">❄️ แช่แข็งอย่างเดียว (Freezer)</option>
                </select>
              </div>

              {/* Temperature ranges */}
              <div style={{ marginTop: 12 }}>
                <div className="lbl" style={{ fontSize: 10, marginBottom: 6 }}>ช่วงอุณหภูมิที่ยอมรับ (°C)</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
                  {([
                    { k: "freezerMin" as const, l: "❄️ ต่ำสุด", d: nf.type === "refrigerator" },
                    { k: "freezerMax" as const, l: "❄️ สูงสุด", d: nf.type === "refrigerator" },
                    { k: "fridgeMin"  as const, l: "💧 ต่ำสุด", d: nf.type === "freezer" },
                    { k: "fridgeMax"  as const, l: "💧 สูงสุด", d: nf.type === "freezer" },
                  ] as const).map(f2 => (
                    <div key={f2.k}>
                      <div className="lbl" style={{ fontSize: 9, color: f2.d ? "#cbd5e1" : undefined }}>{f2.l}</div>
                      <input
                        id={`nf-${f2.k}`}
                        type="number"
                        value={f2.d ? "" : nf[f2.k]}
                        onChange={e => setNf(p => ({ ...p, [f2.k]: +e.target.value }))}
                        className="inp"
                        style={{ fontSize: 13, padding: "8px 6px", textAlign: "center" }}
                        disabled={f2.d}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {saveErr && <div className="alert alert-err" style={{ marginTop: 8, padding: "8px 12px", fontSize: 12 }}>⚠️ {saveErr}</div>}
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button
                  id="btn-save-fridge"
                  onClick={saveFrid} disabled={saving}
                  className="btn btn-pri"
                  style={{ flex: 1 }}
                >
                  {saving ? "⏳ กำลังบันทึก..." : "💾 บันทึกตู้เย็น"}
                </button>
                <button
                  id="btn-cancel-add"
                  onClick={() => setAdding(false)}
                  className="btn"
                  style={{ flex: 1, background: "#9ca3af", color: "#fff" }}
                >ยกเลิก</button>
              </div>
            </div>
          )}
        </div>

        {/* Setup guide */}
        <div className="card">
          <div style={{ fontWeight: 700, color: C.pri, fontSize: 13, marginBottom: 12 }}>📋 วิธีติดตั้ง Apps Script</div>
          {SCRIPT_STEPS.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
              <span style={{
                background: C.pri, color: "#fff", borderRadius: "50%",
                width: 22, height: 22, flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 11, fontWeight: 700, marginTop: 1,
              }}>{i + 1}</span>
              <span style={{ fontSize: 12.5, color: C.txt, lineHeight: 1.6 }}>{s}</span>
            </div>
          ))}
        </div>

        <div style={{ textAlign: "center", fontSize: 11, color: C.muted, paddingBottom: 8 }}>
          {DOC_NUMBER} · {DEPT_NAME}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
