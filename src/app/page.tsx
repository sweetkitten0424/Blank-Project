import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <section className="bg-gradient-to-b from-blue-50 to-white">
        <div className="mx-auto max-w-7xl px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              Love math. Learn math. Do math.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground max-w-xl">
              A K–8 math platform with engaging lessons, interactive practice, and actionable insights for teachers and students.
            </p>
            <div className="mt-8 flex gap-3">
              <Link href="/signup" className="px-6 py-3 rounded-md bg-blue-600 text-white hover:bg-blue-700">
                Get started free
              </Link>
              <Link href="/curriculum" className="px-6 py-3 rounded-md border hover:bg-gray-50">
                Explore curriculum
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-video rounded-xl bg-white shadow-lg border" />
            <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-yellow-400 rounded-lg -z-10" />
            <div className="absolute -top-6 -right-6 w-20 h-20 bg-blue-200 rounded-full -z-10" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { title: "Coherent Curriculum", desc: "Standards-aligned curriculum organized by grade and unit." },
            { title: "Daily Instruction", desc: "Teacher-led and digital lessons designed to build deep understanding." },
            { title: "Actionable Insights", desc: "Real-time data to guide instruction and celebrate progress." },
          ].map((c) => (
            <div key={c.title} className="p-6 rounded-xl border bg-white">
              <div className="w-10 h-10 rounded bg-blue-600 mb-4" />
              <div className="font-semibold text-lg">{c.title}</div>
              <div className="text-muted-foreground mt-2">{c.desc}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-secondary/50">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 className="text-3xl font-bold">Built for classrooms</h2>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Create classes, roster students, assign lessons, and track progress. Everything you need to make math instruction effective and joyful.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/dashboard/teacher" className="px-6 py-3 rounded-md bg-blue-600 text-white hover:bg-blue-700">
              Teacher dashboard
            </Link>
            <Link href="/dashboard/student" className="px-6 py-3 rounded-md border hover:bg-gray-50">
              Student experience
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}