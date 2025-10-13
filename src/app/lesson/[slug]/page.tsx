import { prisma } from "@/lib/prisma";
import { LessonPlayer } from "@/components/lesson/Player";
import { auth } from "@/auth";
import { notFound } from "next/navigation";

export default async function LessonPage({ params }: { params: { slug: string } }) {
  const lesson = await prisma.lesson.findUnique({
    where: { slug: params.slug },
    include: { activities: { orderBy: { order: "asc" } } },
  });
  if (!lesson) return notFound();

  const session = await auth();
  async function submit(formData: FormData) {
    "use server";
    const userId = (session?.user as any)?.id as string | undefined;
    const data = formData.get("payload") as string;
    if (!userId || !data) return;
    const results: Record<string, { correct: boolean; response: any }> = JSON.parse(data);
    const acts = await prisma.activity.findMany({ where: { lessonId: lesson.id } });
    const map = Object.entries(results);
    for (const [activityId, v] of map) {
      if (!acts.find((a) => a.id === activityId)) continue;
      await prisma.submission.upsert({
        where: {
          studentId_activityId: { studentId: userId, activityId },
        },
        create: {
          studentId: userId,
          activityId,
          status: "SUBMITTED",
          response: JSON.stringify(v.response ?? null),
          correct: v.correct,
          submittedAt: new Date(),
        },
        update: {
          status: "SUBMITTED",
          response: JSON.stringify(v.response ?? null),
          correct: v.correct,
          submittedAt: new Date(),
        },
      });
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-6">
        <div className="text-sm text-muted-foreground">{`Grade ${lesson.grade} • ${lesson.unit}`}</div>
        <h1 className="text-3xl font-bold">{lesson.title}</h1>
      </div>
      <form action={submit}>
        <input type="hidden" name="payload" />
        <LessonPlayer
          activities={lesson.activities.map((a) => ({ id: a.id, type: a.type as any, content: JSON.parse(a.content as any) } as any))}
          onSubmit={(results) => {
            const input = document.querySelector('input[name="payload"]') as HTMLInputElement;
            input.value = JSON.stringify(results);
            (input.form as HTMLFormElement).requestSubmit();
          }}
        />
      </form>
    </div>
  );
}