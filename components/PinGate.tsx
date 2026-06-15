"use client";

import { useState, useEffect, useCallback } from "react";
import { C } from "@/lib/constants";
import { isAuthenticated, loginWithPin } from "@/lib/auth";

interface PinGateProps {
  children: React.ReactNode;
}

export default function PinGate({ children }: PinGateProps) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    // Check authentication status on mount
    setAuthed(isAuthenticated());
  }, []);

  const handlePressDigit = useCallback((digit: string) => {
    if (pin.length >= 4) return;
    setError(false);
    const newPin = pin + digit;
    setPin(newPin);

    if (newPin.length === 4) {
      // Auto submit
      setTimeout(async () => {
        const success = await loginWithPin(newPin);
        if (success) {
          setAuthed(true);
          setPin("");
        } else {
          setError(true);
          setShaking(true);
          setPin("");
          setTimeout(() => setShaking(false), 500);
        }
      }, 150);
    }
  }, [pin]);

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const handleClear = () => {
    setPin("");
    setError(false);
  };

  // Handle keyboard inputs
  useEffect(() => {
    if (authed) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore key events if modifying inputs or focusing form fields
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "SELECT"
      ) {
        return;
      }

      if (e.key >= "0" && e.key <= "9") {
        handlePressDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape" || e.key === "Delete") {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authed, pin, handlePressDigit]);

  if (authed === null) {
    // Prevent flash while checking sessionStorage
    return (
      <div style={{
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: C.bg,
        fontFamily: "var(--font-sarabun), sans-serif",
      }}>
        <div style={{ color: C.pri, fontWeight: 600 }}>กำลังตรวจสอบสิทธิ์...</div>
      </div>
    );
  }

  if (authed) {
    return <>{children}</>;
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.bg,
      padding: "20px",
      userSelect: "none",
    }}>
      <div 
        className={shaking ? "shake-anim" : ""}
        style={{
          width: "100%",
          maxWidth: "360px",
          backgroundColor: C.surf,
          borderRadius: "24px",
          padding: "36px 24px",
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.04)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transition: "transform 0.15s ease",
        }}
      >
        {/* Hospital Branding */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <img
            src="/logo.png"
            alt="Logo"
            style={{
              height: "68px",
              width: "auto",
              marginBottom: "16px",
              filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.06))",
            }}
          />
          <h1 style={{
            fontSize: "19px",
            fontWeight: 800,
            color: C.priD,
            margin: "0 0 4px 0",
            letterSpacing: "-0.01em",
          }}>
            แบบบันทึกอุณหภูมิตู้เย็น
          </h1>
          <p style={{
            fontSize: "13px",
            color: C.muted,
            margin: 0,
            fontWeight: 600,
          }}>
            โรงพยาบาลศรีนครินทร์
          </p>
        </div>

        {/* Message Indicator */}
        <div style={{
          fontSize: "14px",
          color: error ? C.err : C.txt,
          fontWeight: 600,
          marginBottom: "20px",
          minHeight: "20px",
          textAlign: "center",
        }}>
          {error ? "รหัส PIN ไม่ถูกต้อง กรุณาลองใหม่" : "กรุณาใส่รหัส PIN เพื่อเข้าใช้งาน"}
        </div>

        {/* 4 dots display */}
        <div style={{
          display: "flex",
          gap: "18px",
          marginBottom: "40px",
        }}>
          {[0, 1, 2, 3].map((index) => {
            const filled = pin.length > index;
            return (
              <div
                key={index}
                style={{
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  backgroundColor: filled ? C.pri : "#e2e8f0",
                  transform: filled ? "scale(1.25)" : "scale(1)",
                  boxShadow: filled ? `0 0 8px ${C.pri}77` : "none",
                  transition: "all 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                }}
              />
            );
          })}
        </div>

        {/* Keypad */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "18px 24px",
          width: "100%",
          maxWidth: "270px",
        }}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              onClick={() => handlePressDigit(num)}
              className="numpad-btn"
            >
              {num}
            </button>
          ))}

          {/* Action: Clear */}
          <button
            onClick={handleClear}
            className="numpad-btn"
            style={{
              backgroundColor: "transparent",
              fontSize: "14px",
              fontWeight: 600,
              color: C.muted,
            }}
          >
            ล้าง
          </button>

          {/* Digit 0 */}
          <button
            onClick={() => handlePressDigit("0")}
            className="numpad-btn"
          >
            0
          </button>

          {/* Action: Backspace */}
          <button
            onClick={handleBackspace}
            className="numpad-btn"
            style={{
              backgroundColor: "transparent",
              fontSize: "18px",
              color: C.muted,
            }}
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}
