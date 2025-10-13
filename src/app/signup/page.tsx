import { prisma } from "@/lib/prisma";
import { hash } from "bcryptjs";
import { redirect } from "next/navigation";

async function createUser(formData: FormData) {
  "use server";
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.toLowerCase().trim();
  const password = formData.get("password") as string;
  const role = (formData.get("role") as string) === "TEACHER" ? "TEACHER" : "STUDENT";

  if (!email || !password) return;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect("/signin");
  }
  const hashedPassword = await hash(password, 10);
  await prisma.user.create({
    data: { name, email, hashedPassword, role: role as any },
  });
  redirect("/signin");
}

export default function SignUpPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <form action={createUser} className="mt-6 grid gap-4">
        <input className="px-3 py-2 rounded border" name="name" placeholder="Full name" />
        <input className="px-3 py-2 rounded border" type="email" name="email" placeholder="Email" required />
        <input className="px-3 py-2 rounded border" type="password" name="password" placeholder="Password (min 6 chars)" minLength={6} required />
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="TEACHER" defaultChecked />
            <span>Teacher</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="STUDENT" />
            <span>Student</span>
          </label>
        </div>
        <button className="px-4 py-2 rounded bg-blue-600 text-white">Sign up</button>
      </form>
    </div>
  );
}