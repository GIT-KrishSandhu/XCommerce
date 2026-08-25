import { NextRequest, NextResponse } from "next/server";
import { CreateBuyerIntentSchema } from "@/domain/schemas";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function POST(request: NextRequest) {
  try {
    const input = CreateBuyerIntentSchema.parse(await request.json());
    const intent = await new CommerceService(getCommerceRepository()).createIntent(input);
    return NextResponse.json({ intent }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
