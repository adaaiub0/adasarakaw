import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Sigma as Brain, Loader2, Send, Trash2, ImagePlus, X, Calculator } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { readMathPhoto, type MathMessage } from "@/lib/math-input";
import { solveMath } from "@/lib/math.functions";
import { MathKeyboard } from "@/components/math-keyboard";
import { editMathInput } from "@/lib/scientific-calculator";

export const Route = createFileRoute("/_authenticated/math")({
  head: () => ({
    meta: [
      { title: "پرسیاری بیرکاری — Sarakaw Dev" },
      { name: "description", content: "پرسیارێکی بیرکاری بنووسە و چارەسەری هەنگاو بە هەنگاو وەربگرە." },
      { property: "og:title", content: "پرسیاری بیرکاری — Sarakaw Dev" },
      { property: "og:description", content: "پرسیارێکی بیرکاری بنووسە و چارەسەری هەنگاو بە هەنگاو وەربگرە." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MathSolver,
});

type Msg = MathMessage;

function MathSolver() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [photo, setPhoto] = useState<string>("");
  const [readingPhoto, setReadingPhoto] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const questionInput = useRef<HTMLTextAreaElement>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  function insertKey(key: string) {
    const field = questionInput.current;
    const edited = editMathInput(input, field?.selectionStart ?? input.length, field?.selectionEnd ?? input.length, key);
    setInput(edited.value.slice(0, 8000));
    requestAnimationFrame(() => {
      field?.focus({ preventScroll: true });
      field?.setSelectionRange(edited.cursor, edited.cursor);
    });
  }
  const solve = useServerFn(solveMath);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    const text = input.trim();
    if ((!text && !photo) || busy || readingPhoto) return;
    const submittedPhoto = photo;
    const next: Msg[] = [...messages, { role: "user", content: text, ...(photo ? { image: photo } : {}) }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput(""); setPhoto(""); setBusy(true); setErr("");
    try {
      const res = await solve({ data: { messages: next.slice(-20) } });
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
      setMessages(messages);
      setInput(text); setPhoto(submittedPhoto);
    } finally { setBusy(false); }
  }

  return (
    <div dir="rtl" className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold">
            <span className="grid size-10 place-items-center rounded-xl bg-brand text-primary-foreground"><Brain className="size-5" /></span>
            پرسیاری <span className="text-brand">بیرکاری</span>
          </h1>
          {messages.length > 0 && (
            <Button variant="outline" onClick={() => { setMessages([]); setErr(""); setPhoto(""); }} disabled={busy || readingPhoto} className="text-muted-foreground">
              <Trash2 className="size-4" /> گفتوگۆی نوێ
            </Button>
          )}
        </div>

        <div className="mt-6 flex-1 space-y-4">
          {messages.length === 0 && (
            <div className="rounded-2xl border bg-card p-6 text-center text-muted-foreground">
              <p className="text-lg font-bold text-foreground">کام پرسیاری بیرکاری چارەسەر بکەم؟</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {["2x + 5 = 17", "x^2 - 5x + 6 = 0", "تەواوکاری (integral) x^2 dx لە 0 بۆ 3", "دیریڤەی sin(x)·x^2 بدۆزەوە"].map((s) => (
                  <Button variant="outline" key={s} onClick={() => setInput(s)} className="h-auto whitespace-normal p-3">{s}</Button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-start" : "flex justify-end"}>
              <div dir="auto" className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 leading-8 ${m.role === "user" ? "bg-brand text-primary-foreground" : "border bg-card"}`}>
                {m.image && <img src={m.image} alt="وێنەی پرسیاری بیرکاری" className="mb-2 max-h-64 w-full rounded-md object-contain" />}
                {m.content || (m.role === "assistant" ? <Loader2 className="size-4 animate-spin" /> : null)}
              </div>
            </div>
          ))}
          {err && <p className="text-sm text-pink">{err}</p>}
          <div ref={end} />
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="sticky bottom-0 mt-4 bg-background py-3">
          <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="وێنەی پرسیار" className="hidden" disabled={busy || readingPhoto} onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (!file) return;
            setReadingPhoto(true); setErr("");
            try { setPhoto(await readMathPhoto(file)); }
            catch (error) { setErr(error instanceof Error ? error.message : "وێنەکە ناخوێندرێتەوە."); }
            finally { setReadingPhoto(false); }
          }} />
          {photo && <div className="mb-3 flex items-start gap-2 rounded-md border bg-card p-2">
            <img src={photo} alt="پێشبینینی وێنەی پرسیار" className="h-28 min-w-0 flex-1 object-contain" />
            <Button type="button" variant="ghost" size="icon" disabled={busy || readingPhoto} aria-label="سڕینەوەی وێنە" title="سڕینەوەی وێنە" onClick={() => setPhoto("")}><X /></Button>
          </div>}
          <div className="flex items-end gap-2">
          <Button type="button" variant="outline" size="icon" className="size-12 shrink-0" disabled={busy || readingPhoto} aria-label="زیادکردنی وێنە" title="زیادکردنی وێنە" onClick={() => photoInput.current?.click()}>
            {readingPhoto ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          </Button>
          <textarea
            ref={questionInput}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={1}
            maxLength={8000}
            disabled={busy}
            placeholder="پرسیاری بیرکارییەکەت بنووسە..."
            aria-label="پرسیار"
            className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border bg-card px-4 py-3 outline-hidden focus:border-primary"
          />
          <Button type="submit" size="icon" disabled={busy || readingPhoto || (!input.trim() && !photo)} aria-label="ناردن" className="size-12 shrink-0 bg-brand text-primary-foreground">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5 -scale-x-100" />}
          </Button>
          </div>
        </form>
      </main>
      <Button type="button" variant="default" size="icon" className="fixed right-4 top-24 z-40 size-12 rounded-lg" aria-label="Open scientific calculator" aria-expanded={keyboardOpen} aria-controls="math-keyboard" title="Scientific calculator" onClick={() => setKeyboardOpen(!keyboardOpen)}><Calculator className="size-6" /></Button>
      <MathKeyboard open={keyboardOpen} onOpenChange={setKeyboardOpen} disabled={busy || readingPhoto} onInsert={insertKey} onKey={insertKey} />
    </div>
  );
}
