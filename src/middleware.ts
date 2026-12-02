import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, getDashboardPath, verifyToken } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifyToken(token) : null;

  // Root redirect
  if (pathname === "/") {
    if (session) {
      return NextResponse.redirect(
        new URL(getDashboardPath(session.role), request.url)
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Redirect authenticated users away from /login
  if (pathname === "/login") {
    if (session) {
      return NextResponse.redirect(
        new URL(getDashboardPath(session.role), request.url)
      );
    }
    return NextResponse.next();
  }

  // Role-protected routes
  const isAdminRoute = pathname.startsWith("/admin");
  const isTeacherRoute = pathname.startsWith("/teacher");
  const isStudentRoute = pathname.startsWith("/student");

  if (isAdminRoute || isTeacherRoute || isStudentRoute) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isAdminRoute && session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    if (isTeacherRoute && session.role !== "TEACHER") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
    if (isStudentRoute && session.role !== "STUDENT") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/admin/:path*",
    "/teacher/:path*",
    "/student/:path*",
  ],
};
