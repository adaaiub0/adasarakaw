import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Brain, Sigma, FileText, Presentation } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { useAuthSession } from "@/hooks/use-auth-session";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "داشبۆرد — Sarakaw Dev" },
      { name: "description", content: "ڕاپۆرت و سیمینارەکانت لێرە دروست بکە و بەڕێوەیان ببە." },
      { property: "og:title", content: "داشبۆرد — Sarakaw Dev" },
      { property: "og:description", content: "ڕاپۆرت و سیمینارەکانت لێرە دروست بکە و بەڕێوەیان ببە." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

const tools = [
  { icon: FileText, title: "ڕاپۆرتی زانکۆیی", desc: "ڕاپۆرتێکی ئەکادیمی تەواو بە AI دروست بکە.", to: "/report" as const },
  { icon: Presentation, title: "سیمینار", desc: "سلایدی مۆدێرن و پیشەیی بۆ پێشکەشکردن.", to: "/seminar" as const },
  { icon: Sigma, title: "پرسیاری بیرکاری", desc: "چارەسەری هەنگاو بە هەنگاوی پرسیارە بیرکارییەکان.", to: "/math" as const },
  { icon: Brain, title: "یاریدەدەری AI", desc: "پرسیار بکە و وەڵامی زیرەک وەربگرە.", to: "/assistant" as const },
];

function Dashboard() {
  const { user } = useAuthSession();
  const name =
    (user?.user_metadata?.["display_name"] as string | undefined) ?? user?.email?.split("@")[0] ?? "";

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-extrabold">
          بەخێربێیت، <span className="text-brand">{name}</span>
        </h1>
        <p className="mt-2 text-muted-foreground">ئەمڕۆ دەتەوێت چی دروست بکەیت؟</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => {
            const { icon: Icon, title, desc } = t;
            const card = (
            <div className="rounded-2xl border bg-card p-6 transition hover:border-primary">
              <div className="grid size-11 place-items-center rounded-xl bg-brand text-primary-foreground">
                <Icon className="size-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
              <span className="mt-4 inline-block rounded-md bg-secondary px-2 py-1 text-xs">
                {"to" in t ? "ئێستا دەستپێبکە" : "بەم زووانە"}
              </span>
            </div>
            );
            return "to" in t ? <Link key={title} to={t.to}>{card}</Link> : <div key={title}>{card}</div>;
          })}
        </div>

        <section className="mt-10 rounded-2xl border bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="size-5" /> کارەکانی دوایی
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">هێشتا هیچ کارێکت دروست نەکردووە.</p>
        </section>
      </main>
    </div>
  );
}
