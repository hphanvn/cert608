import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkShuffleSafety,
  QuestionListSchema,
  QuestionTranslationMapSchema,
} from '@/lib/questionSchema';
import { localizeQuestion } from '@/lib/i18n/localizeQuestion';
import type { ExamSection, Question, QuestionTranslation } from '@/types/exam';

const SECTIONS: ExamSection[] = ['core', 'type1', 'type2', 'type3'];

describe('question bank schema & shuffle safety', () => {
  it('validates all JSON question files via node:fs and shared Zod schema', () => {
    const dir = path.resolve(process.cwd(), 'src/data/questions');
    for (const section of SECTIONS) {
      const filePath = path.join(dir, `${section}.json`);
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const parsed = QuestionListSchema.safeParse(raw);
      expect(parsed.success, `${section}.json schema errors`).toBe(true);
    }
  });

  it('shuffle-safety regexes allow normal HVAC phrases/CFR subsections and catch banned letter refs', () => {
    const baseQuestion: Question = {
      id: 'core-999',
      section: 'core',
      topic: 'Test',
      difficulty: 'foundational',
      examScope: 'exam',
      isA2LOrNewRule: false,
      isFreePreview: false,
      stem: 'Under 40 CFR § 82.154(a) and § 82.156(a)(1)(i)(A), how are HCFC and CFC systems classified, including Class A1 equipment, to answer a question?',
      options: [
        {
          id: 'A',
          text: 'HCFC and CFC refrigerants under Class A1',
          rationale: 'Because HCFC and CFC compounds satisfy § 82.154(a) rules clearly.',
        },
        {
          id: 'B',
          text: 'HFC and HFO blends in stationary chillers',
          rationale: 'Because HFC and HFO blends remain regulated substitutes.',
        },
        {
          id: 'C',
          text: 'Hydrocarbons under approved SNAP limits',
          rationale: 'Hydrocarbons are approved only for specific end-uses.',
        },
        {
          id: 'D',
          text: 'Dry nitrogen used for pressure testing',
          rationale: 'Dry nitrogen is an inert testing gas rather than a refrigerant.',
        },
      ],
      correctOptionId: 'A',
      explanation: 'Always check 40 CFR § 82.154(a) before opening an appliance.',
      sourceCitation: '40 CFR § 82.154(a)',
      sourceUrl: 'https://www.ecfr.gov/current/title-40/chapter-I/subchapter-C/part-82/subpart-F/section-82.154',
      lastVerifiedDate: '2026-12',
    };

    expect(checkShuffleSafety(baseQuestion)).toEqual([]);

    const badCombined = {
      ...baseQuestion,
      options: [
        baseQuestion.options[0],
        { ...baseQuestion.options[1], text: 'Both A and B' },
        { ...baseQuestion.options[2], text: 'All of the above' },
        baseQuestion.options[3],
      ] as Question['options'],
    };
    const combinedErrors = checkShuffleSafety(badCombined);
    expect(combinedErrors).toHaveLength(2);

    const badLetterRef = {
      ...baseQuestion,
      explanation: 'Option B is incorrect, and (B) is correct only for chillers.',
    };
    const refErrors = checkShuffleSafety(badLetterRef);
    expect(refErrors.length).toBeGreaterThan(0);
  });

  it('validates all Spanish translation files match English IDs and localizeQuestion switches cleanly', () => {
    const enDir = path.resolve(process.cwd(), 'src/data/questions');
    const esDir = path.resolve(process.cwd(), 'src/data/questions/es');
    const allEn: Question[] = [];
    const allEs: Record<string, QuestionTranslation> = {};

    for (const section of SECTIONS) {
      const enQs = QuestionListSchema.parse(
        JSON.parse(fs.readFileSync(path.join(enDir, `${section}.json`), 'utf8')),
      );
      const esMap = QuestionTranslationMapSchema.parse(
        JSON.parse(fs.readFileSync(path.join(esDir, `${section}.json`), 'utf8')),
      );
      allEn.push(...enQs);
      Object.assign(allEs, esMap);
      for (const q of enQs) {
        expect(esMap[q.id], `Missing ES translation for ${q.id}`).toBeDefined();
      }
    }

    const first = allEn[0]!;
    expect(localizeQuestion(first, 'en', allEs).stem).toBe(first.stem);
    expect(localizeQuestion(first, 'es', allEs).stem).toBe(allEs[first.id]!.stem);
  });
});
