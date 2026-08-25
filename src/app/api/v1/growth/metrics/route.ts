import { NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { GrowthEngine } from "@/server/growth-engine";
import { apiError } from "@/server/route-utils";

export async function GET() {
  try {
    const repository = getCommerceRepository();
    const engine = new GrowthEngine(repository);
    const metrics = await engine.calculateGrowthMetrics();
    return NextResponse.json(metrics, { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}
