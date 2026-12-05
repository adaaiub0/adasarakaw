import { useEffect, useState } from "react";
import { Calculator, Delete, Eraser, ArrowUpToLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateExpression, type AngleMode } from "@/lib/scientific-calculator";

const keys = [
  ["sin", "sin("], ["cos", "cos("], ["tan", "tan("], ["(", "("], [")", ")"], ["⌫", "backspace"],
  ["sin⁻¹", "asin("], ["cos⁻¹", "acos("], ["tan⁻¹", "atan("], ["ln", "ln("], ["log", "log("], ["C", "clear"],
  ["√", "sqrt("], ["x²", "^2"], ["xʸ", "^"], ["π", "π"], ["e", "e"], ["÷", "÷"],
  ["7", "7"], ["8", "8"], ["9", "9"], ["×", "×"], ["n!", "!"], ["%", "%"],
  ["4", "4"], ["5", "5"], ["6", "6"], ["−", "−"], ["x", "x"], ["=", "="],
  ["1", "1"], ["2", "2"], ["3", "3"], ["+", "+"], ["0", "0"], [".", "."],
] as const;

export function MathKeyboard({ input, disabled, onKey }: { input: string; disabled: boolean; onKey: (key: string) => void }) {
  const [mode, setMode] = useState<AngleMode>("DEG");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => { setResult(null); setError(false); }, [input, mode]);

  return (
    <section id="math-keyboard" aria-label="Scientific calculator keyboard" className="mt-3 rounded-lg border bg-card p-3" dir="ltr">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold"><Calculator className="size-4 text-primary" /> ژمێرەری زانستی</span>
        <div className="flex gap-1" role="group" aria-label="Angle mode">
          {(["DEG", "RAD"] as const).map((angle) => <Button key={angle} type="button" size="sm" variant={angle === mode ? "default" : "ghost"} aria-pressed={angle === mode} disabled={disabled} onClick={() => setMode(angle)}>{angle}</Button>)}
        </div>
      </div>
      <div className="grid grid-cols-6 gap-1.5">
        {keys.map(([label, value]) => <Button key={label} type="button" variant={/^\d$/.test(label) ? "outline" : "secondary"} disabled={disabled} title={value === "backspace" ? "سڕینەوەی پیت" : value === "clear" ? "پاککردنەوە" : label} aria-label={value === "backspace" ? "Backspace" : value === "clear" ? "Clear input" : label} className="h-10 min-w-0 px-1 font-mono text-base" onMouseDown={(event) => event.preventDefault()} onClick={() => onKey(value)}>
          {value === "backspace" ? <Delete /> : value === "clear" ? <Eraser /> : label}
        </Button>)}
      </div>
      <div className="mt-3 flex min-h-10 items-center gap-2 border-t pt-3">
        <output aria-live="polite" className="min-w-0 flex-1 overflow-x-auto font-mono text-lg text-primary">{result !== null ? `= ${result}` : ""}</output>
        {result !== null && <Button type="button" variant="outline" size="icon" aria-label="Use calculator result" title="بەکارهێنانی ئەنجام" disabled={disabled} onClick={() => onKey(result)}><ArrowUpToLine /></Button>}
        <Button type="button" disabled={disabled || !input.trim()} aria-label="Calculate expression" onClick={() => {
          try { setResult(calculateExpression(input, mode)); setError(false); }
          catch { setResult(null); setError(true); }
        }}><Calculator /> ژماردن</Button>
      </div>
      {error && <p role="alert" dir="rtl" className="mt-2 text-sm text-pink">دەربڕینێکی ژمارەیی تەواو بنووسە؛ بۆ هاوکێشەکان دوگمەی ناردن بەکاربهێنە.</p>}
    </section>
  );
}