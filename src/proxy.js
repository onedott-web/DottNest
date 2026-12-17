import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED_PAGE_PREFIXES = ["/workspace", "/admin", "/account"];
const PROTECTED_API_PREFIXES = ["/api/admin", "/api/seats"];
const AUTH_PAGES = ["/login", "/signup"];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    if (PROTECTED_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("error", "auth_unavailable");
      return NextResponse.redirect(loginUrl);
    }
    if (PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
      return NextResponse.json(
        {
          ok: false,
          data: null,
          error: { code: "AUTH_UNAVAILABLE", message: "Authentication service is not configured." },
        },
        { status: 503 }
      );
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtectedPage = PROTECTED_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isProtectedApi = PROTECTED_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isAuthPage = AUTH_PAGES.some((prefix) => pathname === prefix);

  if (!user && isProtectedPage) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${pathname}${search || ""}`;
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  if (!user && isProtectedApi) {
    return NextResponse.json(
      {
        ok: false,
        data: null,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      },
      { status: 401 }
    );
  }

  if (user && isAuthPage) {
    const errorParam = request.nextUrl.searchParams.get("error");
    if (errorParam === "account_suspended") {
      return response;
    }
    const nextParam = request.nextUrl.searchParams.get("next");
    const target =
      nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.includes("\\")
        ? nextParam
        : "/workspace";
    return NextResponse.redirect(new URL(target, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/workspace/:path*",
    "/admin/:path*",
    "/account/:path*",
    "/api/admin/:path*",
    "/api/seats/:path*",
    "/login",
    "/signup",
  ],
};
