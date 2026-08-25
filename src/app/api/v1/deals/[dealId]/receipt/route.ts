import { NextRequest, NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function GET(_: NextRequest, { params }: { params: Promise<{ dealId: string }> }) {
  try {
    const { dealId } = await params;
    return NextResponse.json(await new CommerceService(getCommerceRepository()).getReceipt(dealId));
  } catch (error) {
    return apiError(error);
  }
}
