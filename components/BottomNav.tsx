"use client";
/* ── components/BottomNav.tsx ── */
import { usePathname, useRouter } from "next/navigation";
import { C } from "@/lib/constants";

const TABS = [
  { id: "/record",   icon: "📝", label: "บันทึก"  },
  { id: "/view",     icon: "📊", label: "ดูข้อมูล" },
  { id: "/settings", icon: "⚙️", label: "ตั้งค่า"  },
] as const;

export default function BottomNav() {
  const pathname = usePathname();
  const router   = useRouter();

  return (
    <nav style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: C.surf,
      borderTop: `1px solid ${C.bdr}`,
      display: "flex",
      zIndex: 100,
      boxShadow: "0 -2px 12px rgba(0,0,0,.08)",
    }}>
      {TABS.map(({ id, icon, label }) => {
        const active = pathname.startsWith(id);
        return (
          <button
            key={id}
            id={`nav-${id.slice(1)}`}
            onClick={() => router.push(id)}
            style={{
              flex: 1,
              padding: "10px 4px 8px",
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
              color: active ? C.pri : C.muted,
              borderTop: active ? `3px solid ${C.pri}` : "3px solid transparent",
              transition: "all .15s",
            }}
          >
            <span style={{ fontSize: 22 }}>{icon}</span>
            <span style={{ fontSize: 11, fontWeight: active ? 700 : 400 }}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
