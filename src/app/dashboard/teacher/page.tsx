import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import crypto from "node:crypto";
import Link from "next/link";

async function createClass(formData: FormData) {
  "use server";
  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) redirect("/signin");
  const name = (formData.get("name") as string)?.trim();
  if (!name) return;
  const joinCode = crypto.randomBytes(3).toString("hex").toUpperCase();
  await prisma.classroom.create({
    data: { name, joinCode, teacherId: userId },
  });
}

export default async function TeacherDashboard() {
  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;
  if (!userId) redirect("/signin");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      classrooms: {
        include: {
          students: { include: { student: true } },
          assignments: { include: { lesson: true } },
        },
      },
    },
  });
  if (!user) return notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Teacher dashboard</h1>
      <p className="text-muted-foreground">Welcome{user.name ? `, ${user.name}` : ""}.</p>

      <div className="mt-8 grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {user.classrooms.map((c) => (
            <div key={c.id} className="p-5 rounded-xl border bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-sm text-muted-foreground">Join code: {c.joinCode}</div>
                </div>
                <form className="flex items-center gap-2" action="/api/roster/upload" method="post" encType="multipart/form-data">
                  <input type="hidden" name="classroomId" value={c.id} />
                  <input type="file" name="file" accept=".csv" className="text-sm" />
                  <button className="px-3 py-2 rounded border">Upload CSV</button>
                </form>
              </div>
              <div className="mt-4 grid md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium">Students</div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {c.students.map((s) => (
                      <li key={s.id} className="flex items-center justify-between">
                        <span>{s.student.name || s.student.email}</span>
                        <span className="text-muted-foreground">{s.student.email}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-sm font-medium">Assignments</div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {c.assignments.map((a) => (
                      <li key={a.id} className="flex items-center justify-between">
                        <Link className="text-blue-600 hover:underline" href={`/lesson/${a.lesson.slug}`}>{a.lesson.title}</Link>
                        <span className="text-muted-foreground">{a.dueDate ? new Date(a.dueDate).toLocaleDateString() : ""}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3">
                    <Link href="/curriculum" className="text-sm px-3 py-2 rounded border">Assign more lessons</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {user.classrooms.length === 0 && (
            <div className="p-6 rounded-xl border bg-white">
              <div className="font-medium">No classes yet</div>
              <div className="text-muted-foreground text-sm">Create your first classroom to begin.</div>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <div className="p-5 rounded-xl border bg-white">
            <div className="font-semibold mb-2">Create a class</div>
            <form action={createClass} className="grid gap-2">
              <input className="px-3 py-2 rounded border" name="name" placeholder="Class name (e.g., Grade 4 - Ms. Lee)" required />
              <button className="px-4 py-2 rounded bg-blue-600 text-white">Create</button>
            </form>
          </div>
          <div className="p-5 rounded-xl border bg-white">
            <div className="font-semibold mb-2">CSV Rostering</div>
            <div className="text-sm text-muted-foreground">
              Upload a CSV with columns: name,email,password (password optional). Students will be created and enrolled into the selected class.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}