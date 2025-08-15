import Link from "next/link";
import { Input, Button } from "base44";
import Image from "next/image";

export default function Navbar() {
  return (
    <nav className="px-4 lg:px-10 py-4 flex items-center bg-base44-neutral-950 border-b border-base44-neutral-800 sticky top-0 z-50">
      <Link href="/" className="flex items-center gap-2">
        <Image src="/logo.svg" alt="StreamFlix" width={120} height={32} priority />
      </Link>
      <div className="flex ml-8 gap-2">
        <Link href="/" className="text-base44-neutral-50 font-medium px-3 py-1 rounded hover:bg-base44-neutral-900 transition">Home</Link>
        <Link href="/browse" className="text-base44-neutral-50 font-medium px-3 py-1 rounded hover:bg-base44-neutral-900 transition">Browse</Link>
        <Link href="/admin" className="text-base44-neutral-50 font-medium px-3 py-1 rounded hover:bg-base44-neutral-900 transition">Admin</Link>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Input variant="outline" size="md" placeholder="Search movies, TV shows..." className="w-64"/>
      </div>
    </nav>
  );
}