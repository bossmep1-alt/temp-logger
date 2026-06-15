/* ── app/api/auth/route.ts ── */
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { pin } = await req.json() as { pin: string };
    const adminPin = process.env.ADMIN_PIN || "1234";

    if (!pin) {
      return NextResponse.json({ success: false, error: "Missing PIN" }, { status: 400 });
    }

    if (pin === adminPin) {
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Incorrect PIN" }, { status: 401 });
  } catch (err) {
    console.error("Auth API error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
