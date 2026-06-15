/* ── app/layout.tsx ── */
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DOC_NUMBER, DEPT_NAME, HOSPITAL_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: `แบบบันทึกอุณหภูมิตู้เย็น | ${HOSPITAL_NAME}`,
  description: `แบบบันทึกอุณหภูมิตู้เย็น ${DEPT_NAME} ${HOSPITAL_NAME} เอกสาร ${DOC_NUMBER}`,
};

export const viewport: Viewport = {
  themeColor: "#016502",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

import PinGate from "@/components/PinGate";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <PinGate>
          {children}
        </PinGate>
      </body>
    </html>
  );
}
