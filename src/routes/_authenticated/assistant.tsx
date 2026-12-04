import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Brain, Loader2, Send, Trash2 } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "یاریدەدەری AI — Sarakaw Dev" },
      { name: "description", content: "پرسیار بکە و وەڵامی زیرەک وەربگرە." },
      { property: "og:title", content: "یاریدەدەری AI — Sarakaw Dev" },
      { property: "og:description", content: "پرسیار بکە و وەڵامی زیرەک وەربگرە." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Assistant,
});

type Msg = { role: "user" | "assistant"; content: string };

function Assistant() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true); setErr("");
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ messages: next.slice(-20) }),
      });
      if (!res.ok || !res.body) throw new Error(res.status === 429 ? "زۆر داواکاری نێردرا، کەمێک چاوەڕێ بکە." : res.status === 402 ? "باڵانسی AI تەواو بووە." : "هەڵەیەک ڕوویدا، دووبارە هەوڵ بدەوە.");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        const shown = acc.replace("[[ERROR]]", "");
        setMessages([...next, { role: "assistant", content: shown }]);
      }
      if (acc.includes("[[ERROR]]")) setErr("وەڵامەکە تەواو نەبوو.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "هەڵە");
      setMessages(next);
    } finally { setBusy(false); }
  }

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold">
            <span className="grid size-10 place-items-center rounded-xl bg-brand text-primary-foreground"><Brain className="size-5" /></span>
            یاریدەدەری <span className="text-brand">AI</span>
          </h1>
          {messages.length > 0 && (
            <button onClick={() => { setMessages([]); setErr(""); }} disabled={busy} className="flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm text-muted-foreground disabled:opacity-50">
              <Trash2 className="size-4" /> گفتوگۆی نوێ
            </button>
          )}
        </div>

        <div className="mt-6 flex-1 space-y-4">
          {messages.length === 0 && (
            <div className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">
              <p className="text-lg font-bold text-foreground">چۆن یارمەتیت بدەم؟</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {["بابەتێک بۆ ڕاپۆرتی زانکۆ پێشنیار بکە", "زیرەکی دەستکرد بە ساکاری ڕوون بکەرەوە", "چۆن باشتر بخوێنم بۆ تاقیکردنەوە؟", "پێناسەیەکی کورتی ئینەرژی خۆر بنووسە"].map((s) => (
                  <button key={s} onClick={() => setInput(s)} className="rounded-xl border bg-background p-3 text-sm transition hover:border-primary">{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-start" : "flex justify-end"}>
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 leading-8 ${m.role === "user" ? "bg-brand text-primary-foreground" : "border bg-card"}`}>
                {m.content || <Loader2 className="size-4 animate-spin" />}
              </div>
            </div>
          ))}
          {err && <p className="text-sm text-pink">{err}</p>}
          <div ref={end} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="sticky bottom-0 mt-4 flex gap-2 bg-background py-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={1}
            placeholder="پرسیارەکەت بنووسە..."
            aria-label="پرسیار"
            className="min-h-12 flex-1 resize-none rounded-xl border bg-card px-4 py-3 outline-hidden focus:border-primary"
          />
          <button type="submit" disabled={busy || !input.trim()} aria-label="ناردن" className="grid size-12 place-items-center rounded-xl bg-brand text-primary-foreground disabled:opacity-50">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5 -scale-x-100" />}
          </button>
        </form>
      </main>
    </div>
  );
}
