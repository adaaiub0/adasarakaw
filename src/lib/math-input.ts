import { z } from "zod";

export const MAX_MATH_PHOTO_BYTES = 10 * 1024 * 1024;
export const MATH_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateMathPhoto(file: Pick<File, "type" | "size">) {
  if (!MATH_PHOTO_TYPES.includes(file.type)) return "وێنەی JPG، PNG یان WebP هەڵبژێرە.";
  if (file.size > MAX_MATH_PHOTO_BYTES) return "قەبارەی وێنە دەبێت ١٠ MB یان کەمتر بێت.";
  if (file.size === 0) return "وێنەکە بەتاڵە؛ وێنەیەکی تر هەڵبژێرە.";
  return "";
}

export const MathMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().max(8000),
  image: z.string().max(3 * 1024 * 1024).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
}).refine((m) => Boolean(m.content || (m.role === "user" && m.image)))
  .refine((m) => m.role === "user" || !m.image);

export const MathInputSchema = z.object({ messages: z.array(MathMessageSchema).min(1).max(40) });
export type MathMessage = z.infer<typeof MathMessageSchema>;

export function mathModelInput(messages: MathMessage[]) {
  return messages.map((m) => m.image && m.role === "user"
    ? { role: m.role, content: [
      { type: "input_text" as const, text: m.content || "Solve the handwritten math problem in this photo." },
      { type: "input_image" as const, image_url: m.image, detail: "high" as const },
    ] }
    : { role: m.role, content: m.content });
}

// Decode and resize locally; photographs are sent only when the question is submitted.
export async function readMathPhoto(file: File): Promise<string> {
  const error = validateMathPhoto(file);
  if (error) throw new Error(error);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("نەتوانرا وێنەکە بکرێتەوە.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.9);
    if (result.length > 3 * 1024 * 1024) throw new Error("وێنەکە زۆر گەورەیە؛ وێنەیەکی بچووکتر هەڵبژێرە.");
    return result;
  } catch (e) {
    throw new Error(e instanceof Error && e.message.includes("وێنە") ? e.message : "وێنەکە ناخوێندرێتەوە؛ وێنەیەکی تر هەڵبژێرە.");
  } finally { URL.revokeObjectURL(url); }
}