"use client";
/* ── components/TempInput.tsx ── */
import { C } from "@/lib/constants";

interface Props {
  label:    string;
  icon:     string;
  value:    string;
  onChange: (v: string) => void;
  range?:   { min: number; max: number } | null;
  id?:      string;
  disabled?: boolean;
}

export default function TempInput({ label, icon, value, onChange, range, id, disabled }: Props) {
  const n   = parseFloat(value);
  const oor = !disabled && range && value !== "" && !isNaN(n) && (n < range.min || n > range.max);
  const ok  = !disabled && range && value !== "" && !isNaN(n) && !oor;

  return (
    <div style={{ flex: 1, opacity: disabled ? 0.65 : 1 }}>
      <label className="lbl" htmlFor={id} style={{ color: disabled ? "#94a3b8" : undefined }}>{icon} {label}</label>
      <div style={{ position: "relative" }}>
        <input
          id={id}
          type="number"
          step="0.1"
          value={disabled ? "" : value}
          onChange={e => onChange(e.target.value)}
          placeholder={disabled ? "N/A" : "—"}
          disabled={disabled}
          style={{
            width: "100%",
            boxSizing: "border-box",
            padding: "10px 30px 10px 12px",
            border: `2px solid ${disabled ? "#cbd5e1" : oor ? C.err : ok ? "#22c55e" : C.bdr}`,
            borderRadius: 10,
            fontSize: 24,
            fontWeight: 700,
            fontFamily: "'Courier New', monospace",
            textAlign: "right",
            color: disabled ? "#94a3b8" : C.txt,
            background: disabled ? "#f1f5f9" : oor ? C.errL : C.surf,
            outline: "none",
            transition: "border-color .15s, background .15s",
            boxShadow: ok ? "0 0 0 3px rgba(34,197,94,.15)" : oor ? "0 0 0 3px rgba(192,57,43,.12)" : "none",
          }}
        />
        <span style={{
          position: "absolute", right: 10, top: "50%",
          transform: "translateY(-50%)",
          fontSize: 11, color: disabled ? "#94a3b8" : C.muted, pointerEvents: "none",
        }}>°C</span>
      </div>
      <div style={{ fontSize: 10, marginTop: 3, minHeight: 14, color: disabled ? "#94a3b8" : oor ? C.err : C.muted }}>
        {disabled
          ? "ไม่ได้ใช้งานสำหรับตู้นี้"
          : range
            ? oor
              ? `⚠️ ออกนอกช่วง (${range.min}–${range.max}°C)`
              : `ช่วง: ${range.min}–${range.max}°C`
            : ""}
      </div>
    </div>
  );
}
