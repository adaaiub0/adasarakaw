import { Check, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { seminarTemplates, type SeminarTemplate } from "@/lib/seminar-templates";

export function SeminarTemplatePicker({ template, onChange, disabled = false }: {
  template: SeminarTemplate;
  onChange: (template: SeminarTemplate) => void;
  disabled?: boolean;
}) {
  return <fieldset className="space-y-3" disabled={disabled}>
    <legend className="flex items-center gap-2 text-sm font-semibold"><LayoutTemplate className="size-4" /> قاڵبی سلاید</legend>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {seminarTemplates.map((item) => <Button type="button" key={item.id} variant="outline" aria-label={`Template: ${item.name}`} aria-pressed={template === item.id} disabled={disabled} onClick={() => onChange(item.id)} className={`seminar-template-choice ${template === item.id ? "ring-2 ring-primary" : ""}`}>
        <span className={`seminar-template-preview template-preview-${item.id}`} aria-hidden="true"><span className="template-preview-heading" /><span className="template-preview-lines"><i /><i /><i /><i /><i /></span><span className="template-preview-photo"><LayoutTemplate /></span></span>
        <span className="flex w-full items-center justify-between gap-1"><span>{item.label}</span>{template === item.id && <Check className="size-4" />}</span>
      </Button>)}
    </div>
  </fieldset>;
}