import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/utils/authMiddleware";

/**
 * Ensures the caller is an authenticated admin; returns an error NextResponse or null when authorized.
 */
export async function ensureAdmin(
  req: NextRequest | Request,
): Promise<NextResponse | null> {
  const authCheck = await requireAdmin(req);
  if (authCheck.authorized) return null;

  if ("response" in authCheck && authCheck.response) {
    return authCheck.response;
  }

  return NextResponse.json(
    { success: false, message: "Unauthorized" },
    { status: 401 },
  );
}
