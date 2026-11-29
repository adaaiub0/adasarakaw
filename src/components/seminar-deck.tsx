import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Download, Grid2X2, ImagePlus, Loader2, Maximize, NotebookPen, Palette, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { layoutSeminarSlides, parseSeminarSlides, type SeminarSlide } from "@/lib/seminar-slides";

export const slideThemes = [
  { id: "paper", label: "سپـی" },
  { id: "charcoal", label: "ڕەش" },
  { id: "forest", label: "سەوز" },
  { id: "cherry", label: "سوور" },
  { id: "ocean", label: "شین" },
  { id: "rose", label: "پەمەیی" },
] as const;
export type SlideTheme = (typeof slideThemes)[number]["id"];

export function BackgroundPicker({ theme, onChange }: { theme: SlideTheme; onChange: (theme: SlideTheme) => void }) {
  return <fieldset className="space-y-3">
    <legend className="flex items-center gap-2 text-sm font-semibold"><Palette className="size-4" /> ڕەنگی پاشبنەما</legend>
    <div className="flex flex-wrap gap-3">
      {slideThemes.map((item) => <Button key={item.id} type="button" size="icon" variant="outline" title={item.label} aria-label={`Background: ${item.id}`} aria-pressed={theme === item.id} onClick={() => onChange(item.id)} className={`deck-swatch deck-theme-${item.id} ${theme === item.id ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}>
        {theme === item.id && <Check />}
      </Button>)}
    </div>
  </fieldset>;
}

interface ScaledSlideProps {
  slide: SeminarSlide;
  index: number;
  total: number;
  theme: SlideTheme;
  language: string;
  university?: string;
  image?: string | undefined;
  imageLoading?: boolean | undefined;
  animated?: boolean;
}

export function ScaledSlide({ slide, index, total, theme, language, university = "", image, imageLoading = false, animated = false }: ScaledSlideProps) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(Math.min(entry.contentRect.width / 1920, entry.contentRect.height / 1080));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const bookend = index === 0 || index === total - 1;
  const hasVisual = Boolean(image || imageLoading);
  const dense = slide.points.join(" ").length > 240;
  const longTitle = slide.title.length > 50;
  return <div ref={host} className={`deck-slide-host deck-theme-${theme}`}>
    <article dir={language === "en" ? "ltr" : "rtl"} className={`slide-content ${bookend ? "slide-bookend" : ""} ${hasVisual ? "slide-has-photo" : ""} ${dense ? "slide-dense" : ""} ${longTitle ? "slide-long-title" : ""} ${animated ? "slide-animated" : ""}`} style={{ "--scale": scale } as CSSProperties}>
      <div className="slide-ambient" aria-hidden="true" />
      <header className="slide-top"><span>{university || "Sarakaw Dev"}</span><span>SEMINAR / {String(index + 1).padStart(2, "0")}</span></header>
      <div className="slide-main">
        <div className="slide-copy">
          <div className="slide-heading"><span className="slide-kicker">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span><h2 className={bookend ? "slide-title-lg" : "slide-title"}>{slide.title}</h2></div>
          <div className={`slide-points ${!bookend && !hasVisual && slide.points.length >= 3 ? "slide-points-grid" : ""}`}>
            {slide.points.map((point, i) => <div key={`${i}-${point}`} className="slide-point" style={{ "--point-delay": `${0.42 + i * 0.2}s` } as CSSProperties}><span className="slide-point-number">{String(i + 1).padStart(2, "0")}</span><p className="slide-body">{point}</p></div>)}
          </div>
        </div>
        {hasVisual && <figure className="slide-photo">
          {image ? <img src={image} alt={slide.imagePrompt || slide.title} /> : <div className="slide-photo-loading"><Loader2 className="size-10 animate-spin" /><span>وێنە دروستدەکرێت...</span></div>}
          <figcaption>نموونەی بەصری · {String(index + 1).padStart(2, "0")}</figcaption>
        </figure>}
      </div>
      <footer className="slide-bottom"><span>{slide.title}</span><span>{index + 1} / {total}</span></footer>
    </article>
  </div>;
}

async function requestSlideImage(topic: string, slide: SeminarSlide) {
  const { data: session } = await supabase.auth.getSession();
  const response = await fetch("/api/seminar-image", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${session.session?.access_token ?? ""}` },
    body: JSON.stringify({ topic, slideTitle: slide.title, points: slide.points, ...(slide.imagePrompt ? { imagePrompt: slide.imagePrompt } : {}) }),
  });
  if (!response.ok) throw new Error(String(response.status));
  const body = await response.json() as { image?: string };
  if (!body.image) throw new Error("missing-image");
  return body.image;
}

interface SeminarDeckProps {
  text: string;
  theme: SlideTheme;
  onThemeChange: (theme: SlideTheme) => void;
  language: string;
  university: string;
  busy: boolean;
  autoImages: boolean;
  topic: string;
}

export function SeminarDeck({ text, theme, onThemeChange, language, university, busy, autoImages, topic }: SeminarDeckProps) {
  const slides = useMemo(() => layoutSeminarSlides(parseSeminarSlides(text)), [text]);
  const [index, setIndex] = useState(0);
  const [grid, setGrid] = useState(false);
  const [notes, setNotes] = useState(true);
  const [presenting, setPresenting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [images, setImages] = useState<Record<number, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<number, boolean>>({});
  const [imageProgress, setImageProgress] = useState({ done: 0, total: 0 });
  const autoStarted = useRef(false);
  const startX = useRef(0);
  const current = Math.min(index, Math.max(0, slides.length - 1));
  const slide = slides[current];
  const originalTitle = useRef("");
  const opened = useRef(false);

  const generateOne = useCallback(async (i: number, item: SeminarSlide, quiet = false) => {
    setImageLoading((value) => ({ ...value, [i]: true }));
    try {
      const source = await requestSlideImage(topic, item);
      setImages((value) => ({ ...value, [i]: source }));
      if (!quiet) toast.success("وێنەکە زیادکرا");
      return true;
    } catch {
      if (!quiet) toast.error("وێنەکە دروست نەبوو، دووبارە هەوڵ بدەرەوە.");
      return false;
    } finally {
      setImageLoading((value) => ({ ...value, [i]: false }));
    }
  }, [topic]);

  useEffect(() => {
    if (busy) {
      autoStarted.current = false;
      setImages({});
      setImageLoading({});
      setImageProgress({ done: 0, total: 0 });
      setIndex(0);
      setAutoPlay(false);
      return;
    }
    if (!autoImages || autoStarted.current || slides.length === 0) return;
    autoStarted.current = true;
    const targets = slides.map((item, i) => ({ item, i })).filter(({ item, i }) => item.imagePrompt && i < slides.length - 1);
    if (targets.length === 0) return;
    let cursor = 0;
    let failures = 0;
    let cancelled = false;
    setImageProgress({ done: 0, total: targets.length });
    const worker = async () => {
      while (cursor < targets.length && !cancelled) {
        const target = targets[cursor++];
        if (!target) break;
        const ok = await generateOne(target.i, target.item, true);
        if (!ok) failures += 1;
        if (!cancelled) setImageProgress((value) => ({ ...value, done: value.done + 1 }));
      }
    };
    void Promise.all(Array.from({ length: Math.min(2, targets.length) }, () => worker())).then(() => {
      if (!cancelled && failures > 0) toast.error("هەندێک وێنە دروست نەبوون؛ دەتوانیت بە دوگمەی وێنە دووبارە هەوڵ بدەیتەوە.");
    });
    return () => { cancelled = true; };
  }, [autoImages, busy, generateOne, slides]);

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    originalTitle.current = document.title;
    const value = Number(new URL(window.location.href).searchParams.get("slide"));
    if (Number.isInteger(value) && value > 0) setIndex(value - 1);
  }, []);
  useEffect(() => {
    if (!slide) return;
    const url = new URL(window.location.href);
    url.searchParams.set("slide", String(current + 1));
    window.history.replaceState(window.history.state, "", url);
    document.title = `${current + 1}/${slides.length} — ${slide.title}`;
  }, [current, slide, slides.length]);
  useEffect(() => () => { if (originalTitle.current) document.title = originalTitle.current; }, []);
  useEffect(() => {
    const changed = () => setPresenting(Boolean(document.fullscreenElement));
    const afterPrint = () => setPrinting(false);
    document.addEventListener("fullscreenchange", changed);
    window.addEventListener("afterprint", afterPrint);
    return () => { document.removeEventListener("fullscreenchange", changed); window.removeEventListener("afterprint", afterPrint); };
  }, []);
  useEffect(() => {
    if (!printing) return;
    const timer = setTimeout(() => window.print(), 150);
    return () => clearTimeout(timer);
  }, [printing]);
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setTimeout(() => {
      if (current >= slides.length - 1) setAutoPlay(false);
      else setIndex(current + 1);
    }, 7200);
    return () => window.clearTimeout(timer);
  }, [autoPlay, current, slides.length]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!presenting || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
      if (["ArrowRight", " "].includes(event.key)) { event.preventDefault(); setIndex((v) => Math.min(v + 1, slides.length - 1)); }
      if (event.key === "ArrowLeft") { event.preventDefault(); setIndex((v) => Math.max(v - 1, 0)); }
      if (event.key === "Escape") { setPresenting(false); setAutoPlay(false); if (document.fullscreenElement) void document.exitFullscreen(); }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [presenting, slides.length]);

  if (!slide) return null;
  const renderSlide = (item: SeminarSlide, i: number, animated = false) => <ScaledSlide key={`${i}-${item.title}`} slide={item} index={i} total={slides.length} theme={theme} language={language} university={university} image={images[i]} imageLoading={imageLoading[i]} animated={animated} />;

  return <section aria-label="seminar-result" className="mt-8 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">سلایدەکان <span className="text-sm font-normal text-muted-foreground">{slides.length}</span></h2>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="icon" title="کۆپی دەق" aria-label="Copy text" disabled={busy} onClick={async () => { try { await navigator.clipboard.writeText(text); toast.success("کۆپی کرا"); } catch { toast.error("کۆپی نەکرا"); } }}><Copy /></Button>
        <Button variant="outline" size="icon" title="وێنەی ئەم سلایدە" aria-label="Generate slide image" disabled={busy || imageLoading[current]} onClick={() => void generateOne(current, slide)}>{imageLoading[current] ? <Loader2 className="animate-spin" /> : <ImagePlus />}</Button>
        <Button variant="outline" size="icon" title={autoPlay ? "وەستاندنی پێشکەشکردنی خۆکار" : "پێشکەشکردنی خۆکار"} aria-label={autoPlay ? "Pause autoplay" : "Play autoplay"} aria-pressed={autoPlay} disabled={busy} onClick={() => { if (!autoPlay && current === slides.length - 1) setIndex(0); setAutoPlay(!autoPlay); }}>{autoPlay ? <Pause /> : <Play />}</Button>
        <Button variant="outline" size="icon" title="هەموو سلایدەکان" aria-label="Slide overview" aria-pressed={grid} onClick={() => setGrid(!grid)}><Grid2X2 /></Button>
        <Button variant="outline" size="icon" title="تێبینی" aria-label="Speaker notes" aria-pressed={notes} onClick={() => setNotes(!notes)}><NotebookPen /></Button>
        <Button variant="outline" disabled={busy} onClick={() => { setPrinting(true); toast.info('لە پەنجەرەی چاپ، "Save as PDF" هەڵبژێرە.'); }}><Download /> PDF</Button>
        <Button disabled={busy} onClick={async () => { try { await document.documentElement.requestFullscreen(); } catch { /* Full viewport remains available when fullscreen is denied. */ } setPresenting(true); }}><Maximize /> پێشکەشکردن</Button>
      </div>
    </div>
    <BackgroundPicker theme={theme} onChange={onThemeChange} />
    {imageProgress.total > 0 && <div className="rounded-lg border bg-card p-3 text-sm" role="status" aria-label="image-progress">
      <div className="mb-2 flex justify-between gap-4"><span>{imageProgress.done < imageProgress.total ? "وێنە بەصرییەکان دروستدەکرێن..." : "وێنە بەصرییەکان ئامادەن"}</span><span>{imageProgress.done} / {imageProgress.total}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-brand transition-all duration-500" style={{ width: `${(imageProgress.done / imageProgress.total) * 100}%` }} /></div>
    </div>}
    <div className={presenting ? "deck-presenter" : "deck-editor"} onTouchStart={(e) => { startX.current = e.touches[0]?.clientX ?? 0; }} onTouchEnd={(e) => { const delta = (e.changedTouches[0]?.clientX ?? startX.current) - startX.current; if (Math.abs(delta) > 50) setIndex(Math.max(0, Math.min(slides.length - 1, current + (delta < 0 ? 1 : -1)))); }}>
      {presenting && <Button className="deck-exit" variant="secondary" size="icon" aria-label="Exit presentation" title="دەرچوون" onClick={() => { setPresenting(false); setAutoPlay(false); if (document.fullscreenElement) void document.exitFullscreen(); }}><X /></Button>}
      {grid && !presenting ? <div className="grid gap-4 sm:grid-cols-2">{slides.map((item, i) => <Button key={`${i}-${item.title}`} variant="ghost" className="deck-thumbnail h-auto flex-col p-0" aria-label={`Open slide ${i + 1}`} onClick={() => { setIndex(i); setGrid(false); }}>{renderSlide(item, i)}<span className="w-full truncate py-2 text-start">{i + 1}. {item.title}</span></Button>)}</div> : renderSlide(slide, current, true)}
      {(!grid || presenting) && <div className="deck-navigation" dir="ltr">
        <Button variant="secondary" size="icon" disabled={current === 0} title="پێشوو" aria-label="Previous slide" onClick={() => setIndex(current - 1)}><ArrowLeft /></Button>
        <span className="min-w-16 text-center text-sm tabular-nums">{current + 1} / {slides.length}</span>
        <Button variant="secondary" size="icon" disabled={current === slides.length - 1} title="دواتر" aria-label="Next slide" onClick={() => setIndex(current + 1)}><ArrowRight /></Button>
      </div>}
    </div>
    {notes && !presenting && <label className="block text-sm font-medium">تێبینی پێشکەشکار<textarea dir={language === "en" ? "ltr" : "rtl"} aria-label="Presenter notes" rows={3} className="mt-2 w-full rounded-md border bg-background p-3 font-normal leading-7" value={edits[current] ?? slide.notes} onChange={(event) => setEdits({ ...edits, [current]: event.target.value })} /></label>}
    {printing && <div className="deck-print">{slides.map((item, i) => <div className={`deck-print-page deck-theme-${theme}`} key={`${i}-${item.title}`}><ScaledSlide slide={item} index={i} total={slides.length} theme={theme} language={language} university={university} image={images[i]} /></div>)}</div>}
  </section>;
}
