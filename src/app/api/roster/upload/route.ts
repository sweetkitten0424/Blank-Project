import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import Papa from "papaparse";
import { hash } from "bcryptjs";
import crypto from "node:crypto";

export async function POST(req: Request) {
  const session = await auth();
  const teacherId = (session?.user as any)?.id as string | undefined;
  if (!teacherId) {
    return new Response("Unauthorized", { status: 401 });
  }

  const form = await req.formData();
  const classroomId = form.get("classroomId") as string;
  const file = form.get("file") as File | null;

  if (!classroomId || !file) {
    return new Response("Missing classroomId or file", { status: 400 });
  }

  const classroom = await prisma.classroom.findFirst({ where: { id: classroomId, teacherId } });
  if (!classroom) {
    return new Response("Classroom not found", { status: 404 });
  }

  const text = await file.text();
  const parsed = Papa.parse(text, { header: true, skipEmptyLines: true });

  if (parsed.errors.length) {
    return new Response("CSV parse error: " + parsed.errors.map((e) => e.message).join("; "), { status: 400 });
  }

  let created = 0;
  for (const row of parsed.data as any[]) {
    const email = String(row.email || "").toLowerCase().trim();
    const name = String(row.name || "").trim();
    let password = String(row.password || "").trim();

    if (!email) continue;
    if (!password) {
      password = crypto.randomBytes(6).toString("base64url");
    }
    const hashedPassword = await hash(password, 10);

    const user = await prisma.user.upsert({
      where: { email },
      update: { name: name || undefined, role: "STUDENT" },
      create: { email, name: name || null, role: "STUDENT", hashedPassword },
    });

    await prisma.enrollment.upsert({
      where: {
        studentId_classroomId: { studentId: user.id, classroomId: classroom.id },
      },
      update: {},
      create: { studentId: user.id, classroomId: classroom.id },
    });

    created += 1;
  }

  return new Response(null, {
    status: 302,
    headers: { Location: "/dashboard/teacher" },
  });
}