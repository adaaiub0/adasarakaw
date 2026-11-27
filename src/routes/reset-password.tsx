import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "نوێکردنەوەی وشەی نهێنی — ئەدا سەرەکەو" },
      {
        name: "description",
        content: "وشەی نهێنی نوێ دابنێ بۆ گەڕانەوە بۆ هەژمارەکەت لە ئەدا سەرەکەو.",
      },
      { property: "og:title", content: "نوێکردنەوەی وشەی نهێنی — ئەدا سەرەکەو" },
      {
        property: "og:description",
        content: "وشەی نهێنی نوێ دابنێ بۆ گەڕانەوە بۆ هەژمارەکەت لە ئەدا سەرەکەو.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  // The recovery link carries the session in the URL hash; the client needs a
  // moment to read it before updateUser() will accept a new password.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "PASSWORD_RECOVERY") setReady(true);
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      // Recovery sessions are exempt from the current-password requirement.
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("وشەی نهێنیت نوێکرایەوە.");
      await navigate({ to: "/auth", search: { mode: "login" } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir="rtl" className="hero-glow flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border bg-card/70 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="grid size-11 place-items-center rounded-xl bg-brand text-primary-foreground">
            <ShieldCheck className="size-5" />
          </div>
          <h1 className="text-brand mt-4 text-2xl font-extrabold">وشەی نهێنی نوێ دابنێ</h1>
        </div>

        {!ready ? (
          <p className="text-center leading-loose text-muted-foreground">
            گرێی نوێکردنەوەکە دروست نییە یان بەسەرچووە. تکایە لە ئیمەیڵەکەتەوە گرێی نوێتر داگیرسێنە.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="password">وشەی نهێنی نوێ</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                dir="ltr"
                minLength={6}
                autoComplete="new-password"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={busy}
              className="w-full gap-2 rounded-xl bg-brand py-5 font-semibold text-primary-foreground hover:opacity-90"
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              نوێکردنەوە
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            to="/auth"
            search={{ mode: "login" }}
            className="font-semibold text-cyan underline-offset-4 hover:underline"
          >
            گەڕانەوە بۆ چوونەژوورەوە
          </Link>
        </p>
      </div>
    </div>
  );
}
