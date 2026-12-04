export const seminarTemplates = [
  { id: "classic", label: "کلاسیک", name: "Classic" },
  { id: "editorial", label: "گۆڤار", name: "Editorial" },
  { id: "minimal", label: "سادە", name: "Minimal" },
] as const;

export type SeminarTemplate = (typeof seminarTemplates)[number]["id"];