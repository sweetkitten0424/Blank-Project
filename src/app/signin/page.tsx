"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function SignInPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await signIn("credentials", { email, password, redirect: true, callbackUrl: "/dashboard/teacher" });
    if (res?.error) setErr(res.error);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <input className="px-3 py-2 rounded border" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="px-3 py-2 rounded border" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <div className="text-sm text-red-600">{err}</div>}
        <button className="px-4 py-2 rounded bg-blue-600 text-white">Sign in</button>
      </form>
      <div className="mt-6">
        <button
          className="px-4 py-2 rounded border"
          onClick={() => signIn("google", { callbackUrl: "/dashboard/teacher" })}
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}