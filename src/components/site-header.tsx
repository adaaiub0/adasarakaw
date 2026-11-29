import { Link } from "@tanstack/react-router";
import { Languages, LogOut, Sparkles } from "lucide-react";

import { useAuthSession, useSignOut } from "@/hooks/use-auth-session";

function displayName(user: { email?: string; user_metadata?: Record<string, unknown> } | null) {
  const fromProfile = user?.user_metadata?.["display_name"];
  if (typeof fromProfile === "string" && fromProfile.trim()) return fromProfile.trim();
  return user?.email?.split("@")[0] ?? "بەکارهێنەر";
}

export function SiteHeader() {
  const { user } = useAuthSession();
  const signOut = useSignOut();

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid size-9 place-items-center rounded-lg bg-brand text-primary-foreground">
            <Sparkles className="size-5" />
          </div>
          <span className="text-brand text-lg font-extrabold">ئەدا سەرەکەو</span>
        </Link>

        <nav className="flex items-center gap-3 text-sm">
          <button className="hidden items-center gap-2 rounded-lg border px-3 py-1.5 sm:flex">
            <Languages className="size-4" />
            کوردی
          </button>

          {user ? (
            <>
              <Link to="/dashboard" className="px-2">
                داشبۆرد
              </Link>
              <span className="max-w-40 truncate rounded-lg border bg-secondary px-3 py-1.5">
                {displayName(user)}
              </span>
              <button
                onClick={signOut}
                className="flex items-center gap-2 rounded-lg border px-3 py-1.5 hover:bg-secondary"
              >
                <LogOut className="size-4" />
                دەرچوون
              </button>
            </>
          ) : (
            <>
              <Link to="/auth" search={{ mode: "login" }} className="px-2">
                چوونەژوورەوە
              </Link>
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="rounded-lg bg-brand px-3 py-1.5 font-medium text-primary-foreground"
              >
                خۆتۆمارکردن
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
