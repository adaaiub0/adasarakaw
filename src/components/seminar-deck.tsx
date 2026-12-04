import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Copy, Download, Grid2X2, ImagePlus, List, PencilLine, Loader2, Maximize, NotebookPen, Palette, PanelRight, Pause, Play, TimerReset, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SeminarTemplatePicker } from "@/components/seminar-template-picker";
import type { SeminarTemplate } from "@/lib/seminar-templates";
import { supabase } from "@/integrations/supabase/client";
import { deliverFile } from "@/lib/download-file";
import { createSeminarPptx, seminarFileName } from "@/lib/seminar-pptx";
import { DEFAULT_SLIDE_SECONDS, formatSlideTime, layoutSeminarSlides, normalizeSlideSeconds, parseSeminarSlides, seminarImageTargets, type SeminarSlide } from "@/lib/seminar-slides";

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
  template?: SeminarTemplate;
}

export function ScaledSlide({ slide, index, total, theme, language, university = "", image, imageLoading = false, animated = false, template = "classic" }: ScaledSlideProps) {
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
  return <div ref={host} className={`deck-slide-host deck-theme-${theme} deck-template-${template}`}>
    <article dir={language === "en" ? "ltr" : "rtl"} className={`slide-content ${bookend ? "slide-bookend" : ""} ${hasVisual ? "slide-has-photo" : ""} ${dense ? "slide-dense" : ""} ${longTitle ? "slide-long-title" : ""} ${slide.points.length >= 5 ? "slide-five" : ""} ${animated ? "slide-animated" : ""}`} style={{ "--scale": scale } as CSSProperties}>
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
          <span className="slide-photo-shine" aria-hidden="true" />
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
  template?: SeminarTemplate;
  onTemplateChange?: (template: SeminarTemplate) => void;
}

export function SeminarDeck({ text, theme, onThemeChange, language, university, busy, autoImages, topic, template = "classic", onTemplateChange }: SeminarDeckProps) {
  const baseSlides = useMemo(() => layoutSeminarSlides(parseSeminarSlides(text)), [text]);
  const [slideEdits, setSlideEdits] = useState<Record<number, { title?: string; points?: string[] }>>({});
  const slides = useMemo(() => baseSlides.map((item, i) => ({ ...item, title: slideEdits[i]?.title ?? item.title, points: slideEdits[i]?.points ?? item.points })), [baseSlides, slideEdits]);
  const [editing, setEditing] = useState(false);
  const [index, setIndex] = useState(0);
  const [grid, setGrid] = useState(false);
  const [notes, setNotes] = useState(true);
  const [presenting, setPresenting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [desktopSidebar, setDesktopSidebar] = useState(true);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [durations, setDurations] = useState<Record<number, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [slideSeconds, setSlideSeconds] = useState(0);
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [images, setImages] = useState<Record<number, string>>({});
  const [imageLoading, setImageLoading] = useState<Record<number, boolean>>({});
  const [imageProgress, setImageProgress] = useState({ done: 0, total: 0 });
  const [pptxPreparing, setPptxPreparing] = useState(false);
  const [pptxFile, setPptxFile] = useState<{ blob: Blob; name: string } | null>(null);
  const autoStarted = useRef(false);
  const startX = useRef(0);
  const current = Math.min(index, Math.max(0, slides.length - 1));
  const slide = slides[current];
  const originalTitle = useRef("");
  const opened = useRef(false);
  const duration = normalizeSlideSeconds(durations[current]);
  const totalDuration = slides.reduce((total, _, i) => total + normalizeSlideSeconds(durations[i]), 0);

  const togglePlayback = useCallback(() => {
    if (!autoPlay) {
      if (current === slides.length - 1) setIndex(0);
      setSlideSeconds(0);
    }
    setAutoPlay((value) => !value);
  }, [autoPlay, current, slides.length]);

  const openSidebar = useCallback(() => {
    setDesktopSidebar(true);
    setMobileSidebar(true);
  }, []);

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
      setDurations({});
      setSlideEdits({});
      setElapsedSeconds(0);
      setSlideSeconds(0);
      setMobileSidebar(false);
      return;
    }
    if (!autoImages || autoStarted.current || baseSlides.length === 0) return;
    autoStarted.current = true;
    const targets = seminarImageTargets(baseSlides);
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
  }, [autoImages, baseSlides, busy, generateOne]);

  useEffect(() => {
    setPptxFile(null);
  }, [text, topic, theme, language, university, images, edits, slideEdits, template]);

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
    setSlideSeconds(0);
  }, [current]);
  useEffect(() => {
    if (!autoPlay) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((value) => value + 1);
      setSlideSeconds((value) => Math.min(duration, value + 1));
    }, 1000);
    const timer = window.setTimeout(() => {
      if (current >= slides.length - 1) setAutoPlay(false);
      else setIndex(current + 1);
    }, duration * 1000);
    return () => { window.clearInterval(interval); window.clearTimeout(timer); };
  }, [autoPlay, current, duration, slides.length]);
  useEffect(() => {
    if (!mobileSidebar) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileSidebar]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mobileSidebar) { setMobileSidebar(false); return; }
      if (!presenting || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
      if (["ArrowRight", " "].includes(event.key)) { event.preventDefault(); setIndex((v) => Math.min(v + 1, slides.length - 1)); }
      if (event.key === "ArrowLeft") { event.preventDefault(); setIndex((v) => Math.max(v - 1, 0)); }
      if (event.key === "Escape") { setPresenting(false); setAutoPlay(false); if (document.fullscreenElement) void document.exitFullscreen(); }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [mobileSidebar, presenting, slides.length]);

  const imagesBusy = imageProgress.done < imageProgress.total || Object.values(imageLoading).some(Boolean);
  const preparePowerPoint = async () => {
    setPptxPreparing(true);
    try {
      const blob = await createSeminarPptx({ topic, slides, theme, language, university, notes: edits, images, template });
      setPptxFile({ blob, name: seminarFileName(topic) });
      toast.success("فایلی PowerPoint ئامادەیە، دوگمەی داگرتن دابگرە.");
    } catch {
      toast.error("فایلی PowerPoint دروست نەبوو، دووبارە هەوڵ بدەرەوە.");
    } finally {
      setPptxPreparing(false);
    }
  };

  if (!slide) return null;
  const renderSlide = (item: SeminarSlide, i: number, animated = false) => <ScaledSlide key={`${i}-${item.title}-${template}`} slide={item} index={i} total={slides.length} theme={theme} language={language} university={university} image={images[i]} imageLoading={imageLoading[i]} animated={animated} template={template} />;

  const navigation = <div className="deck-navigation" dir="ltr">
    <Button variant="secondary" size="icon" disabled={current === 0} title="پێشوو" aria-label="Previous slide" onClick={() => setIndex(current - 1)}><ArrowLeft /></Button>
    <span className="min-w-16 text-center text-sm tabular-nums">{current + 1} / {slides.length}</span>
    <Button variant="secondary" size="icon" disabled={current === slides.length - 1} title="دواتر" aria-label="Next slide" onClick={() => setIndex(current + 1)}><ArrowRight /></Button>
  </div>;

  return <section aria-label="seminar-result" className="mt-8 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold">سلایدەکان <span className="text-sm font-normal text-muted-foreground">{slides.length}</span></h2>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="icon" title="لیست و کات و تێبینی" aria-label="Toggle slide sidebar" aria-expanded={desktopSidebar || mobileSidebar} onClick={() => { if (window.matchMedia("(max-width: 1023px)").matches) setMobileSidebar((value) => !value); else setDesktopSidebar((value) => !value); }}><PanelRight /></Button>
        <Button variant="outline" size="icon" title="دەستکاریکردنی دەقی سلاید" aria-label="Edit slide text" aria-pressed={editing} disabled={busy} onClick={() => { setEditing((value) => !value); openSidebar(); }}><PencilLine /></Button>
        <Button variant="outline" size="icon" title="کۆپی دەق" aria-label="Copy text" disabled={busy} onClick={async () => { try { await navigator.clipboard.writeText(text); toast.success("کۆپی کرا"); } catch { toast.error("کۆپی نەکرا"); } }}><Copy /></Button>
        <Button variant="outline" size="icon" title="وێنەی ئەم سلایدە" aria-label="Generate slide image" disabled={busy || imageLoading[current]} onClick={() => void generateOne(current, slide)}>{imageLoading[current] ? <Loader2 className="animate-spin" /> : <ImagePlus />}</Button>
        <Button variant="outline" size="icon" title={autoPlay ? "وەستاندنی پێشکەشکردنی خۆکار" : "پێشکەشکردنی خۆکار"} aria-label={autoPlay ? "Pause autoplay" : "Play autoplay"} aria-pressed={autoPlay} disabled={busy} onClick={togglePlayback}>{autoPlay ? <Pause /> : <Play />}</Button>
        <Button variant="outline" size="icon" title="هەموو سلایدەکان" aria-label="Slide overview" aria-pressed={grid} onClick={() => { setGrid(!grid); setMobileSidebar(false); }}><Grid2X2 /></Button>
        <Button variant="outline" size="icon" title="تێبینی" aria-label="Speaker notes" aria-pressed={notes} onClick={() => { if (notes) setNotes(false); else { setNotes(true); openSidebar(); } }}><NotebookPen /></Button>
        <Button variant="outline" disabled={busy} onClick={() => { setPrinting(true); toast.info('لە پەنجەرەی چاپ، "Save as PDF" هەڵبژێرە.'); }}><Download /> PDF</Button>
        <Button variant={pptxFile ? "default" : "outline"} aria-label={pptxFile ? "Download PowerPoint" : "Prepare PowerPoint"} disabled={busy || imagesBusy || pptxPreparing} onClick={() => { if (pptxFile) void deliverFile(pptxFile.blob, pptxFile.name); else void preparePowerPoint(); }}>
          {pptxPreparing ? <Loader2 className="animate-spin" /> : <Download />}{pptxPreparing ? "ئامادەکردن..." : pptxFile ? "داگرتنی PowerPoint" : "PowerPoint"}
        </Button>
        <Button disabled={busy} onClick={async () => { setMobileSidebar(false); try { await document.documentElement.requestFullscreen(); } catch { /* Full viewport remains available when fullscreen is denied. */ } setPresenting(true); }}><Maximize /> پێشکەشکردن</Button>
      </div>
    </div>
    <BackgroundPicker theme={theme} onChange={onThemeChange} />
    {onTemplateChange && <SeminarTemplatePicker template={template} onChange={onTemplateChange} disabled={pptxPreparing} />}
    {imageProgress.total > 0 && <div className="rounded-lg border bg-card p-3 text-sm" role="status" aria-label="image-progress">
      <div className="mb-2 flex justify-between gap-4"><span>{imageProgress.done < imageProgress.total ? "وێنە بەصرییەکان دروستدەکرێن..." : "وێنە بەصرییەکان ئامادەن"}</span><span>{imageProgress.done} / {imageProgress.total}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-brand transition-all duration-500" style={{ width: `${(imageProgress.done / imageProgress.total) * 100}%` }} /></div>
    </div>}
    {presenting ? <div className="deck-presenter" onTouchStart={(event) => { startX.current = event.touches[0]?.clientX ?? 0; }} onTouchEnd={(event) => { const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current; if (Math.abs(delta) > 50) setIndex(Math.max(0, Math.min(slides.length - 1, current + (delta < 0 ? 1 : -1)))); }}>
      <Button className="deck-exit" variant="secondary" size="icon" aria-label="Exit presentation" title="دەرچوون" onClick={() => { setPresenting(false); setAutoPlay(false); if (document.fullscreenElement) void document.exitFullscreen(); }}><X /></Button>
      {renderSlide(slide, current, true)}
      {navigation}
    </div> : <div className={`deck-workspace ${desktopSidebar ? "" : "sidebar-closed"}`}>
      <div className="deck-stage" onTouchStart={(event) => { startX.current = event.touches[0]?.clientX ?? 0; }} onTouchEnd={(event) => { const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current; if (Math.abs(delta) > 50) setIndex(Math.max(0, Math.min(slides.length - 1, current + (delta < 0 ? 1 : -1)))); }}>
        {grid ? <div className="grid gap-4 sm:grid-cols-2">{slides.map((item, i) => <Button key={`${i}-${item.title}`} variant="ghost" className="deck-thumbnail h-auto flex-col p-0" aria-label={`Open slide ${i + 1}`} onClick={() => { setIndex(i); setGrid(false); }}>{renderSlide(item, i)}<span className="w-full truncate py-2 text-start">{i + 1}. {item.title}</span></Button>)}</div> : renderSlide(slide, current, true)}
        {!grid && navigation}
      </div>
      {mobileSidebar && <button type="button" className="deck-sidebar-backdrop" aria-label="Close slide sidebar" onClick={() => setMobileSidebar(false)} />}
      <aside aria-label="Slide list, timing and notes" className={`deck-sidebar ${desktopSidebar ? "desktop-open" : ""} ${mobileSidebar ? "mobile-open" : ""}`}>
        <div className="deck-sidebar-header"><h3><List className="size-4" /> لیستی سلایدەکان <span className="font-normal text-muted-foreground">{slides.length}</span></h3><Button className="deck-sidebar-close" variant="ghost" size="icon" aria-label="Close slide sidebar" onClick={() => setMobileSidebar(false)}><X /></Button></div>
        <div className="deck-slide-list">{slides.map((item, i) => <button type="button" key={`${i}-${item.title}`} className="deck-slide-list-item" aria-label={`Open slide ${i + 1}: ${item.title}`} aria-current={current === i ? "true" : undefined} onClick={() => { setIndex(i); setMobileSidebar(false); setGrid(false); }}>
          <span className="deck-list-preview" aria-hidden="true">{renderSlide(item, i)}</span>
          <span className="deck-list-title"><span className="deck-list-number">{String(i + 1).padStart(2, "0")}</span><span>{item.title}</span></span>
        </button>)}</div>
        <section className="deck-sidebar-section" aria-label="Slide timing">
          <h3 className="deck-sidebar-section-title"><Clock3 className="size-4" /> کاتی پێشکەشکردن</h3>
          <div className="deck-time-values"><div className="deck-time-value"><strong>{formatSlideTime(elapsedSeconds)}</strong><span>کاتی بەڕێوەچوون</span></div><div className="deck-time-value"><strong>{formatSlideTime(totalDuration)}</strong><span>کاتی گشتی</span></div></div>
          <label className="deck-duration-label">ماوەی ئەم سلایدە بە چرکە<input className="deck-duration-input" aria-label="Slide duration in seconds" type="number" min={3} max={120} value={durations[current] ?? DEFAULT_SLIDE_SECONDS} onChange={(event) => setDurations((value) => ({ ...value, [current]: Number(event.target.value) }))} onBlur={() => setDurations((value) => ({ ...value, [current]: normalizeSlideSeconds(value[current]) }))} /></label>
          <div className="deck-slide-timing"><div className="deck-slide-timing-labels"><span>{formatSlideTime(slideSeconds)} بەڕێوەچوو</span><span>{formatSlideTime(Math.max(0, duration - slideSeconds))} ماوە</span></div><div className="deck-timing-track"><div style={{ width: `${Math.min(100, (slideSeconds / duration) * 100)}%` }} /></div></div>
          <div className="deck-timing-actions"><Button variant={autoPlay ? "secondary" : "default"} disabled={busy} onClick={togglePlayback}>{autoPlay ? <Pause /> : <Play />}{autoPlay ? "وەستاندن" : "دەستپێکردن"}</Button><Button variant="outline" size="icon" title="کاتەکە لە سفرەوە دەستپێبکەرەوە" aria-label="Reset presentation timer" onClick={() => { setAutoPlay(false); setElapsedSeconds(0); setSlideSeconds(0); }}><TimerReset /></Button></div>
        </section>
        {editing && <section className="deck-sidebar-section" aria-label="Edit slide text"><h3 className="deck-sidebar-section-title"><PencilLine className="size-4" /> دەستکاریکردنی سلاید {current + 1}</h3>
          <div className="space-y-2" dir={language === "en" ? "ltr" : "rtl"}>
            <label className="block text-xs text-muted-foreground">ناونیشان<input aria-label="Slide title" className="deck-duration-input mt-1 w-full" value={slide.title} onChange={(event) => setSlideEdits((value) => ({ ...value, [current]: { ...value[current], title: event.target.value } }))} /></label>
            {slide.points.map((point, p) => <label key={p} className="block text-xs text-muted-foreground">خاڵی {p + 1}<textarea aria-label={`Slide point ${p + 1}`} rows={2} className="deck-duration-input mt-1 w-full resize-y" value={point} onChange={(event) => setSlideEdits((value) => { const points = [...slide.points]; points[p] = event.target.value; return { ...value, [current]: { ...value[current], points } }; })} /></label>)}
          </div>
        </section>}
        {notes && <section className="deck-sidebar-section" aria-label="Presenter notes section"><h3 className="deck-sidebar-section-title"><NotebookPen className="size-4" /> تێبینی پێشکەشکار</h3><label className="deck-sidebar-notes"><span className="sr-only">تێبینی پێشکەشکار</span><textarea dir={language === "en" ? "ltr" : "rtl"} aria-label="Presenter notes" value={edits[current] ?? slide.notes} onChange={(event) => setEdits({ ...edits, [current]: event.target.value })} /></label></section>}
      </aside>
    </div>}
    {printing && <div className="deck-print">{slides.map((item, i) => <div className={`deck-print-page deck-theme-${theme}`} key={`${i}-${item.title}`}><ScaledSlide slide={item} index={i} total={slides.length} theme={theme} language={language} university={university} image={images[i]} template={template} /></div>)}</div>}
  </section>;
}
