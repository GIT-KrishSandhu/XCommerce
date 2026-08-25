import { NextResponse } from "next/server";
import { merchantCapability } from "@/domain/merchant-capability";

export function GET() {
  return NextResponse.json(merchantCapability);
}

