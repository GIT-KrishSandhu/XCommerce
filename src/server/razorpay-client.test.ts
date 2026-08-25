import { describe, expect, it } from "vitest";
import crypto from "crypto";
import { verifyWebhookSignature, verifyPaymentSignature } from "./razorpay-client";

describe("Razorpay Client Signature Verification", () => {
  const secret = "test_webhook_secret_123";

  it("correctly verifies valid webhook signatures", () => {
    const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    expect(verifyWebhookSignature(rawBody, validSignature, secret)).toBe(true);
  });

  it("rejects invalid webhook signatures", () => {
    const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const invalidSignature = "invalid_signature_string_hex";

    expect(verifyWebhookSignature(rawBody, invalidSignature, secret)).toBe(false);
  });

  it("correctly verifies valid payment signatures", () => {
    const orderId = "order_M123456";
    const paymentId = "pay_M123456";
    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyPaymentSignature(orderId, paymentId, validSignature, secret)).toBe(true);
  });

  it("rejects invalid payment signatures", () => {
    expect(verifyPaymentSignature("order_1", "pay_1", "bad_sig", secret)).toBe(false);
  });
});
