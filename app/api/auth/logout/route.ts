import { NextRequest, NextResponse } from "next/server";

/** True when the request reached us over HTTPS (direct or via proxy). */
function isHttps(req: NextRequest): boolean {
  return (
    req.headers.get("x-forwarded-proto") === "https" ||
    req.nextUrl.protocol === "https:"
  );
}

export async function POST(req: NextRequest) {
  const response = NextResponse.json({ message: "Logged out" });
  // `secure` MUST match how the cookie was set at login (isHttps), otherwise an
  // http deployment can't clear a secure cookie and the user stays logged in.
  response.cookies.set("arena_token", "", {
    httpOnly: true,
    secure: isHttps(req),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
