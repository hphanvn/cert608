import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { QuestionListSchema } from '@/lib/questionSchema';
import type { BankCounts, ExamSection, Question } from '@/types/exam';

const SECTIONS: readonly ExamSection[] = ['core', 'type1', 'type2', 'type3'];
const QUESTIONS_DIR = path.resolve(process.cwd(), 'src/data/questions');

let cachedQuestions: Question[] | null = null;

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

export function getFullBankCountsServer(): BankCounts {
  const all = getAllQuestionsServer();
  const counts: BankCounts = { core: 0, type1: 0, type2: 0, type3: 0 };
  for (const q of all) {
    counts[q.section] += 1;
  }
  return counts;
}
