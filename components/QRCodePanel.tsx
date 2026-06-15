"use client";
/* ── components/QRCodePanel.tsx ── */
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { C, DOC_NUMBER } from "@/lib/constants";
import type { Fridge } from "@/lib/types";

interface Props {
  fridge:   Fridge;
  baseUrl:  string;
}

export default function QRCodePanel({ fridge, baseUrl }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  // ── QR URL now points to the 3-in-1 landing page ──
  const qrUrl = `${baseUrl}/go?fridge=${encodeURIComponent(fridge.id)}`;

  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, qrUrl, {
      width: 220,
      margin: 2,
      color: { dark: "#1a2332", light: "#ffffff" },
      errorCorrectionLevel: "M",
    }, (err) => {
      if (!err) setReady(true);
    });
  }, [qrUrl]);

  function handlePrint() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html>
      <html><head>
        <title>QR Code - ${fridge.name}</title>
        <meta charset="utf-8">
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Sarabun', Arial, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: white; }
          .card { border: 2px solid #016502; border-radius: 12px; padding: 20px 24px; text-align: center; max-width: 280px; }
          .header { background: #016502; color: white; margin: -20px -24px 16px; padding: 10px; border-radius: 10px 10px 0 0; font-size: 12px; font-weight: bold; }
          img { width: 200px; height: 200px; margin: 8px 0; }
          .name { font-size: 18px; font-weight: 800; color: #1a2332; margin: 8px 0 4px; }
          .detail { font-size: 11px; color: #6c757d; line-height: 1.6; }
          .menu-hint { font-size: 11px; color: #016502; margin-top: 6px; background: #e8f5e9; padding: 5px 10px; border-radius: 6px; text-align: left; line-height: 1.7; }
          .range { font-size: 11px; color: #016502; margin-top: 4px; background: #e8f5e9; padding: 5px 10px; border-radius: 6px; }
          .doc { font-size: 9px; color: #999; margin-top: 10px; }
          @media print { body { margin: 0; } }
        </style>
      </head><body>
        <div class="card">
          <div class="header">แบบบันทึกอุณหภูมิตู้เย็น</div>
          <img src="${dataUrl}" alt="QR Code">
          <div class="name">${fridge.name}</div>
          <div class="detail">
            ${fridge.equipmentId ? `เลขครุภัณฑ์: ${fridge.equipmentId}<br>` : ""}
            ${fridge.brand ? `${fridge.brand} ${fridge.model}<br>` : ""}
            ${fridge.location ? `📍 ${fridge.location}` : ""}
          </div>
          <div class="menu-hint">
            🌡️ บันทึกอุณหภูมิ (ตู้นี้)<br>
            🏠 เข้าใช้งานเว็บ<br>
            📊 ดู Google Sheet
          </div>
          <div class="range">
            ${(fridge.type !== "refrigerator" && !(fridge.freezerMin === 0 && fridge.freezerMax === 0)) ? `❄️ ${fridge.freezerMin}~${fridge.freezerMax}°C` : ""}
            ${(fridge.type !== "refrigerator" && !(fridge.freezerMin === 0 && fridge.freezerMax === 0) && fridge.type !== "freezer" && !(fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) ? " &nbsp;|&nbsp; " : ""}
            ${(fridge.type !== "freezer" && !(fridge.fridgeMin === 0 && fridge.fridgeMax === 0)) ? `💧 ${fridge.fridgeMin}~${fridge.fridgeMax}°C` : ""}
            ${((fridge.type === "refrigerator" || (fridge.freezerMin === 0 && fridge.freezerMax === 0)) && (fridge.type === "freezer" || (fridge.fridgeMin === 0 && fridge.fridgeMax === 0))) ? "-" : ""}
          </div>
          <div class="doc">${DOC_NUMBER}</div>
        </div>
      </body></html>
    `);
    w.document.close();
    setTimeout(() => { w.print(); }, 400);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
      <canvas
        ref={canvasRef}
        style={{
          borderRadius: 10,
          border: `1px solid ${C.bdr}`,
          display: "block",
          opacity: ready ? 1 : 0.3,
          transition: "opacity .3s",
        }}
      />
      {/* URL label */}
      <div style={{ fontSize: 10, color: C.muted, textAlign: "center", maxWidth: 220, wordBreak: "break-all" }}>
        {qrUrl}
      </div>
      {/* Menu hint */}
      <div style={{
        fontSize: 10, color: C.muted, textAlign: "left",
        background: C.priL, borderRadius: 8, padding: "6px 10px",
        width: "100%", maxWidth: 220, lineHeight: 1.8,
      }}>
        🌡️ บันทึกอุณหภูมิ (ตู้นี้)<br/>
        🏠 เข้าใช้งานเว็บ<br/>
        📊 ดู Google Sheet
      </div>
      <button
        id={`btn-print-qr-${fridge.id}`}
        onClick={handlePrint}
        disabled={!ready}
        style={{
          width: "100%", maxWidth: 220,
          padding: "10px 16px",
          background: C.pri, color: "#fff",
          border: "none", borderRadius: 9,
          fontSize: 13, fontWeight: 600, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
        }}
      >
        🖨️ พิมพ์ QR Code
      </button>
    </div>
  );
}
