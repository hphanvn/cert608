import type { Locale, Question, QuestionOption, QuestionTranslation } from '@/types/exam';

export function localizeQuestion(
  question: Question,
  locale: Locale,
  translationsEs: Record<string, QuestionTranslation>,
): Question {
  if (locale !== 'es') {
    return question;
  }

  const tr = translationsEs[question.id];
  if (!tr) {
    return question;
  }

  const localizedOptions = question.options.map((opt): QuestionOption => {
    const optTr = tr.options[opt.id];
    if (!optTr) return opt;
    return {
      id: opt.id,
      text: optTr.text,
      rationale: optTr.rationale,
    };
  }) as Question['options'];

  return {
    ...question,
    topic: tr.topic,
    stem: tr.stem,
    explanation: tr.explanation,
    options: localizedOptions,
  };
}
