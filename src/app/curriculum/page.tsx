import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function CurriculumPage() {
  const lessons = await prisma.lesson.findMany({
    orderBy: [{ grade: "asc" }, { unit: "asc" }],
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-bold">Curriculum</h1>
      <p className="mt-2 text-muted-foreground max-w-2xl">
        Explore sample lessons by grade and unit. This is a small seeded set you can extend.
      </p>

      <div className="mt-8 grid md:grid-cols-3 gap-6">
        {lessons.map((l) => (
          <Link key={l.id} href={`/lesson/${l.slug}`} className="p-5 rounded-xl border bg-white hover:shadow-sm">
            <div className="text-sm text-muted-foreground">{`Grade ${l.grade} • ${l.unit}`}</div>
            <div className="font-semibold mt-1">{l.title}</div>
            <div className="text-muted-foreground text-sm mt-2 line-clamp-3">{l.description}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}