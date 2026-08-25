import { NextRequest, NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { buildContextPacket } from "@/server/context-curator";
import { GrowthEngine } from "@/server/growth-engine";
import { extractBuyerIntentFromText } from "@/server/intent-extractor";
import { generateSalesRecommendations } from "@/server/sales-playbooks";
import { apiError } from "@/server/route-utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const repository = getCommerceRepository();
    const service = new CommerceService(repository);
    const growthEngine = new GrowthEngine(repository);

    let intent;
    if (body.buyerIntentId) {
      intent = await repository.getIntent(body.buyerIntentId);
    }

    if (!intent && body.rawRequest) {
      const { intent: extractedIntent } = await extractBuyerIntentFromText(body.rawRequest);
      intent = await service.createIntent(extractedIntent);
    }

    if (!intent) {
      return NextResponse.json({ error: "Missing buyerIntentId or rawRequest" }, { status: 400 });
    }

    const contextPacket = buildContextPacket({ intent });
    const recommendations = await generateSalesRecommendations(contextPacket, body.isFirstTimeBuyer ?? true);

    // Record growth intervention hypothesis
    const bestOffer = recommendations.offerFrontier[0];
    if (bestOffer) {
      await growthEngine.recordIntervention({
        interventionType: bestOffer.items.length > 1 ? "BUNDLE" : "RECOMMENDATION",
        treatment: body.isTreatment ?? true,
        expectedIncrementalMargin: Math.round(bestOffer.totalAmount * 0.15),
        observedOrderAmount: bestOffer.totalAmount,
      });
    }

    return NextResponse.json(
      {
        intent,
        contextPacket,
        recommendation: recommendations,
      },
      { status: 200 }
    );
  } catch (error) {
    return apiError(error);
  }
}
