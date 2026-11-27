import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/employee",
  "/verifier",
  "/client-authoriser",
  "/hr",
  "/finance",
  "/admin",
  "/reset-password",
];

const ROLE_PREFIX_MAP: Record<string, string> = {
  "/employee": "EMPLOYEE",
  "/verifier": "VERIFIER",
  "/client-authoriser": "CLIENT_AUTHORISER",
  "/hr": "HR_TADA_COORDINATOR",
  "/finance": "FINANCE",
  "/admin": "ADMIN",
};

const ROLE_HOME: Record<string, string> = {
  EMPLOYEE: "/employee",
  VERIFIER: "/verifier",
  CLIENT_AUTHORISER: "/client-authoriser",
  HR_TADA_COORDINATOR: "/hr",
  FINANCE: "/finance",
  ADMIN: "/admin",
};

function decodeSessionPayload(token: string | undefined): {
  role?: string;
  mustResetPassword?: boolean;
  exp?: number;
} | null {
  if (!token || !token.includes(".")) return null;
  try {
    const encoded = token.split(".")[0];
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(base64);
    const data = JSON.parse(json);
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const response = NextResponse.next();

  // Standard security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  if (!isProtected) return response;

  const token = req.cookies.get("triptally_session")?.value;
  const session = decodeSessionPayload(token);

  if (!session || !session.role) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Force first-login password reset
  if (session.mustResetPassword && !pathname.startsWith("/reset-password")) {
    const url = req.nextUrl.clone();
    url.pathname = "/reset-password";
    return NextResponse.redirect(url);
  }

  // Enforce role prefix matching
  for (const [prefix, requiredRole] of Object.entries(ROLE_PREFIX_MAP)) {
    if (pathname.startsWith(prefix) && session.role !== requiredRole) {
      const url = req.nextUrl.clone();
      url.pathname = ROLE_HOME[session.role] || "/login";
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/employee/:path*",
    "/verifier/:path*",
    "/client-authoriser/:path*",
    "/hr/:path*",
    "/finance/:path*",
    "/admin/:path*",
    "/reset-password",
  ],
};
