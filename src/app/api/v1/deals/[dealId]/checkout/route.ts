import { NextRequest, NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function POST(_: NextRequest, { params }: { params: Promise<{ dealId: string }> }) {
  try {
    const { dealId } = await params;
    const service = new CommerceService(getCommerceRepository());
    const checkoutSession = await service.createCheckoutSession(dealId);
    return NextResponse.json(checkoutSession, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
