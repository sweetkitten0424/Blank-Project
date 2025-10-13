import "@/app/globals.css";
import type { Metadata } from "next";
import { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Zearn Clone",
  description: "Math learning platform",
};

function Navbar() {
  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold text-xl">
          <span className="inline-block w-8 h-8 rounded bg-blue-600" />
          <span>Zearn Clone</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/curriculum" className="hover:text-blue-600">Curriculum</Link>
          <Link href="/pricing" className="hover:text-blue-600">Pricing</Link>
          <Link href="/dashboard/student" className="hover:text-blue-600">Students</Link>
          <Link href="/dashboard/teacher" className="hover:text-blue-600">Teachers</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/signin" className="px-4 py-2 rounded-md border hover:bg-gray-50">Sign in</Link>
          <Link href="/signup" className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">Get started</Link>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t mt-20">
      <div className="mx-auto max-w-7xl px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
        <div>
          <div className="font-semibold mb-2">Product</div>
          <ul className="space-y-1 text-muted-foreground">
            <li><Link href="/curriculum">Curriculum</Link></li>
            <li><Link href="/pricing">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-2">For</div>
          <ul className="space-y-1 text-muted-foreground">
            <li><Link href="/dashboard/teacher">Teachers</Link></li>
            <li><Link href="/dashboard/student">Students</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-2">Company</div>
          <ul className="space-y-1 text-muted-foreground">
            <li><a href="#">About</a></li>
            <li><a href="#">Contact</a></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-2">Legal</div>
          <ul className="space-y-1 text-muted-foreground">
            <li><a href="#">Privacy</a></li>
            <li><a href="#">Terms</a></li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-muted-foreground pb-10">© {new Date().getFullYear()} Zearn Clone</div>
    </footer>
  );
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}