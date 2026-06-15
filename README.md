# README — ระบบบันทึกอุณหภูมิตู้เย็น

**เอกสาร FM-CL-00-045-04 | งานห้องปฏิบัติการเวชศาสตร์ชันสูตร โรงพยาบาลศรีนครินทร์**

## ⚡ Quick Start

### 1. ตั้งค่า .env.local
```env
GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbx.../exec
```
- รับ Gemini API Key ฟรีที่ https://aistudio.google.com/apikey
- Web App URL คือที่ใส่ไว้แล้ว (ไม่ต้องแก้ถ้า Apps Script ยัง deploy อยู่)

### 2. รัน Development Server
```bash
# ต้องรันจาก C:\TempLogger (ไม่ใช่ path ภาษาไทย เพราะ Turbopack bug)
cd C:\TempLogger
npm run dev
# เปิด http://localhost:3000
```

### 3. Deploy บน Vercel
```bash
npm install -g vercel
vercel login
vercel --prod
```
จากนั้นใส่ Environment Variables ใน Vercel Dashboard:
- `GEMINI_API_KEY`
- `NEXT_PUBLIC_APPS_SCRIPT_URL`

---

## 📋 ขั้นตอน Setup ครั้งแรก

### A. Google Apps Script
1. ไปที่ script.google.com → New Project
2. ลบโค้ดเดิม → วางโค้ดจาก `apps_script.js`
3. `SPREADSHEET_ID` = `1lg7HczFBUG-rlzpTEcVC3-snDD6C3G6iFTUxYOOWwZU` (ใส่ไว้แล้ว)
4. Deploy → New Deployment → Web App → Execute as: Me → Anyone → Deploy
5. URL คือ: `https://script.google.com/macros/s/AKfycbx.../exec`

### B. เพิ่มตู้เย็น
1. เปิดแอพ → ⚙️ ตั้งค่า → กด "ทดสอบและบันทึก URL"
2. กด "+ เพิ่มตู้" → กรอก ID, ชื่อ, สถานที่, ช่วงอุณหภูมิ
3. กด "🔲" ข้างชื่อตู้ → พิมพ์ QR Code ติดตู้เย็น

### C. สแกน QR และบันทึก
1. สแกน QR ที่ตู้เย็น → เปิดแอพตรงตู้นั้นอัตโนมัติ
2. กด "เปิดกล้อง 📷" → ถ่ายรูป thermometer → กด "ให้ AI อ่านตัวเลข"
3. ตรวจสอบค่า → กด "💾 บันทึกอุณหภูมิ"

---

## 🗂️ โครงสร้างโปรเจกต์
```
C:\TempLogger\
├── app/
│   ├── layout.tsx          ← Root layout + metadata
│   ├── page.tsx            ← Redirect to /record
│   ├── record/page.tsx     ← หน้าหลัก บันทึกอุณหภูมิ
│   ├── view/page.tsx       ← ดูข้อมูลย้อนหลัง
│   ├── settings/page.tsx   ← ตั้งค่า + QR Code generator
│   └── api/
│       └── read-thermometer/route.ts  ← Gemini Vision API
├── components/
│   ├── TopBar.tsx          ← Header bar
│   ├── BottomNav.tsx       ← Bottom navigation
│   ├── TempInput.tsx       ← Temperature input + validation
│   ├── CameraCapture.tsx   ← AI camera component
│   └── QRCodePanel.tsx     ← QR Code generator + print
├── lib/
│   ├── api.ts              ← Apps Script API calls
│   ├── constants.ts        ← Design tokens + helpers
│   ├── storage.ts          ← LocalStorage helpers
│   └── types.ts            ← TypeScript types
└── .env.local              ← API keys (ไม่ commit ขึ้น git)
```

---

## ⚠️ หมายเหตุสำคัญ
- **Thai path bug**: โปรเจกต์ต้อง build/dev จาก `C:\TempLogger` (ASCII path เท่านั้น)
  เพราะ Next.js 16 Turbopack crash กับ Unicode ใน file path บน Windows
- Source code สำรองไว้ที่ `Desktop\จด temp ตู้เย็น\temp-logger\` (sync ได้ทุกเมื่อ)
- Google Sheets จะสร้างแท็บใหม่อัตโนมัติเมื่อเปลี่ยนเดือน ตาม format FM-CL-00-045-04

---

## 🔑 ข้อมูลสำคัญ
| รายการ | ค่า |
|--------|-----|
| Google Sheet ID | `1lg7HczFBUG-rlzpTEcVC3-snDD6C3G6iFTUxYOOWwZU` |
| Apps Script URL | `https://script.google.com/macros/s/AKfycbxyrDbFDv-PSymFF7HzUjwN-dchCDFJ8cOxAbxdCCUjXxyC0s5uYnIRgxZTPglXVSK-gQ/exec` |
