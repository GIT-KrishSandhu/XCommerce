import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCommerceRepository } from "@/server/commerce-container";
import { CommerceService } from "@/server/commerce-service";
import { apiError } from "@/server/route-utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const eventType = body.event || "payment.captured";
    const dealId = body.dealId;
    const eventId = body.eventId || `evt_sim_${Date.now()}`;
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "rt76892";

    const payload = {
      entity: "event",
      account_id: "acc_demo123",
      event: eventType,
      event_id: eventId,
      contains: ["payment"],
      payload: {
        payment: {
          entity: {
            id: body.paymentId || `pay_sim_${Date.now()}`,
            entity: "payment",
            amount: body.amount || 219900,
            currency: "INR",
            status: eventType === "payment.failed" ? "failed" : "captured",
            order_id: body.orderId || `order_sim_${Date.now()}`,
            notes: { deal_id: dealId },
          },
        },
      },
      created_at: Math.floor(Date.now() / 1000),
    };

    const rawBody = JSON.stringify(payload);
    const signature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    const service = new CommerceService(getCommerceRepository());
    const result = await service.processWebhookEvent(payload, rawBody, signature, secret);

    return NextResponse.json({ ...result, simulatedEventId: eventId }, { status: 200 });
  } catch (error) {
    return apiError(error);
  }
}
