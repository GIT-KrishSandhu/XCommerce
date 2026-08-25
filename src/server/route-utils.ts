import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { CommerceNotFoundError, CommerceStateError, CommerceValidationError } from "@/server/commerce-service";

export function apiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Invalid request", details: error.flatten() }, { status: 400 });
  }
  if (error instanceof CommerceNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  if (error instanceof CommerceValidationError) {
    return NextResponse.json({ error: error.message }, { status: 422 });
  }
  if (error instanceof CommerceStateError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  console.error(error);
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}
