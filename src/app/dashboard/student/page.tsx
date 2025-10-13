import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function StudentDashboard() {
  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) redirect("/signin");

  const enrollments = await prisma.enrollment.findMany({
    where: { studentId: userId },
    include: {
      classroom: {
        include: {
          assignments: { include: { lesson: true } },
        },
      },
    },
  });

  const submissions = await prisma.submission.findMany({
    where: { studentId: userId },
  });

  const byActivity = new Map(submissions.map((s) => [s.activityId, s]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Student dashboard</h1>
      <p className="text-muted-foreground">See your assigned lessons and progress.</p>

      <div className="mt-8 grid md:grid-cols-2 gap-6">
        {enrollments.map((enr) => (
          <div key={enr.id} className="p-5 rounded-xl border bg-white">
            <div className="font-semibold">{enr.classroom.name}</div>
            <ul className="mt-3 space-y-3">
              {enr.classroom.assignments.map((a) => {
                return (
                  <li key={a.id} className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{a.lesson.title}</div>
                      <div className="text-sm text-muted-foreground">{`Grade ${a.lesson.grade} • ${a.lesson.unit}`}</div>
                    </div>
                    <Link className="px-3 py-2 rounded border" href={`/lesson/${a.lesson.slug}`}>Start</Link>
                  </li>
                );
              })}
              {enr.classroom.assignments.length === 0 && (
                <li className="text-sm text-muted-foreground">No assignments yet.</li>
              )}
            </ul>
          </div>
        ))}
        {enrollments.length === 0 && (
          <div className="p-6 rounded-xl border bg-white">
            <div className="font-medium">No classes yet</div>
            <div className="text-sm text-muted-foreground">Ask your teacher for a join code.</div>
          </div>
        )}
      </div>
    </div>
  );
}