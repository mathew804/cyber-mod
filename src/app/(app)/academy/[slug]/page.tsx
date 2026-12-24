import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonClient } from '@/components/LessonClient';
import { getAdjacentLessons, getLesson, getLevelForLesson } from '@/lib/academy';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) return { title: 'Lesson not found' };
  return { title: lesson.title, description: lesson.summary };
}

export default async function LessonPage({ params }: PageProps) {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  const level = getLevelForLesson(slug);
  const { previous, next } = getAdjacentLessons(slug);

  return (
    <LessonClient
      lesson={lesson}
      levelLabel={level?.label ?? `Level ${lesson.level}`}
      levelName={level?.name ?? 'Cybersecurity'}
      previous={previous ? { slug: previous.slug, title: previous.title } : null}
      next={next ? { slug: next.slug, title: next.title } : null}
    />
  );
}
