// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const refreshToken = req.cookies.get("refreshToken")?.value;

  const pathname = req.nextUrl.pathname;

  const isAuthPage =
    pathname.startsWith("/login") || pathname.startsWith("/signup");

  const isProfilePage = pathname.startsWith("/profile");

  // اگر صفحه لاگین/ثبت‌نام است و کاربر لاگین است → برود صفحه اصلی
  if (isAuthPage && refreshToken) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // اگر صفحه پروفایل است و کاربر لاگین نیست → برود لاگین
  if (isProfilePage && !refreshToken) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname); // برای برگشت بعد از لاگین
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/signup/:path*", "/profile/:path*"],
};
