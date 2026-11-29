import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Presentation, Sparkles, Zap } from "lucide-react";

import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sarakaw Dev — ڕاپۆرت و سیمیناری AI" },
      { name: "description", content: "ڕاپۆرتی زانکۆیی و سیمیناری پیشەیی دروست بکە بە چەند چرکەیەک بە یارمەتی AI." },
      { property: "og:title", content: "Sarakaw Dev" },
      { property: "og:description", content: "ئەکادیمی نوێ بۆ قوتابی نوێ — ڕاپۆرت و سیمیناری AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const features = [
  { icon: FileText, title: "ڕاپۆرتی زانکۆیی AI", text: "ڕاپۆرتی زانستی بنووسە بە چاپی Word، ١ تا ١٠ لاپەڕە" },
  { icon: Presentation, title: "سیمیناری مۆدێرن", text: "سیمیناری PowerPoint بە دیزاینی نوێ و جوان" },
  { icon: Sparkles, title: "زیرەکی دەستکرد", text: "بە یارمەتی نوێترین مۆدێلەکانی AI" },
];

function Index() {
  return (
    <div dir="rtl" className="min-h-screen">
      <SiteHeader />

      <section className="hero-glow px-4 pb-28 pt-16 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border bg-secondary px-4 py-2 text-sm"><Sparkles className="size-4 text-cyan" />نوێترین تەکنەلۆجیای AI</span>
        <h1 className="text-brand mt-8 text-5xl font-extrabold md:text-7xl">ئەدا سەرەکەو</h1>
        <p className="mt-6 text-2xl font-bold">ئەکادیمی نوێ بۆ قوتابی نوێ</p>
        <p className="mt-4 text-muted-foreground">ڕاپۆرتی زانکۆ و سیمیناری پیشەیی دروست بکە بە چەند چرکەیەک</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link to="/auth" search={{ mode: "signup" }} className="flex items-center gap-2 rounded-xl bg-brand px-8 py-4 font-semibold text-primary-foreground"><Zap className="size-4" />دەستپێبکە بەخۆڕایی</Link>
          <a href="#features" className="rounded-xl border bg-secondary px-8 py-4 font-semibold">بزانە چۆن کاردەکات</a>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-brand mb-12 text-center text-4xl font-extrabold md:text-5xl">تواناکانی پلاتفۆرم</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-card p-8">
              <div className="grid size-14 place-items-center rounded-xl bg-brand text-primary-foreground"><Icon className="size-6" /></div>
              <h3 className="mt-6 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-brand text-4xl font-extrabold"></h2>
        <p className="mt-6 leading-loose text-muted-foreground"></p>
        <a href="https://t.me/ada_aiub" target="_blank" rel="noreferrer" className="mt-8 inline-block rounded-xl bg-brand px-8 py-4 font-semibold text-primary-foreground">پەیوەندیم پێوە بکە</a>
      </section>
    </div>
  );
}
