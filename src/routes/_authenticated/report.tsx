import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Download, FileText, Loader2, Sparkles } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/site-header";
import { generateReport } from "@/server/report.functions";

const SNAP_URL =
  "https://www.snapchat.com/add/haryad-nabaz?share_id=zmD5jvufQme7v3_PoDl3Sw&locale=en_US";
const SUB_KEY = "snap-subscribed";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({
    meta: [
      { title: "ڕاپۆرتی زانکۆیی AI — ئەدا سەرەکەو" },
      { name: "description", content: "ڕاپۆرتی ئەکادیمی تەواو بە زیرەکی دەستکرد دروست بکە." },
      { property: "og:title", content: "ڕاپۆرتی زانکۆیی AI — ئەدا سەرەکەو" },
      { property: "og:description", content: "ڕاپۆرتی ئەکادیمی تەواو بە زیرەکی دەستکرد دروست بکە." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [clicked, setClicked] = useState(false);
  useEffect(() => setSubscribed(localStorage.getItem(SUB_KEY) === "1"), []);

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-10">
        {subscribed === null ? null : subscribed ? (
          <ReportForm />
        ) : (
          <div className="rounded-2xl border bg-card p-8 text-center">
            <h1 className="text-2xl font-extrabold">سەرەتا سەبسکڕایبی سناپچاتەکەم بکە</h1>
            <p className="mt-3 text-muted-foreground">
              بۆ دروستکردنی ڕاپۆرت و سیمینار، پێویستە سەرەتا سەبسکڕایبی سناپچاتەکەم بکەیت.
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
              <button
                disabled={!clicked}
                onClick={() => {
                  localStorage.setItem(SUB_KEY, "1");
                  setSubscribed(true);
                }}
                className="rounded-lg border px-5 py-2.5 disabled:opacity-50"
              >
                سەبسکڕایبم کرد، بەردەوام بە
              </button>
              {!clicked && <p className="mt-2 text-xs text-muted-foreground">سەرەتا دوگمەی سەبسکڕایب دابگرە</p>}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ReportForm() {
  const run = useServerFn(generateReport);
  const [title, setTitle] = useState("");
  const [university, setUniversity] = useState("");
  const [pages, setPages] = useState(5);
  const [language, setLanguage] = useState<"ku" | "ar" | "en">("ku");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await run({
        data: {
          title,
          pages,
          language,
          ...(university.trim() ? { university } : {}),
          ...(notes.trim() ? { notes } : {}),
        },
      });
      if (r.ok) setResult(r.text);
      else toast.error(r.error);
    } catch {
      toast.error("هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەرەوە.");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const blob = new Blob([result], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${title || "report"}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const field = "mt-1 w-full rounded-lg border bg-background px-3 py-2 outline-none focus:border-primary";

  return (
    <>
      <h1 className="flex items-center gap-2 text-3xl font-extrabold">
        <FileText className="size-7" /> <span className="text-brand">ڕاپۆرتی زانکۆیی AI</span>
      </h1>
      <p className="mt-2 text-muted-foreground">زانیارییەکان بنووسە و ڕاپۆرتەکەت لە چەند چرکەیەکدا وەربگرە.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6">
        <label className="block text-sm">
          ناونیشانی ڕاپۆرت
          <input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
        </label>
        <label className="block text-sm">
          زانکۆ / بەش (ئارەزوومەندانە)
          <input value={university} onChange={(e) => setUniversity(e.target.value)} className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            ژمارەی لاپەڕە
            <input type="number" min={1} max={20} value={pages} onChange={(e) => setPages(Number(e.target.value))} className={field} />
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
        <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2.5 font-medium text-primary-foreground disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {busy ? "دروستدەکرێت..." : "دروستکردنی ڕاپۆرت"}
        </button>
      </form>

      {result && (
        <section className="mt-8 rounded-2xl border bg-card p-6">
          <div className="mb-4 flex gap-2">
            <button onClick={() => { void navigator.clipboard.writeText(result); toast.success("کۆپی کرا"); }} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm">
              <Copy className="size-4" /> کۆپی
            </button>
            <button onClick={download} className="flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm">
              <Download className="size-4" /> داگرتن
            </button>
          </div>
          <div className="whitespace-pre-wrap leading-8">{result}</div>
        </section>
      )}
      <Link to="/dashboard" className="mt-6 inline-block text-sm text-muted-foreground">← گەڕانەوە بۆ داشبۆرد</Link>
    </>
  );
}
