import { NextRequest, NextResponse } from "next/server";
import { catalogVersion, filterCatalog } from "@/domain/catalog";

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const category = searchParams.get("category") ?? undefined;
  const maximumAmount = searchParams.get("maximumAmount");
  const sustainableOnly = searchParams.get("sustainableOnly") === "true";
  const parsedMaximumAmount = maximumAmount ? Number(maximumAmount) : undefined;

  if (maximumAmount && (parsedMaximumAmount === undefined || !Number.isInteger(parsedMaximumAmount) || parsedMaximumAmount < 0)) {
    return NextResponse.json({ error: "maximumAmount must be a non-negative integer in paise." }, { status: 400 });
  }

  return NextResponse.json({
    catalogVersion,
    currency: "INR",
    products: filterCatalog({ category, maximumAmount: parsedMaximumAmount, sustainableOnly }),
  });
}
