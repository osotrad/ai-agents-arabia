import { and, asc, eq } from "drizzle-orm";
import { articles, db, publicArticlePath } from "@/db";
import { seriesFor } from "./series";

// The topic index and article navigation must agree even when two lessons
// have the same editorial position or publication date.
export function publishedLessons(topic: string) {
  return db.select({
    id: articles.id,
    path: publicArticlePath,
    titleAr: articles.titleAr,
    excerptAr: articles.excerptAr,
  }).from(articles)
    .where(and(eq(articles.topic, topic), eq(articles.status, "published")))
    .orderBy(asc(articles.topicOrder), asc(articles.publishedAt), asc(articles.id))
    .catch(() => []);
}

type Lesson = Awaited<ReturnType<typeof publishedLessons>>[number];

export function lessonPosition(topic: string, id: string, lessons: Lesson[]) {
  const series = seriesFor(topic);
  const index = lessons.findIndex(item => item.id === id);
  if (!series || lessons.length < series.minArticles || index < 0) return null;
  return {
    series, index, total: lessons.length,
    previous: lessons[index - 1], next: lessons[index + 1],
  };
}

export async function lessonFor(article: { topic: string | null; id: string }) {
  const { topic, id } = article;
  if (!topic || !seriesFor(topic)) return null;
  return lessonPosition(topic, id, await publishedLessons(topic));
}

export type Position = NonNullable<ReturnType<typeof lessonPosition>>;
