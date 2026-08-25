import { NextRequest, NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const payload = JSON.parse(rawBody || "{}");

    const service = new CommerceService(getCommerceRepository());
    const result = await service.processWebhookEvent(payload, rawBody, signature);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}
