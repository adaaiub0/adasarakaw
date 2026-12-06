import { useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, ArrowUpToLine, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateExpression, editMathInput, type AngleMode } from "@/lib/scientific-calculator";

const scientificKeys = [
  ["1/x", "^(-1)", "x!", "!"], ["√", "sqrt(", "x²", "^2"], ["x²", "^2", "x³", "^3"], ["xʸ", "^", "10ˣ", "10^"], ["log", "log(", "10ˣ", "10^"], ["ln", "ln(", "eˣ", "e^"],
  ["(−)", "−", "−", "−"], ["π", "π", "e", "e"], ["%", "%", "%", "%"], ["sin", "sin(", "sin⁻¹", "asin("], ["cos", "cos(", "cos⁻¹", "acos("], ["tan", "tan(", "tan⁻¹", "atan("],
  ["(", "(", "(", "("], [")", ")", ")", ")"], ["x", "x", "x", "x"], ["÷", "÷", "÷", "÷"], ["×", "×", "×", "×"], ["=", "=", "=", "="],
] as const;
const numberKeys = ["7", "8", "9", "DEL", "AC", "4", "5", "6", "×", "÷", "1", "2", "3", "+", "−", "0", ".", "×10ˣ", "Ans", "="];

export function MathKeyboard({ open, onOpenChange, disabled, onInsert, onKey }: { open: boolean; onOpenChange: (open: boolean) => void; disabled: boolean; onInsert: (value: string) => void ; onKey?: (key: string) => void }) {
  const [mode, setMode] = useState<AngleMode>("DEG");
  const [expression, setExpression] = useState("");
  const [result, setResult] = useState("0");
  const [shift, setShift] = useState(false);
  const [error, setError] = useState(false);
  const [typing, setTyping] = useState(true);
  const display = useRef<HTMLInputElement>(null);
  function insert(key: string) {
    if (typing && onKey) { if (!disabled) onKey(key); setShift(false); return; }
    const field = display.current;
    const edited = editMathInput(expression, field?.selectionStart ?? expression.length, field?.selectionEnd ?? expression.length, key);
    setExpression(edited.value.slice(0, 500)); setError(false); setShift(false);
    requestAnimationFrame(() => { field?.focus({ preventScroll: true }); field?.setSelectionRange(edited.cursor, edited.cursor); });
  }
  function calculate() {
    try { setResult(calculateExpression(expression, mode)); setError(false); }
    catch { setError(true); }
  }
  function moveCursor(direction: number) {
    const field = display.current;
    if (!field) return;
    const next = Math.max(0, Math.min(expression.length, (field.selectionStart ?? expression.length) + direction));
    field.focus({ preventScroll: true }); field.setSelectionRange(next, next);
  }
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content id="math-keyboard" aria-describedby={undefined} className="scientific-popup" dir="ltr" onInteractOutside={(event) => event.preventDefault()}>
          <header className="flex items-start justify-between gap-2">
            <div><DialogPrimitive.Title className="text-lg font-extrabold italic">Sarakaw Dev</DialogPrimitive.Title><p className="text-[10px] text-muted-foreground">SCIENTIFIC CALCULATOR</p></div>
            <Button type="button" variant="ghost" size="icon" aria-label="Close calculator" title="Close calculator" onClick={() => onOpenChange(false)}><X /></Button>
          </header>
          <div className="calculator-lcd">
            <div className="mb-2 flex justify-between text-[10px]"><span>{shift ? "SHIFT" : "COMP"}</span><span>{mode}</span></div>
            <input ref={display} aria-label="Calculator expression" value={expression} onChange={(event) => { setExpression(event.target.value); setError(false); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); calculate(); } }} maxLength={500} className="calculator-expression" autoComplete="off" spellCheck={false} />
            <output aria-live="polite" className="calculator-result">{error ? "Math ERROR" : result}</output>
          </div>
          <div className="my-3 flex items-center justify-between gap-2">
            <div className="flex gap-1" role="group" aria-label="Angle mode">{(["DEG", "RAD"] as const).map((angle) => <Button type="button" key={angle} size="sm" variant="ghost" className="calculator-mode" aria-pressed={mode === angle} onClick={() => { setMode(angle); setError(false); }}>{angle}</Button>)}</div>
            <Button type="button" size="sm" variant="ghost" className="calculator-mode" aria-pressed={typing} title="Type the keys straight into your math question" onClick={() => setTyping(!typing)}>{typing ? "KEYBOARD" : "CALC"}</Button>
            <div className="calculator-solar" aria-hidden="true"><i /><i /><i /><i /></div>
          </div>
          <div className="mb-3 grid grid-cols-4 gap-2">
            <Button type="button" variant="secondary" className="calculator-key calculator-shift" aria-pressed={shift} onClick={() => setShift(!shift)}>SHIFT</Button>
            <Button type="button" variant="secondary" className="calculator-key" aria-label="Move cursor left" title="Move cursor left" onMouseDown={(event) => event.preventDefault()} onClick={() => moveCursor(-1)}><ArrowLeft /></Button>
            <Button type="button" variant="secondary" className="calculator-key" aria-label="Move cursor right" title="Move cursor right" onMouseDown={(event) => event.preventDefault()} onClick={() => moveCursor(1)}><ArrowRight /></Button>
            <Button type="button" variant="secondary" className="calculator-key" title="Reset calculator" onClick={() => { setExpression(""); setResult("0"); setError(false); setShift(false); }}>ON</Button>
          </div>
          <div className="grid grid-cols-6 gap-x-1.5 gap-y-2">
            {scientificKeys.map(([label, value, alternate, alternateValue], index) => <div key={index} className="min-w-0"><span className="calculator-key-hint">{alternate}</span><Button type="button" variant="secondary" className="calculator-key w-full" title={shift ? alternate : label} onMouseDown={(event) => event.preventDefault()} onClick={() => insert(shift ? alternateValue : value)}>{shift ? alternate : label}</Button></div>)}
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {numberKeys.map((key) => <Button key={key} type="button" variant="secondary" className={`calculator-key calculator-number ${/^\d$|^\.$/.test(key) ? "calculator-digit" : ""} ${key === "AC" || key === "DEL" ? "calculator-clear" : ""}`} aria-label={key === "=" ? "Calculate expression" : key === "DEL" ? "Backspace" : key === "AC" ? "Clear calculator" : key} onMouseDown={(event) => event.preventDefault()} onClick={() => {
              if (key === "=" && !(typing && onKey)) calculate();
              else if (key === "AC") { insert("clear"); setResult("0"); }
              else insert(key === "DEL" ? "backspace" : key === "×10ˣ" ? "×10^" : key === "Ans" ? result : key);
            }}>{key}</Button>)}
          </div>
          <div className="mt-4 flex gap-2 border-t pt-3">
            <Button type="button" variant="outline" className="min-w-0 flex-1 text-xs" disabled={disabled || !expression.trim()} onClick={() => onInsert(expression)}><ArrowUpToLine /> Insert expression</Button>
            <Button type="button" variant="outline" className="min-w-0 flex-1 text-xs" disabled={disabled || error} onClick={() => onInsert(result)}><ArrowUpToLine /> Insert result</Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
