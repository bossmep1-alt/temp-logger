"use client";
/* ── components/TopBar.tsx ── */
import { useEffect, useState } from "react";
import { C, TH_MONTHS, toBE, today, DOC_NUMBER, DEFAULT_SHEET_URL } from "@/lib/constants";
import { LS } from "@/lib/storage";
import { logout } from "@/lib/auth";

export default function TopBar() {
  const t = today();
  const [sheetUrl, setSheetUrl] = useState("");
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    setSheetUrl(LS.get<string>("tlSheetUrl", DEFAULT_SHEET_URL));
  }, []);

  const handleLogout = () => {
    setConfirmLogout(true);
  };

  const doLogout = () => {
    logout();
    window.location.reload();
  };

  return (
    <header style={{
      background: `linear-gradient(135deg, ${C.priD} 0%, ${C.pri} 100%)`,
      color: "#fff",
      padding: "11px 16px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      position: "sticky",
      top: 0,
      zIndex: 100,
      boxShadow: "0 2px 12px rgba(0,0,0,.3)",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <img src="/logo.png" alt="Logo" style={{ height: 34, width: "auto" }} />
        <div>
          <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "-0.01em", lineHeight: 1.2 }}>
            แบบบันทึกอุณหภูมิตู้เย็น
          </div>
          <div style={{ fontSize: 10, opacity: 0.65, marginTop: 1 }}>{DOC_NUMBER}</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {sheetUrl && (
          <a
            href={sheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="เปิด Google Sheet"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#107c41",
              color: "#fff",
              padding: "6px 12px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              textDecoration: "none",
              boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              transition: "opacity 0.15s",
            }}
            onMouseOver={e => (e.currentTarget.style.opacity = "0.9")}
            onMouseOut={e => (e.currentTarget.style.opacity = "1")}
          >
            <span>📊</span>
            <span className="sheet-btn-text">เปิด Sheet</span>
          </a>
        )}
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>
            {t.day} {TH_MONTHS[t.month - 1]}
          </div>
          <div style={{ fontSize: 10, opacity: 0.75 }}>พ.ศ. {toBE(t.year)}</div>
        </div>
        {confirmLogout ? (
          /* ── Inline confirm row ── */
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.9 }}>ออกจากระบบ?</span>
            <button
              onClick={doLogout}
              style={{
                background: "rgba(239,68,68,0.85)",
                border: "none",
                color: "#fff",
                padding: "5px 12px",
                borderRadius: "7px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ใช่
            </button>
            <button
              onClick={() => setConfirmLogout(false)}
              style={{
                background: "rgba(255,255,255,0.2)",
                border: "1px solid rgba(255,255,255,0.3)",
                color: "#fff",
                padding: "5px 12px",
                borderRadius: "7px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              ไม่
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            title="ออกจากระบบ"
            style={{
              background: "rgba(255, 255, 255, 0.15)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              color: "#fff",
              padding: "6px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              transition: "all 0.15s ease",
            }}
            onMouseOver={e => {
              e.currentTarget.style.background = "rgba(239, 68, 68, 0.25)";
              e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.4)";
            }}
            onMouseOut={e => {
              e.currentTarget.style.background = "rgba(255, 255, 255, 0.15)";
              e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.25)";
            }}
          >
            <span>🚪</span>
            <span style={{ fontSize: "11px" }}>ออก</span>
          </button>
        )}
      </div>
    </header>
  );
}
