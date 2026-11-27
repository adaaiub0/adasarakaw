import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Loader2, MailCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/use-auth-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeRedirectPath } from "@/lib/safe-redirect";

type AuthSearch = { mode: "login" | "signup"; redirect?: string };

const authSearchSchema = z.object({
  mode: z.enum(["login", "signup"]).default("signup"),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "چوونەژوورەوە و خۆتۆمارکردن — ئەدا سەرەکەو" },
      {
        name: "description",
        content: "هەژمارێکی نوێ دروست بکە یان بچۆژوورەوە بۆ دروستکردنی ڕاپۆرت و سیمیناری بە AI.",
      },
      { property: "og:title", content: "چوونەژوورەوە و خۆتۆمارکردن — ئەدا سەرەکەو" },
      {
        property: "og:description",
        content: "هەژمارێکی نوێ دروست بکە یان بچۆژوورەوە بۆ دروستکردنی ڕاپۆرت و سیمیناری بە AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const parsed = authSearchSchema.safeParse(search);
    if (!parsed.success) return { mode: "signup" };
    const target = safeRedirectPath(parsed.data.redirect);
    return target ? { mode: parsed.data.mode, redirect: target } : { mode: parsed.data.mode };
  },
  component: AuthPage,
});

function AuthPage() {
  const { mode, redirect } = Route.useSearch();
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const router = useRouter();
  const { session } = useAuthSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  async function finishSignIn() {
    const target = redirect ?? "/dashboard";
    if (target === "/dashboard") {
      await navigate({ to: "/dashboard" });
      return;
    }
    await router.navigate({ href: target, replace: true });
  }

  // Someone already signed in who lands here goes straight to where they were
  // heading instead of staring at a form they do not need.
  useEffect(() => {
    if (!session) return;
    const target = redirect ?? "/dashboard";
    if (target === "/dashboard") void navigate({ to: "/dashboard" });
    else void router.navigate({ href: target, replace: true });
  }, [session, redirect, navigate, router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        // Auto-confirm is on, so signup normally returns a session right away.
        if (data.session) {
          await finishSignIn();
          return;
        }
        setEmailSent(true);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast.error(
          error.message === "Invalid login credentials"
            ? "ئیمەیڵ یان وشەی نهێنی هەڵەیە."
            : error.message,
        );
        return;
      }
      await finishSignIn();
    } finally {
      setBusy(false);
    }
  }

  async function sendResetLink() {
    if (!email) {
      toast.error("سەرەتا ئیمەیڵەکەت بنووسە.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("ئیمەیڵی نوێکردنەوەی وشەی نهێنی نێردرا.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" className="hero-glow flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border bg-card/70 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="grid size-11 place-items-center rounded-xl bg-brand text-primary-foreground">
            <Sparkles className="size-5" />
          </div>
          <h1 className="text-brand mt-4 text-2xl font-extrabold">
            {emailSent ? "ئیمەیڵەکەت بپشکنە" : isSignup ? "هەژماری نوێ دروست بکە" : "بەخێربێیتەوە"}
          </h1>
        </div>

        {emailSent ? (
          <div className="text-center">
            <MailCheck className="mx-auto size-10 text-cyan" />
            <p className="mt-4 leading-loose text-muted-foreground">
              هەژمارەکەت دروستکرا. تکایە ئیمەیڵەکەت بپشکنە و گرێی پشتڕاستکردنەوە کلیک بکە، پاشان
              بچۆژوورەوە.
            </p>
            <Link
              to="/auth"
              search={{ mode: "login" }}
              className="mt-6 inline-block rounded-xl bg-brand px-6 py-3 font-semibold text-primary-foreground"
            >
              چوونەژوورەوە
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            {isSignup && (
              <div className="space-y-2">
                <Label htmlFor="name">ناو</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ناوی تەواو"
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">ئیمەیڵ</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                dir="ltr"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">وشەی نهێنی</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                dir="ltr"
                minLength={6}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
              />
            </div>

            <Button
              type="submit"
              disabled={busy}
              className="w-full gap-2 rounded-xl bg-brand py-5 font-semibold text-primary-foreground hover:opacity-90"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {isSignup ? "خۆتۆمارکردن" : "چوونەژوورەوە"}
            </Button>

            {!isSignup && (
              <button
                type="button"
                onClick={sendResetLink}
                disabled={busy}
                className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
              >
                وشەی نهێنیت لەبیرچووە؟
              </button>
            )}
          </form>
        )}

        {!emailSent && (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {isSignup ? "هەژمارت هەیە؟ " : "هەژمارت نییە؟ "}
            <Link
              to="/auth"
              search={isSignup ? { mode: "login" } : { mode: "signup" }}
              className="font-semibold text-cyan underline-offset-4 hover:underline"
            >
              {isSignup ? "چوونەژوورەوە" : "خۆتۆمارکردن"}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
