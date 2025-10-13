import { PrismaClient, ActivityType, Role } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Users
  const teacher = await prisma.user.upsert({
    where: { email: "teacher@example.com" },
    update: {},
    create: {
      email: "teacher@example.com",
      name: "Alex Teacher",
      role: Role.TEACHER,
      hashedPassword: await hash("password123", 10),
    },
  });
  const student = await prisma.user.upsert({
    where: { email: "student@example.com" },
    update: {},
    create: {
      email: "student@example.com",
      name: "Sam Student",
      role: Role.STUDENT,
      hashedPassword: await hash("password123", 10),
    },
  });

  // Class + enrollment
  const cls = await prisma.classroom.upsert({
    where: { id: "seed-class" },
    update: {},
    create: {
      id: "seed-class",
      name: "Grade 4 - Homeroom",
      joinCode: "ABC123",
      teacherId: teacher.id,
    },
  });
  await prisma.enrollment.upsert({
    where: { studentId_classroomId: { studentId: student.id, classroomId: cls.id } },
    update: {},
    create: { studentId: student.id, classroomId: cls.id },
  });

  // Lessons
  const lesson1 = await prisma.lesson.upsert({
    where: { slug: "g4-unit1-place-value" },
    update: {},
    create: {
      title: "Understanding Place Value",
      slug: "g4-unit1-place-value",
      grade: "4",
      unit: "Unit 1",
      description: "Build understanding of place value up to 1,000,000.",
    },
  });

  // Activities
  const a1 = await prisma.activity.create({
    data: {
      lessonId: lesson1.id,
      order: 1,
      type: ActivityType.INSTRUCTION,
      content: { html: "<h3 class='text-xl font-semibold'>Warm-up</h3><p>Let’s review place value.</p>" } as any,
    },
  });
  const a2 = await prisma.activity.create({
    data: {
      lessonId: lesson1.id,
      order: 2,
      type: ActivityType.PROBLEM_MULTIPLE_CHOICE,
      content: {
        prompt: "What is the value of the digit 5 in 258,349?",
        choices: ["5", "50", "5,000", "50,000"],
        answerIndex: 3,
        hint: "Think about place value positions.",
      } as any,
    },
  });
  const a3 = await prisma.activity.create({
    data: {
      lessonId: lesson1.id,
      order: 3,
      type: ActivityType.PROBLEM_NUMERIC,
      content: {
        prompt: "Write the value of the digit 8 in 6,781.",
        answer: 80,
        hint: "Tens place.",
      } as any,
    },
  });
  const a4 = await prisma.activity.create({
    data: {
      lessonId: lesson1.id,
      order: 4,
      type: ActivityType.PROBLEM_SHORT_TEXT,
      content: {
        prompt: "Explain what 3 in 3,402 represents.",
        answer: "three thousand",
        hint: "Thousands place.",
      } as any,
    },
  });

  // Assignment
  await prisma.assignment.upsert({
    where: { classroomId_lessonId: { classroomId: cls.id, lessonId: lesson1.id } },
    update: {},
    create: { classroomId: cls.id, lessonId: lesson1.id },
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });