export type LevelNumber = 1 | 2 | 3 | 4;

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface LessonCommand {
  command: string;
  description: string;
}

export interface Lesson {
  slug: string;
  level: LevelNumber;
  title: string;
  summary: string;
  minutes: number;
  objectives: string[];
  explanation: string[];
  example: { title: string; description: string; language: string; code: string };
  commands?: LessonCommand[];
  lab: { title: string; steps: string[]; safety: string };
  mistakes: string[];
  quiz: QuizQuestion[];
}

export interface Level {
  id: LevelNumber;
  label: string;
  name: string;
  description: string;
  lessons: Lesson[];
}
