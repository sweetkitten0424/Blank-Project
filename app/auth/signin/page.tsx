"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (res?.ok) {
      router.push("/");
    } else {
      setErr("Invalid credentials");
    }
  };

  return (
    <main className="container py-10">
      <div className="mx-auto max-w-sm rounded border bg-white p-6">
        <h1 className="mb-4 text-2xl font-semibold">Sign In</h1>
        <form onSubmit={submit} className="space-y-3">
          <input
            className="w-full rounded border px-3 py-2"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="w-full rounded border px-3 py-2"
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {err ? <p className="text-sm text-red-600">{err}</p> : null}
          <button
            type="submit"
            className="w-full rounded bg-brand-600 px-3 py-2 font-medium text-white hover:bg-brand-700"
          >
            Sign In
          </button>
        </form>
      </div>
    </main>
  );
}