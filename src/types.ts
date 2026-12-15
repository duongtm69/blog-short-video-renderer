import { z } from "zod";

export const FPS = 30;
export const TRANSITION_FRAMES = 10;

export const BrandIdSchema = z.enum(["petcare84", "maimainho"]);
export type BrandId = z.infer<typeof BrandIdSchema>;

export const SceneLayoutSchema = z.enum(["hook", "insight", "takeaway", "split", "outro"]);
export type SceneLayout = z.infer<typeof SceneLayoutSchema>;

export const MotionDirectionSchema = z.enum(["zoom-in", "zoom-out", "pan-left", "pan-right"]);
export type MotionDirection = z.infer<typeof MotionDirectionSchema>;

export const SceneRenderPropsSchema = z.object({
  sceneNumber: z.number().int().min(1).max(6),
  layout: SceneLayoutSchema,
  tag: z.string(),
  headline: z.string(),
  subheadline: z.string().default(""),
  narrationVi: z.string(),
  factHighlight: z.string().nullable().optional(),
  bulletPoints: z.array(z.string()).max(3).optional(),
  imageSrc: z.string().nullable().optional(),
  secondaryImageSrc: z.string().nullable().optional(),
  audioSrc: z.string().nullable().optional(),
  durationInFrames: z.number().int().min(45).max(360),
  motion: MotionDirectionSchema.default("zoom-in"),
});

export type SceneRenderProps = z.infer<typeof SceneRenderPropsSchema>;

export const BlogShortVideoPropsSchema = z.object({
  jobId: z.string(),
  brand: BrandIdSchema,
  categoryLabel: z.string(),
  articleTitle: z.string(),
  brandTagline: z.string(),
  publicUrlDisplay: z.string(),
  ctaBadge: z.string(),
  ambientAudioSrc: z.string().nullable().optional(),
  scenes: z.array(SceneRenderPropsSchema).min(2).max(6),
});

export type BlogShortVideoProps = z.infer<typeof BlogShortVideoPropsSchema>;

export function calculateTotalFrames(scenes: ReadonlyArray<{ durationInFrames: number }>): number {
  if (scenes.length === 0) return FPS * 10;
  const raw = scenes.reduce((sum, s) => sum + s.durationInFrames, 0);
  return Math.max(FPS * 5, raw - Math.max(0, scenes.length - 1) * TRANSITION_FRAMES);
}
