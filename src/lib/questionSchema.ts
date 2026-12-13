import { z } from 'zod';
import type { Question } from '@/types/exam';

export const ALLOWED_SOURCE_HOSTS = new Set(['www.ecfr.gov', 'www.epa.gov']);

export const ExamSectionSchema = z.enum(['core', 'type1', 'type2', 'type3']);
export const OptionIdSchema = z.enum(['A', 'B', 'C', 'D']);
export const QuestionDifficultySchema = z.enum(['foundational', 'exam', 'tricky']);
export const ExamScopeSchema = z.enum(['exam', 'field']);

export const QuestionOptionSchema = z.object({
  id: OptionIdSchema,
  text: z.string().trim().min(1, 'Option text must be non-empty'),
  rationale: z
    .string()
    .trim()
    .min(20, 'Option rationale must be at least 20 characters'),
});

export function isValidGovSourceUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && ALLOWED_SOURCE_HOSTS.has(parsed.host);
  } catch {
    return false;
  }
}

export const QuestionSchema = z
  .object({
    id: z.string().regex(/^(core|type1|type2|type3)-\d{3}$/, {
      message: 'Question id must match ^(core|type1|type2|type3)-\\d{3}$',
    }),
    section: ExamSectionSchema,
    topic: z.string().trim().min(1, 'Topic must be non-empty'),
    difficulty: QuestionDifficultySchema,
    examScope: ExamScopeSchema,
    isA2LOrNewRule: z.boolean(),
    isFreePreview: z.boolean(),
    stem: z.string().trim().min(1, 'Stem must be non-empty'),
    options: z.tuple([
      QuestionOptionSchema,
      QuestionOptionSchema,
      QuestionOptionSchema,
      QuestionOptionSchema,
    ]),
    correctOptionId: OptionIdSchema,
    explanation: z.string().trim().min(1, 'Explanation must be non-empty'),
    sourceCitation: z.string().trim().min(1, 'Source citation must be non-empty'),
    sourceUrl: z.string().refine(isValidGovSourceUrl, {
      message: 'sourceUrl must be https with host strictly www.ecfr.gov or www.epa.gov',
    }),
    lastVerifiedDate: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'lastVerifiedDate must match YYYY-MM'),
  })
  .superRefine((q, ctx) => {
    const prefix = q.id.split('-')[0];
    if (prefix !== q.section) {
      ctx.addIssue({
        code: 'custom',
        path: ['section'],
        message: `Question id prefix "${prefix}" does not match section "${q.section}"`,
      });
    }

    const expectedOrder = ['A', 'B', 'C', 'D'] as const;
    for (let i = 0; i < 4; i += 1) {
      if (q.options[i]?.id !== expectedOrder[i]) {
        ctx.addIssue({
          code: 'custom',
          path: ['options', i, 'id'],
          message: `Option at index ${i} must have id "${expectedOrder[i]}"`,
        });
      }
    }

    const normalizedTexts = new Set(q.options.map((opt) => opt.text.trim().toLowerCase()));
    if (normalizedTexts.size !== 4) {
      ctx.addIssue({
        code: 'custom',
        path: ['options'],
        message: 'All 4 option texts must be unique (case-insensitive, trimmed)',
      });
    }
  });

export const QuestionListSchema = z.array(QuestionSchema);

export const QuestionOptionTranslationSchema = z.object({
  text: z.string().trim().min(1, 'Translated option text must be non-empty'),
  rationale: z
    .string()
    .trim()
    .min(20, 'Translated option rationale must be at least 20 characters'),
});

export const QuestionTranslationSchema = z.object({
  topic: z.string().trim().min(1, 'Translated topic must be non-empty'),
  stem: z.string().trim().min(1, 'Translated stem must be non-empty'),
  explanation: z
    .string()
    .trim()
    .min(1, 'Translated explanation must be non-empty'),
  options: z.object({
    A: QuestionOptionTranslationSchema,
    B: QuestionOptionTranslationSchema,
    C: QuestionOptionTranslationSchema,
    D: QuestionOptionTranslationSchema,
  }),
});

export const QuestionTranslationMapSchema = z.record(
  z.string().regex(/^(core|type1|type2|type3)-\d{3}$/),
  QuestionTranslationSchema,
);

const ABOVE_OPTION_RE = /\b(all|none)\s+of\s+the\s+above\b/i;
const PAIR_OPTION_RE = /^\s*(?:[Bb]oth\s+)?[A-D]\s+and\s+[A-D]\s*\.?$/;
const TRIPLE_OPTION_RE = /^\s*[A-D],\s*[A-D],?\s+and\s+[A-D]\s*\.?$/;
const EXPLICIT_LETTER_WORD_RE = /\b(?:[Oo]ption|[Cc]hoice|[Aa]nswer)\s+[A-D]\b/;
const PAREN_LETTER_REF_RE = /(?<![\d)])\([A-D]\)/;

/**
 * Checks whether a question violates shuffle-safety rules (whole-option "all/none of the above"
 * or "Both A and B", or explicit option-letter references in stem/explanation/rationales).
 * Deliberately case-sensitive and CFR-safe so phrases like "HCFC and CFC", "Class A1",
 * "answer a question", and "40 CFR § 82.154(a)" pass cleanly.
 */
export function checkShuffleSafety(q: Pick<Question, 'id' | 'stem' | 'explanation' | 'options'>): string[] {
  const errors: string[] = [];

  for (const opt of q.options) {
    const trimmed = opt.text.trim();
    if (
      ABOVE_OPTION_RE.test(trimmed) ||
      PAIR_OPTION_RE.test(trimmed) ||
      TRIPLE_OPTION_RE.test(trimmed)
    ) {
      errors.push(`${q.id}: Option ${opt.id} contains non-shuffle-safe text "${trimmed}"`);
    }

    if (
      EXPLICIT_LETTER_WORD_RE.test(opt.rationale) ||
      PAREN_LETTER_REF_RE.test(opt.rationale)
    ) {
      errors.push(
        `${q.id}: Option ${opt.id} rationale contains an explicit option-letter reference`,
      );
    }
  }

  for (const [field, value] of [
    ['stem', q.stem],
    ['explanation', q.explanation],
  ] as const) {
    if (EXPLICIT_LETTER_WORD_RE.test(value) || PAREN_LETTER_REF_RE.test(value)) {
      errors.push(`${q.id}: ${field} contains an explicit option-letter reference`);
    }
  }

  return errors;
}
