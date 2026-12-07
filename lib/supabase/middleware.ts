
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthorizedAdmin } from "./auth";

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // Allow the login page to load even if Supabase isn't configured.
    if (!supabaseUrl || !supabaseAnonKey) {
        if (pathname === "/admin/login") {
            return NextResponse.next();
        }

        return NextResponse.redirect(
            new URL("/admin/login", request.url)
        );
    }

    let response = NextResponse.next({
        request,
    });

    const supabase = createServerClient(
        supabaseUrl,
        supabaseAnonKey,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => {
                        request.cookies.set(name, value);
                    });

                    response = NextResponse.next({
                        request,
                    });

                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, options);
                    });
                },
            },
        }
    );

    const {
        data: { user },
    } = await supabase.auth.getUser();

    const isLoginPage = pathname === "/admin/login";
    const authorized = isAuthorizedAdmin(user);

    // Redirect visitors without a valid session to login.
    if (!user && !isLoginPage) {
        return NextResponse.redirect(
            new URL("/admin/login", request.url)
        );
    }

    // Authenticated users without admin privileges cannot enter /admin.
    if (user && !authorized) {
        if (isLoginPage) {
            return response;
        }

        const unauthorizedUrl = new URL("/admin/login", request.url);
        unauthorizedUrl.searchParams.set("error", "unauthorized");
        return NextResponse.redirect(unauthorizedUrl);
    }

    // Redirect authorized logged-in users away from the login page.
    if (user && authorized && isLoginPage) {
        const redirectResponse = NextResponse.redirect(
            new URL("/admin", request.url)
        );
        response.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie);
        });
        return redirectResponse;
    }

    return response;
}

export const config = {
    matcher: ["/admin", "/admin/:path*"],
};
