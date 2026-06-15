"use client";
/* ── app/go/page.tsx ── QR Code Landing Page (3-in-1 Menu) ── */
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { C, HOSPITAL_NAME, DEPT_NAME, DOC_NUMBER, DEFAULT_SHEET_URL } from "@/lib/constants";
import { LS } from "@/lib/storage";
import type { Fridge } from "@/lib/types";

/* ─── Option card data ─── */
interface Option {
  id:       string;
  icon:     string;
  title:    string;
  subtitle: string;
  desc:     string;
  bg:       string;
  href:     string;
  external: boolean;
}

function GoContent() {
  const params   = useSearchParams();
  const fridgeId = params.get("fridge") ?? "";

  const [fridge,   setFridge]   = useState<Fridge | null>(null);
  const [sheetUrl, setSheetUrl] = useState(DEFAULT_SHEET_URL);
  const [mounted,  setMounted]  = useState(false);

  useEffect(() => {
    setMounted(true);
    const fridges = LS.get<Fridge[]>("tlFridges", []);
    const found   = fridges.find(f => f.id === fridgeId) ?? null;
    setFridge(found);
    setSheetUrl(LS.get<string>("tlSheetUrl", DEFAULT_SHEET_URL));
  }, [fridgeId]);

  const fridgeName = fridge?.name ?? (fridgeId ? `ตู้รหัส ${fridgeId}` : "ทุกตู้เย็น");
  const fridgeLoc  = fridge?.location ?? "";

  const options: Option[] = [
    {
      id:       "btn-go-record",
      icon:     "🌡️",
      title:    "บันทึกอุณหภูมิ",
      subtitle: fridgeName,
      desc:     "กรอกค่าอุณหภูมิด้วย AI หรือกรอกเอง",
      bg:       "linear-gradient(135deg, #083209 0%, #016502 100%)",
      href:     `/record?fridge=${encodeURIComponent(fridgeId)}`,
      external: false,
    },
    {
      id:       "btn-go-web",
      icon:     "🏠",
      title:    "เข้าใช้งานเว็บ",
      subtitle: "ทุกฟีเจอร์ · ทุกตู้เย็น",
      desc:     "บันทึก / ดูประวัติ / ตั้งค่า / QR Code",
      bg:       "linear-gradient(135deg, #064e3b 0%, #059669 100%)",
      href:     "/",
      external: false,
    },
    {
      id:       "btn-go-sheet",
      icon:     "📊",
      title:    "ดู Google Sheet",
      subtitle: "บันทึกรายเดือน · ทุกตู้เย็น",
      desc:     "เปิดไฟล์ Spreadsheet บันทึกอุณหภูมิ",
      bg:       "linear-gradient(135deg, #78350f 0%, #d97706 100%)",
      href:     sheetUrl,
      external: true,
    },
  ];

  if (!mounted) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: C.muted, fontSize: 14 }}>⏳ กำลังโหลด...</div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(160deg, #e8f5e9 0%, #f0fdf4 50%, #fef9e7 100%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px 16px",
      fontFamily: "'Sarabun', 'Prompt', sans-serif",
    }}>

      {/* ─── Header ─── */}
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <div style={{ marginBottom: 12 }}>
          <img src="/logo.png" alt="Logo" style={{ height: 74, width: "auto", margin: "0 auto", filter: "drop-shadow(0 2px 4px rgba(0,0,0,.1))" }} />
        </div>
        <h1 style={{
          fontSize: 20, fontWeight: 800, color: "#083209",
          margin: "0 0 4px", letterSpacing: "-0.3px"
        }}>
          แบบบันทึกอุณหภูมิตู้เย็น
        </h1>
        <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>{DEPT_NAME}</p>
        <p style={{ fontSize: 11, color: "#94a3b8", margin: "2px 0 0" }}>{HOSPITAL_NAME}</p>

        {/* Fridge badge */}
        {fridgeId && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            marginTop: 14,
            background: "rgba(255,255,255,0.85)",
            backdropFilter: "blur(8px)",
            border: "1.5px solid #bfdbfe",
            borderRadius: 24, padding: "7px 18px",
            boxShadow: "0 2px 10px rgba(11,83,148,.12)",
          }}>
            <span style={{ fontSize: 16 }}>🧊</span>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#1b365d" }}>{fridgeName}</div>
              {fridgeLoc && <div style={{ fontSize: 10, color: "#64748b" }}>📍 {fridgeLoc}</div>}
            </div>
          </div>
        )}
      </div>

      {/* ─── Option Cards ─── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 13, width: "100%", maxWidth: 400 }}>
        {options.map((opt, i) => (
          <a
            key={opt.id}
            id={opt.id}
            href={opt.href}
            target={opt.external ? "_blank" : undefined}
            rel={opt.external ? "noopener noreferrer" : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              background: opt.bg,
              borderRadius: 18,
              padding: "18px 20px",
              color: "#fff",
              textDecoration: "none",
              boxShadow: "0 4px 18px rgba(0,0,0,0.18)",
              position: "relative",
              overflow: "hidden",
              animation: `slideUp ${0.25 + i * 0.08}s ease both`,
            }}
          >
            {/* Background glow */}
            <div style={{
              position: "absolute", top: -20, right: -20,
              width: 80, height: 80, borderRadius: "50%",
              background: "rgba(255,255,255,0.08)",
              pointerEvents: "none",
            }} />
            <div style={{
              fontSize: 38, flexShrink: 0,
              filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.2))",
            }}>
              {opt.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.2 }}>{opt.title}</div>
              <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 600, marginTop: 2 }}>{opt.subtitle}</div>
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 3 }}>{opt.desc}</div>
            </div>
            <div style={{
              fontSize: 22, opacity: 0.6, flexShrink: 0,
              transform: "translateX(0)",
              transition: "transform .2s",
            }}>
              {opt.external ? "↗" : "→"}
            </div>
          </a>
        ))}
      </div>

      {/* ─── Footer ─── */}
      <div style={{ marginTop: 28, textAlign: "center" }}>
        <div style={{ fontSize: 10, color: "#94a3b8" }}>{DOC_NUMBER}</div>
      </div>

      {/* ─── Animation ─── */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        a:hover { opacity: 0.93; transform: translateY(-2px) !important; }
        a { transition: opacity .15s, transform .15s; }
      `}} />
    </div>
  );
}

export default function GoPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Sarabun" }}>
        <div style={{ color: "#64748b", fontSize: 14 }}>⏳ กำลังโหลด...</div>
      </div>
    }>
      <GoContent />
    </Suspense>
  );
}
