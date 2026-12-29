/** Email links land here: /auth/confirm?code=...&next=/somewhere */
import { NextResponse, type NextRequest } from "next/server";
import { exchangeEmailCode } from "@/features/auth/confirm";
import { safeNextPath } from "@/features/auth/paths";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const target =
    code && (await exchangeEmailCode(code))
      ? safeNextPath(params.get("next"))
      : "/login?error=link";
  return NextResponse.redirect(new URL(target, request.url));
}
