import { NextResponse, type NextRequest } from "next/server";

const DRAFT_BYPASS_COOKIE = "__prerender_bypass";

function isExcludedPath(pathname: string): boolean {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/next/")
  );
}

/**
 * Sends draft-preview requests to the dynamic draft route so public pages
 * stay statically cached. `?cms_draft=off` opts a request back into the
 * cached public page.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (
    !request.cookies.has(DRAFT_BYPASS_COOKIE) ||
    searchParams.get("cms_draft") === "off" ||
    isExcludedPath(pathname)
  ) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? "/next/draft" : `/next/draft${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/|favicon\\.ico|.*\\..*).*)"],
};
