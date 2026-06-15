/* ── app/api/read-thermometer/route.ts ── */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: NextRequest) {
  try {
    const { imageBase64, mimeType = "image/jpeg" } = await req.json() as {
      imageBase64: string;
      mimeType?: string;
    };

    if (!imageBase64) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "GEMINI_API_KEY not configured" }, { status: 500 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `ดูรูปนี้ซึ่งเป็นภาพ thermometer ของตู้เย็นห้องปฏิบัติการ
กรุณาอ่านค่าอุณหภูมิที่แสดงบน thermometer โดย:

1. ถ้าเห็นตัวเลขอุณหภูมิ ให้ระบุค่า
2. ถ้ามี 2 ค่า (เช่น freezer และ fridge) ให้ระบุทั้งคู่
3. ถ้าเห็นค่าเดียว ให้ใส่ใน freezer หรือ fridge ตามที่เหมาะสม
4. ตอบกลับเป็น JSON เท่านั้น ในรูปแบบ: {"freezer": -18.5, "fridge": 4.2}
5. ถ้าอ่านค่าไม่ได้ หรือไม่ใช่ภาพ thermometer ให้ตอบ: {"freezer": null, "fridge": null}
6. ห้ามมีข้อความอื่นนอกจาก JSON

ตัวอย่าง:
- ถ้าเห็นแค่ค่าเดียว เช่น 4°C → {"freezer": null, "fridge": 4}
- ถ้าเห็น -20°C และ 5°C → {"freezer": -20, "fridge": 5}`;

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: mimeType as "image/jpeg" | "image/png" | "image/webp",
          data: imageBase64,
        },
      },
      { text: prompt },
    ]);

    const text = result.response.text().trim();

    // Extract JSON from response (sometimes model adds markdown)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ freezer: null, fridge: null, raw: text });
    }

    const parsed = JSON.parse(jsonMatch[0]) as { freezer: number | null; fridge: number | null };
    return NextResponse.json({ freezer: parsed.freezer, fridge: parsed.fridge });
  } catch (err) {
    console.error("Gemini error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error", freezer: null, fridge: null },
      { status: 500 }
    );
  }
}
