import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import {
  QuestionListSchema,
  QuestionTranslationMapSchema,
} from '@/lib/questionSchema';
import type {
  BankCounts,
  ExamSection,
  Question,
  QuestionTranslation,
} from '@/types/exam';

const SECTIONS: readonly ExamSection[] = ['core', 'type1', 'type2', 'type3'];
const QUESTIONS_DIR = path.resolve(process.cwd(), 'src/data/questions');
const ES_QUESTIONS_DIR = path.resolve(process.cwd(), 'src/data/questions/es');

let cachedQuestions: Question[] | null = null;
let cachedEsTranslations: Record<string, QuestionTranslation> | null = null;

export function getAllQuestionsServer(): Question[] {
  if (cachedQuestions) {
    return cachedQuestions;
  }

  const all: Question[] = [];
  for (const section of SECTIONS) {
    const filePath = path.join(QUESTIONS_DIR, `${section}.json`);
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const parsed = QuestionListSchema.parse(raw);
    all.push(...parsed);
  }

  cachedQuestions = all;
  return all;
}

export function getFreeQuestionsServer(): Question[] {
  return getAllQuestionsServer().filter((q) => q.isFreePreview);
}

export function getAllSpanishTranslationsServer(): Record<
  string,
  QuestionTranslation
> {
  if (cachedEsTranslations) {
    return cachedEsTranslations;
  }

  const merged: Record<string, QuestionTranslation> = {};
  for (const section of SECTIONS) {
    const filePath = path.join(ES_QUESTIONS_DIR, `${section}.json`);
    if (!fs.existsSync(filePath)) continue;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const parsed = QuestionTranslationMapSchema.parse(raw);
    Object.assign(merged, parsed);
  }

  cachedEsTranslations = merged;
  return merged;
}

export function getFreeSpanishTranslationsServer(): Record<
  string,
  QuestionTranslation
> {
  const freeIds = new Set(getFreeQuestionsServer().map((q) => q.id));
  const allEs = getAllSpanishTranslationsServer();
  const out: Record<string, QuestionTranslation> = {};
  for (const id of freeIds) {
    if (allEs[id]) {
      out[id] = allEs[id];
    }
  }
  return out;
}

export function getFullBankCountsServer(): BankCounts {
  const all = getAllQuestionsServer();
  const counts: BankCounts = { core: 0, type1: 0, type2: 0, type3: 0 };
  for (const q of all) {
    counts[q.section] += 1;
  }
  return counts;
}
