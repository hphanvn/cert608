import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_PENALTY_AMOUNTS } from '../src/data/regulatoryConstants';
import {
  checkShuffleSafety,
  QuestionListSchema,
  QuestionTranslationMapSchema,
} from '../src/lib/questionSchema';
import type { ExamSection, OptionId, Question } from '../src/types/exam';

const SECTIONS: ExamSection[] = ['core', 'type1', 'type2', 'type3'];
const QUESTIONS_DIR = path.resolve(process.cwd(), 'src/data/questions');
const ES_QUESTIONS_DIR = path.resolve(process.cwd(), 'src/data/questions/es');

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'for',
  'from',
  'has',
  'have',
  'in',
  'into',
  'is',
  'it',
  'must',
  'of',
  'on',
  'or',
  'that',
  'the',
  'to',
  'what',
  'when',
  'where',
  'which',
  'while',
  'with',
]);

function normalizeTokens(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
  return new Set(cleaned);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const ALLOWED_PENALTY_SET = new Set<string>(ALLOWED_PENALTY_AMOUNTS);
const DOLLAR_AMOUNT_RE = /\$\s?\d[\d,]*/g;

const LEAK_RATE_CONTEXT_RE =
  /(leak rate|commercial refrigeration|industrial process|comfort cooling)/gi;
const SUPERSEDED_RATE_RE = /(?:^|[^\d.])(?:15|35)\s*%/g;

const BANNED_TERMS: { label: string; regex: RegExp }[] = [
  { label: 'ESCO', regex: /\bESCO\b/i },
  { label: 'Mainstream Engineering', regex: /Mainstream Engineering/i },
  { label: 'SkillCat', regex: /SkillCat/i },
  { label: 'RSES', regex: /\bRSES\b/i },
  { label: 'official EPA', regex: /\bofficial EPA\b/i },
  { label: 'guaranteed pass', regex: /\bguaranteed pass\b/i },
];

function checkSupersededLeakRateProximity(text: string): string[] {
  const hits: string[] = [];
  const lower = text.toLowerCase();
  const matches = [...lower.matchAll(LEAK_RATE_CONTEXT_RE)];
  if (matches.length === 0) return hits;

  const rateMatches = [...lower.matchAll(SUPERSEDED_RATE_RE)];
  for (const rateMatch of rateMatches) {
    const rateIdx = rateMatch.index ?? 0;
    for (const ctxMatch of matches) {
      const ctxIdx = ctxMatch.index ?? 0;
      if (Math.abs(rateIdx - ctxIdx) <= 80) {
        hits.push(
          `Superseded leak rate "${rateMatch[0].trim()}" near "${ctxMatch[0]}"`,
        );
        break;
      }
    }
  }
  return hits;
}

function main() {
  const strict = process.argv.includes('--strict');
  const errors: string[] = [];
  const warnings: string[] = [];

  const allQuestions: Question[] = [];
  const seenIds = new Set<string>();
  const sectionCounts: Record<ExamSection, Question[]> = {
    core: [],
    type1: [],
    type2: [],
    type3: [],
  };

  for (const section of SECTIONS) {
    const filePath = path.join(QUESTIONS_DIR, `${section}.json`);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing question file: ${filePath}`);
      continue;
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (err) {
      errors.push(
        `Invalid JSON in ${section}.json: ${err instanceof Error ? err.message : String(err)}`,
      );
      continue;
    }

    const parsed = QuestionListSchema.safeParse(rawJson);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(
          `${section}.json [${issue.path.join('.')}]: ${issue.message}`,
        );
      }
      continue;
    }

    const questions = parsed.data;
    if (questions.length === 0) {
      errors.push(`${section}.json must contain at least 1 question`);
      continue;
    }

    const freeIds = new Set<string>();
    const letterCounts: Record<OptionId, number> = { A: 0, B: 0, C: 0, D: 0 };
    let fieldCount = 0;

    for (const q of questions) {
      if (q.section !== section) {
        errors.push(
          `${section}.json: question ${q.id} has section "${q.section}" (expected "${section}")`,
        );
      }

      if (seenIds.has(q.id)) {
        errors.push(`Duplicate question id: ${q.id}`);
      }
      seenIds.add(q.id);

      const numericSuffix = Number.parseInt(q.id.split('-')[1] ?? '0', 10);
      const shouldBeFree = numericSuffix >= 1 && numericSuffix <= 10;
      if (shouldBeFree && !q.isFreePreview) {
        errors.push(`${q.id}: ids 001–010 must have isFreePreview: true`);
      }
      if (!shouldBeFree && q.isFreePreview) {
        errors.push(`${q.id}: only ids 001–010 may have isFreePreview: true`);
      }
      if (q.isFreePreview) {
        freeIds.add(q.id);
        if (q.examScope !== 'exam') {
          errors.push(`${q.id}: free-preview questions must have examScope: "exam"`);
        }
      }

      // Bidirectional /part-84 <-> field check & section caps
      const citesPart84 = q.sourceUrl.includes('/part-84');
      if (citesPart84 && q.examScope !== 'field') {
        errors.push(`${q.id}: sourceUrl containing /part-84 must have examScope: "field"`);
      }
      if (q.examScope === 'field') {
        fieldCount += 1;
        if (!citesPart84) {
          errors.push(`${q.id}: examScope "field" must have a sourceUrl containing /part-84`);
        }
        if (section === 'type1' || section === 'type3') {
          errors.push(`${q.id}: examScope "field" is not permitted in ${section}`);
        }
      }

      // Shuffle safety
      for (const msg of checkShuffleSafety(q)) {
        errors.push(msg);
      }

      // Regulatory linter across all text fields
      const textFields = [
        q.stem,
        q.explanation,
        q.sourceCitation,
        ...q.options.flatMap((o) => [o.text, o.rationale]),
      ];

      for (const text of textFields) {
        for (const dollarMatch of text.matchAll(DOLLAR_AMOUNT_RE)) {
          const normalized = dollarMatch[0].replace(/\s+/g, '');
          if (!ALLOWED_PENALTY_SET.has(normalized)) {
            errors.push(
              `${q.id}: Disallowed dollar amount "${dollarMatch[0]}" (allowed: ${ALLOWED_PENALTY_AMOUNTS.join(', ')})`,
            );
          }
        }

        for (const leakHit of checkSupersededLeakRateProximity(text)) {
          errors.push(`${q.id}: ${leakHit}`);
        }

        for (const term of BANNED_TERMS) {
          if (term.regex.test(text)) {
            errors.push(`${q.id}: Banned term "${term.label}" found in text`);
          }
        }
      }

      letterCounts[q.correctOptionId] += 1;
      sectionCounts[section].push(q);
      allQuestions.push(q);
    }

    if (freeIds.size !== 10 && questions.length >= 10) {
      errors.push(
        `${section}.json: expected 10 free-preview questions (001–010), found ${freeIds.size}`,
      );
    }

    if (fieldCount > questions.length * 0.1) {
      errors.push(
        `${section}.json: field-scope questions (${fieldCount}/${questions.length}) exceed 10% cap`,
      );
    }

    // Answer balance check: max 4 per letter on seed (10-39 Qs), 15-35% on >= 40 Qs
    if (questions.length >= 10 && questions.length < 40) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        if (letterCounts[letter] > 4) {
          errors.push(
            `${section}.json: correctOptionId "${letter}" appears ${letterCounts[letter]} times (max 4 allowed in seed pool)`,
          );
        }
      }
    } else if (questions.length >= 40) {
      for (const letter of ['A', 'B', 'C', 'D'] as const) {
        const share = letterCounts[letter] / questions.length;
        if (share < 0.15 || share > 0.35) {
          errors.push(
            `${section}.json: correctOptionId "${letter}" share ${(share * 100).toFixed(1)}% outside 15–35%`,
          );
        } else if (share > 0.3) {
          warnings.push(
            `${section}.json: correctOptionId "${letter}" share ${(share * 100).toFixed(1)}% exceeds 30%`,
          );
        }
      }
    }
  }

  // Cross-bank stem similarity check
  const tokenSets = allQuestions.map((q) => ({
    id: q.id,
    tokens: normalizeTokens(q.stem),
  }));

  for (let i = 0; i < tokenSets.length; i += 1) {
    for (let j = i + 1; j < tokenSets.length; j += 1) {
      const sim = jaccardSimilarity(tokenSets[i].tokens, tokenSets[j].tokens);
      if (sim > 0.85) {
        errors.push(
          `Near-duplicate stems (${(sim * 100).toFixed(1)}% Jaccard): ${tokenSets[i].id} and ${tokenSets[j].id}`,
        );
      } else if (sim >= 0.7) {
        warnings.push(
          `Similar stems (${(sim * 100).toFixed(1)}% Jaccard): ${tokenSets[i].id} and ${tokenSets[j].id}`,
        );
      }
    }
  }

  // Validate Spanish translations (must match English IDs & pass shuffle/regulatory linters)
  let totalEsTranslations = 0;
  for (const section of SECTIONS) {
    const esPath = path.join(ES_QUESTIONS_DIR, `${section}.json`);
    if (!fs.existsSync(esPath)) {
      warnings.push(`Missing Spanish translation file: ${esPath}`);
      continue;
    }

    let rawEs: unknown;
    try {
      rawEs = JSON.parse(fs.readFileSync(esPath, 'utf-8'));
    } catch (err) {
      errors.push(
        `Invalid JSON in es/${section}.json: ${err instanceof Error ? err.message : String(err)}`,
      );
      continue;
    }

    const parsedEs = QuestionTranslationMapSchema.safeParse(rawEs);
    if (!parsedEs.success) {
      for (const issue of parsedEs.error.issues) {
        errors.push(
          `es/${section}.json [${issue.path.join('.')}]: ${issue.message}`,
        );
      }
      continue;
    }

    const esMap = parsedEs.data;
    for (const [qId, tr] of Object.entries(esMap)) {
      totalEsTranslations += 1;
      if (!seenIds.has(qId)) {
        errors.push(`es/${section}.json: unknown question id "${qId}"`);
      }
      if (!qId.startsWith(`${section}-`)) {
        errors.push(
          `es/${section}.json: translation "${qId}" does not belong to section "${section}"`,
        );
      }

      const syntheticForLint = {
        id: `${qId}-es`,
        stem: tr.stem,
        explanation: tr.explanation,
        options: (['A', 'B', 'C', 'D'] as const).map((id) => ({
          id,
          text: tr.options[id].text,
          rationale: tr.options[id].rationale,
        })) as Question['options'],
      };

      for (const msg of checkShuffleSafety(syntheticForLint)) {
        errors.push(msg);
      }

      const esTexts = [
        tr.stem,
        tr.explanation,
        tr.topic,
        ...(['A', 'B', 'C', 'D'] as const).flatMap((id) => [
          tr.options[id].text,
          tr.options[id].rationale,
        ]),
      ];

      for (const text of esTexts) {
        for (const dollarMatch of text.matchAll(DOLLAR_AMOUNT_RE)) {
          const normalized = dollarMatch[0].replace(/\s+/g, '');
          if (!ALLOWED_PENALTY_SET.has(normalized)) {
            errors.push(
              `${qId} (es): Disallowed dollar amount "${dollarMatch[0]}"`,
            );
          }
        }
        for (const leakHit of checkSupersededLeakRateProximity(text)) {
          errors.push(`${qId} (es): ${leakHit}`);
        }
        for (const term of BANNED_TERMS) {
          if (term.regex.test(text)) {
            errors.push(`${qId} (es): Banned term "${term.label}" found in text`);
          }
        }
      }
    }
  }

  // Summary printout
  console.log('\n=== Cert608 Question Bank Validation Summary ===');
  for (const section of SECTIONS) {
    const qs = sectionCounts[section];
    const freeCount = qs.filter((q) => q.isFreePreview).length;
    const examCount = qs.filter((q) => q.examScope === 'exam').length;
    const fieldCount = qs.filter((q) => q.examScope === 'field').length;
    const a2lCount = qs.filter((q) => q.isA2LOrNewRule).length;
    const diffMix = {
      foundational: qs.filter((q) => q.difficulty === 'foundational').length,
      exam: qs.filter((q) => q.difficulty === 'exam').length,
      tricky: qs.filter((q) => q.difficulty === 'tricky').length,
    };
    const letters = {
      A: qs.filter((q) => q.correctOptionId === 'A').length,
      B: qs.filter((q) => q.correctOptionId === 'B').length,
      C: qs.filter((q) => q.correctOptionId === 'C').length,
      D: qs.filter((q) => q.correctOptionId === 'D').length,
    };
    console.log(
      `${section.padEnd(6)} | total=${String(qs.length).padStart(3)} | free=${freeCount} | exam=${examCount} field=${fieldCount} | a2l/new=${a2lCount} | diff(F/E/T)=${diffMix.foundational}/${diffMix.exam}/${diffMix.tricky} | letters(A/B/C/D)=${letters.A}/${letters.B}/${letters.C}/${letters.D}`,
    );
  }
  console.log(`Total questions: ${allQuestions.length} (ES translations: ${totalEsTranslations})`);

  if (warnings.length > 0) {
    console.warn(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) console.warn(`  [WARN] ${w}`);
  }

  if (errors.length > 0) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors) console.error(`  [ERROR] ${e}`);
    process.exit(1);
  }

  if (strict && warnings.length > 0) {
    console.error(`\nFailing due to --strict mode with ${warnings.length} warning(s).`);
    process.exit(1);
  }

  console.log(
    `\nValidation passed (${errors.length} errors, ${warnings.length} warnings${strict ? ', strict mode' : ''}).\n`,
  );
}

main();
