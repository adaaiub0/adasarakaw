import { createFileRoute, Link } from "@tanstack/react-router";
import { Presentation, Loader2, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { BackgroundPicker, SeminarDeck, type SlideTheme } from "@/components/seminar-deck";
import { supabase } from "@/integrations/supabase/client";
import { wordsPerSlide } from "@/lib/seminar-prompt";
import { SeminarTemplatePicker } from "@/components/seminar-template-picker";
import type { SeminarTemplate } from "@/lib/seminar-templates";

const SNAP_URL =
  "https://www.snapchat.com/@vx.ada00?sender_web_id=e01e63f9-a59b-4611-8004-8044d40a74b1";
const SUB_KEY = "snap-subscribed";

export const Route = createFileRoute("/_authenticated/seminar")({
  head: () => ({
    meta: [
      { title: "سیمیناری AI — Sarakaw Dev" },
      { name: "description", content: "سلایدی سیمیناری مۆدێرن و پیشەیی بە زیرەکی دەستکرد دروست بکە." },
      { property: "og:title", content: "سیمیناری AI — Sarakaw Dev" },
      { property: "og:description", content: "سلایدی سیمیناری مۆدێرن و پیشەیی بە زیرەکی دەستکرد دروست بکە." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SeminarPage,
});

function SeminarPage() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [clicked, setClicked] = useState(false);
  useEffect(() => setSubscribed(localStorage.getItem(SUB_KEY) === "1"), []);

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        {subscribed === null ? null : subscribed ? (
          <SeminarForm />
        ) : (
          <div className="rounded-2xl border bg-card p-8 text-center">
            <h1 className="text-2xl font-extrabold">سەرەتا سەبسکڕایبی سناپچاتەکەم بکە</h1>
            <p className="mt-3 text-muted-foreground">
              بۆ دروستکردنی سیمینار و سیمینار، پێویستە سەرەتا سەبسکڕایبی سناپچاتەکەم بکەیت.
            </p>
            <a
              href={SNAP_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() => setClicked(true)}
              className="mt-6 inline-block rounded-lg bg-brand px-5 py-2.5 font-medium text-primary-foreground"
            >
              سەبسکڕایب لە سناپچات
            </a>
            <div className="mt-4">
              <Button
                variant="outline"
                disabled={!clicked}
                onClick={() => {
                  localStorage.setItem(SUB_KEY, "1");
                  setSubscribed(true);
                }}
                className="rounded-lg border px-5 py-2.5 disabled:opacity-50"
              >
                سەبسکڕایبم کرد، بەردەوام بە
              </Button>
              {!clicked && <p className="mt-2 text-xs text-muted-foreground">سەرەتا دوگمەی سەبسکڕایب دابگرە</p>}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function SeminarForm() {
  const [title, setTitle] = useState("");
  const [university, setUniversity] = useState("");
  const [pages, setPages] = useState(10);
  const [language, setLanguage] = useState<"ku" | "ar" | "en">("ku");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [theme, setTheme] = useState<SlideTheme>("paper");
  const [template, setTemplate] = useState<SeminarTemplate>("classic");
  const [resultLanguage, setResultLanguage] = useState("ku");
  const [resultUniversity, setResultUniversity] = useState("");
  const [autoImages, setAutoImages] = useState(true);

  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [busy]);

  const target = pages * wordsPerSlide;
  const words = result.trim() ? result.trim().split(/\s+/).length : 0;
  const pct = busy ? Math.min(97, Math.round((words / target) * 100)) : result ? 100 : 0;
  const secs = busy && startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setResult("");
    setResultLanguage(language);
    setResultUniversity(university);
    setStartedAt(Date.now());
    setNow(Date.now());
    try {
      const { data: s } = await supabase.auth.getSession();
      const res = await fetch("/api/seminar", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${s.session?.access_token ?? ""}` },
        body: JSON.stringify({
          title,
          pages,
          language,
          ...(university.trim() ? { university } : {}),
          ...(notes.trim() ? { notes } : {}),
        }),
      });
      if (!res.ok || !res.body) {
        toast.error(res.status === 429 ? "داواکاری زۆرە، کەمێکی تر هەوڵ بدەرەوە." : res.status === 402 ? "باڵانسی AI تەواو بووە." : "هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە.");
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        if (text.includes("[[ERROR]]")) {
          text = text.replace(/\s*\[\[ERROR\]\]/, "");
          toast.error("نووسین ڕاوەستا، دووبارە هەوڵ بدەرەوە.");
          setResult(text);
          break;
        }
        setResult(text);
      }
      if (!text.trim()) toast.error("هیچ دەقێک دروست نەبوو، دووبارە هەوڵ بدەرەوە.");
    } catch {
      toast.error("هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded-lg border bg-background px-3 py-2 outline-none focus:border-primary";

  return (
    <>
      <h1 className="flex items-center gap-2 text-3xl font-extrabold">
        <Presentation className="size-7" /> <span className="text-brand">سیمیناری AI</span>
      </h1>
      <p className="mt-2 text-muted-foreground">زانیارییەکان بنووسە و سلایدەکانی سیمینارەکەت وەربگرە.</p>

      <form onSubmit={onSubmit} className="mt-6 max-w-3xl space-y-4 rounded-lg border bg-card p-6">
        <label className="block text-sm">
          ناونیشانی سیمینار
          <input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          زانکۆ / بەش (ئارەزوومەندانە)
          <input value={university} onChange={(e) => setUniversity(e.target.value)} className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            ژمارەی سلاید
            <input type="number" min={3} max={30} value={pages} onChange={(e) => setPages(Number(e.target.value))} className={field} />
          </label>
          <label className="block text-sm">
            زمان
            <select value={language} onChange={(e) => setLanguage(e.target.value as "ku" | "ar" | "en")} className={field}>
              <option value="ku">کوردی</option>
              <option value="ar">عەرەبی</option>
              <option value="en">ئینگلیزی</option>
            </select>
          </label>
        </div>
        <label className="block text-sm">
          تێبینی زیاتر (ئارەزوومەندانە)
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={field} />
        </label>
        <BackgroundPicker theme={theme} onChange={setTheme} />
        <SeminarTemplatePicker template={template} onChange={setTemplate} />
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border bg-background p-4 text-sm">
          <input type="checkbox" checked={autoImages} onChange={(event) => setAutoImages(event.target.checked)} className="mt-1 size-4 accent-primary" />
          <span><span className="block font-semibold">وێنەی AI بۆ هەموو سلایدەکان</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">بۆ هەموو سلایدەکان، لە یەکەمەوە تا کۆتایی، وێنەیەکی گونجاو دروست دەکرێت.</span></span>
        </label>
        <Button disabled={busy} className="w-full bg-brand">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {busy ? "دروستدەکرێت..." : "دروستکردنی سیمینار"}
        </Button>
      </form>

      {busy && (
        <div className="mt-4 rounded-xl border bg-card p-4" role="status" aria-label="seminar-progress">
          <div className="mb-2 flex justify-between text-sm text-muted-foreground">
            <span>{words === 0 ? "AI بیر دەکاتەوە..." : `${words} / ~${target} وشە نووسرا`}</span>
            <span>{pct}% · {secs} چرکە</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-brand transition-all duration-500" style={{ width: `${Math.max(pct, 3)}%` }} />
          </div>
        </div>
      )}

      {result && <SeminarDeck text={result} theme={theme} onThemeChange={setTheme} template={template} onTemplateChange={setTemplate} language={resultLanguage} university={resultUniversity} busy={busy} autoImages={autoImages} topic={title} />}
      <Link to="/dashboard" className="mt-6 inline-block text-sm text-muted-foreground">← گەڕانەوە بۆ داشبۆرد</Link>
    </>
  );
}
