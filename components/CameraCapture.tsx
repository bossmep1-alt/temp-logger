"use client";
/* ── components/CameraCapture.tsx ── */
import { useRef, useState } from "react";
import { C } from "@/lib/constants";

interface Props {
  onResult: (freezer: number | null, fridge: number | null) => void;
}

export default function CameraCapture({ onResult }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview]   = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);
  const [status,  setStatus]    = useState<"idle"|"ok"|"err">("idle");
  const [msg,     setMsg]       = useState("");

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = e => {
      const dataUrl = e.target?.result as string;
      setPreview(dataUrl);
      setStatus("idle");
      setMsg("");
    };
    reader.readAsDataURL(file);
  }

  async function analyzeImage() {
    if (!preview) return;
    setLoading(true);
    setStatus("idle");
    setMsg("🤖 AI กำลังอ่านตัวเลข...");

    try {
      // Extract base64 from data URL
      const base64 = preview.split(",")[1];
      const mimeType = preview.split(";")[0].split(":")[1];

      const res = await fetch("/api/read-thermometer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const data = await res.json() as { freezer: number|null; fridge: number|null; error?: string };

      if (data.error) throw new Error(data.error);

      if (data.freezer === null && data.fridge === null) {
        setStatus("err");
        setMsg("อ่านค่าไม่ได้ กรุณากรอกอุณหภูมิด้วยตนเอง");
        onResult(null, null);
      } else {
        setStatus("ok");
        const parts: string[] = [];
        if (data.freezer !== null) parts.push(`❄️ ${data.freezer}°C`);
        if (data.fridge  !== null) parts.push(`💧 ${data.fridge}°C`);
        setMsg(`✅ AI อ่านได้: ${parts.join(" | ")}`);
        onResult(data.freezer, data.fridge);
      }
    } catch (e) {
      setStatus("err");
      setMsg(`⚠️ ${e instanceof Error ? e.message : "เกิดข้อผิดพลาด"}`);
    } finally {
      setLoading(false);
    }
  }

  function clear() {
    setPreview(null);
    setStatus("idle");
    setMsg("");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div>
      <input
        ref={fileRef}
        id="camera-input"
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: "none" }}
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {!preview ? (
        <button
          id="btn-camera"
          type="button"
          onClick={() => fileRef.current?.click()}
          style={{
            width: "100%",
            padding: "14px",
            border: `2px dashed ${C.bdr}`,
            borderRadius: 12,
            background: "#f8fafc",
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            color: C.muted,
            transition: "border-color .15s, background .15s",
          }}
          onMouseOver={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = C.pri;
            (e.currentTarget as HTMLButtonElement).style.background = C.priL;
          }}
          onMouseOut={e => {
            (e.currentTarget as HTMLButtonElement).style.borderColor = C.bdr;
            (e.currentTarget as HTMLButtonElement).style.background = "#f8fafc";
          }}
        >
          <span style={{ fontSize: 32 }}>📷</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: C.pri }}>ถ่ายรูป / เลือกรูป thermometer</span>
          <span style={{ fontSize: 11 }}>AI จะอ่านตัวเลขอัตโนมัติ</span>
        </button>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {/* Image preview */}
          <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: `1px solid ${C.bdr}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="thermometer preview"
              style={{ width: "100%", maxHeight: 220, objectFit: "contain", background: "#000" }}
            />
            <button
              id="btn-clear-image"
              onClick={clear}
              style={{
                position: "absolute", top: 8, right: 8,
                background: "rgba(0,0,0,.6)", color: "#fff",
                border: "none", borderRadius: "50%",
                width: 28, height: 28, cursor: "pointer",
                fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >✕</button>
          </div>

          {/* Analyze button */}
          {status !== "ok" && (
            <button
              id="btn-analyze"
              type="button"
              onClick={analyzeImage}
              disabled={loading}
              style={{
                width: "100%", padding: "12px",
                background: loading ? C.muted : "linear-gradient(135deg, #6366f1, #8b5cf6)",
                color: "#fff", border: "none", borderRadius: 10,
                fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "opacity .15s",
              }}
            >
              {loading ? (
                <>
                  <span className="animate-spin" style={{ fontSize: 16 }}>⏳</span>
                  AI กำลังอ่านตัวเลข...
                </>
              ) : (
                <>🤖 ให้ AI อ่านตัวเลข</>
              )}
            </button>
          )}

          {/* Status message */}
          {msg && (
            <div style={{
              padding: "9px 12px", borderRadius: 9, fontSize: 13, fontWeight: 600,
              background: status === "ok" ? C.okL : status === "err" ? C.errL : C.warnL,
              color: status === "ok" ? C.ok : status === "err" ? C.err : C.warn,
              border: `1px solid ${status === "ok" ? C.ok : status === "err" ? C.err : C.warn}`,
            }}>
              {msg}
            </div>
          )}

          {/* Retake button */}
          <button
            id="btn-retake"
            type="button"
            onClick={() => { clear(); setTimeout(() => fileRef.current?.click(), 50); }}
            style={{
              width: "100%", padding: "9px",
              background: "none", border: `1.5px solid ${C.bdr}`,
              borderRadius: 9, fontSize: 13, cursor: "pointer", color: C.muted,
            }}
          >
            📷 ถ่ายใหม่
          </button>
        </div>
      )}
    </div>
  );
}
