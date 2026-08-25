import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    service: "x-commerce",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}

