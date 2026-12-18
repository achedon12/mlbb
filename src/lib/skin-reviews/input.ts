import { z } from "zod";
import { cleanText, hasLink, textLength } from "@/lib/community-builds";
import { COMMENT_MAX, RATING_MAX, RATING_MIN } from "./logic";

export const SKIN_ID = /^\d{1,12}$/;

export const reviewInput = z
  .object({
    skinId: z.string().regex(SKIN_ID),
    rating: z.number().int().min(RATING_MIN).max(RATING_MAX),
    worthIt: z.boolean(),
    comment: z
      .string()
      .max(COMMENT_MAX * 4)
      .transform((s) => cleanText(s, false))
      .refine((s) => textLength(s) <= COMMENT_MAX)
      .refine((s) => !hasLink(s))
      .optional()
      .transform((s) => s || null),
  })
  .strict();
export type ReviewInput = z.infer<typeof reviewInput>;
