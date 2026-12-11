import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Rafraîchit la session Supabase à chaque requête de page et réécrit les cookies.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (aEcrire) => {
          aEcrire.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          aEcrire.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Ne rien intercaler entre la création du client et cet appel : il valide le jeton.
  const { data } = await supabase.auth.getClaims();

  // Administration sans session : connexion, en gardant la page demandée (le rôle est vérifié par chaque page).
  const { pathname, search } = request.nextUrl;
  if (!data?.claims.sub && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = `?suite=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  // Espace livreur sans session : connexion par PIN.
  if (!data?.claims.sub && (pathname === "/livreur" || (pathname.startsWith("/livreur/") && pathname !== "/livreur/connexion"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/livreur/connexion";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|photos/|detoures/|illus/|marque/|paiement/).*)"],
};
