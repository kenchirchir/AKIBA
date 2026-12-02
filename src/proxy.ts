import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isVisitorId,
  visitorCookie,
  visitorCookieOptions,
} from "@/lib/discover/visitor-cookie";
import { supabaseConfig } from "@/lib/supabase/config";
import { rememberCookie, withRemember } from "@/lib/supabase/cookies";

const signInPaths = ["/shop", "/login", "/join", "/admin"];

function newVisitor(request: NextRequest) {
  if (isVisitorId(request.cookies.get(visitorCookie)?.value)) return null;

  const id = crypto.randomUUID();
  request.cookies.set(visitorCookie, id);
  return id;
}

function keepVisitor(response: NextResponse, id: string | null) {
  if (id) response.cookies.set(visitorCookie, id, visitorCookieOptions);
  return response;
}

export async function proxy(request: NextRequest) {
  const visitor = newVisitor(request);
  const { pathname } = request.nextUrl;
  const needsSession = signInPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!needsSession) {
    return keepVisitor(NextResponse.next({ request }), visitor);
  }

  let response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseConfig();
  const remember = request.cookies.get(rememberCookie)?.value !== "0";

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(
            name,
            value,
            withRemember(value, options, remember),
          );
        }
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const guarded = pathname.startsWith("/shop") || pathname.startsWith("/admin");

  if (!data?.claims && guarded) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    const redirect = NextResponse.redirect(loginUrl);
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    return keepVisitor(redirect, visitor);
  }

  return keepVisitor(response, visitor);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt)$).*)",
  ],
};
