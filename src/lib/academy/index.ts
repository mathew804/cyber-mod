import type { Lesson, Level, LevelNumber } from './types';
import { BEGINNER_LEVEL, INTERMEDIATE_LEVEL } from './levels-12';
import { ADVANCED_LEVEL, AI_LEVEL } from './levels-34';

export const LEVELS: Level[] = [BEGINNER_LEVEL, INTERMEDIATE_LEVEL, ADVANCED_LEVEL, AI_LEVEL];

export const ALL_LESSONS: Lesson[] = LEVELS.flatMap((level) => level.lessons);

export const TOTAL_LESSONS = ALL_LESSONS.length;

export const COMPLETION_RATIO = 2 / 3;

export function getLesson(slug: string): Lesson | undefined {
  return ALL_LESSONS.find((lesson) => lesson.slug === slug);
}

export function getLevel(level: LevelNumber | number): Level | undefined {
  return LEVELS.find((item) => item.id === level);
}

export function getLevelForLesson(slug: string): Level | undefined {
  const lesson = getLesson(slug);
  return lesson ? getLevel(lesson.level) : undefined;
}

export function getAdjacentLessons(slug: string): { previous: Lesson | null; next: Lesson | null } {
  const index = ALL_LESSONS.findIndex((lesson) => lesson.slug === slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? ALL_LESSONS[index - 1] : null,
    next: index < ALL_LESSONS.length - 1 ? ALL_LESSONS[index + 1] : null
  };
}

export function xpForLevel(level: LevelNumber): number {
  return 100 + (level - 1) * 50;
}

export function levelProgress(completedSlugs: string[]) {
  const set = new Set(completedSlugs);
  return LEVELS.map((level) => {
    const done = level.lessons.filter((lesson) => set.has(lesson.slug)).length;
    return {
      id: level.id,
      label: level.label,
      name: level.name,
      description: level.description,
      total: level.lessons.length,
      completed: done,
      percent: Math.round((done / level.lessons.length) * 100),
      nextLesson: level.lessons.find((lesson) => !set.has(lesson.slug)) ?? null
    };
  });
}

export function nextLessonFor(completedSlugs: string[]): Lesson {
  const set = new Set(completedSlugs);
  return ALL_LESSONS.find((lesson) => !set.has(lesson.slug)) ?? ALL_LESSONS[0];
}

export { getAgent } from '@/lib/agents';
export type { Lesson, Level, LevelNumber, QuizQuestion } from './types';
