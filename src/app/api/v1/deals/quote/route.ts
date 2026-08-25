import { NextRequest, NextResponse } from "next/server";
import { CreateQuoteSchema } from "@/domain/schemas";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function POST(request: NextRequest) {
  try {
    const input = CreateQuoteSchema.parse(await request.json());
    const quote = await new CommerceService(getCommerceRepository()).createQuote(input);
    return NextResponse.json(quote, { status: quote.deal.status === "APPROVED" ? 201 : 422 });
  } catch (error) {
    return apiError(error);
  }
}
