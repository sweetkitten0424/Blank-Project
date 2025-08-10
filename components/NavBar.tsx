import React, { useEffect, useState } from "react";
import Link from "next/link";

export default function NavBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 w-full z-30 transition-colors duration-300 ${
        scrolled ? "bg-[#141414]/95 backdrop-blur shadow-lg" : "bg-gradient-to-b from-[#141414] to-transparent"
      }`}
      style={{ fontFamily: "'Netflix Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif" }}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center h-16 md:h-20">
        {/* Logo */}
        <Link href="/" className="mr-6 flex-shrink-0">
          <span className="flex items-center">
            <svg height="32" viewBox="0 0 111 30" fill="none" className="h-8 md:h-10" xmlns="http://www.w3.org/2000/svg">
              <text x="0" y="24" fill="#e50914" fontFamily="Netflix Sans, Arial, Helvetica Neue, Helvetica, sans-serif" fontWeight="900" fontSize="32">N</text>
            </svg>
          </span>
        </Link>
        {/* Nav links */}
        <div className="hidden md:flex space-x-6 font-semibold text-white text-base">
          <Link href="/" className="hover:text-[#e50914] transition-colors">Home</Link>
          <Link href="/embed-manager" className="hover:text-[#e50914] transition-colors">Embed Manager</Link>
          <a href="#" className="hover:text-[#e50914] transition-colors">My List</a>
        </div>

        <div className="flex-1" />

        {/* Right-side icons */}
        <div className="flex items-center space-x-4">
          {/* Search */}
          <button className="p-2 hover:bg-[#2226] rounded-full transition" aria-label="Search">
            <svg fill="white" width="22" height="22" viewBox="0 0 24 24">
              <path d="M21 20.3l-3.7-3.7A7.9 7.9 0 0018 10a8 8 0 10-8 8 7.9 7.9 0 006.6-3.7l3.7 3.7a1 1 0 001.4-1.4zM4 10a6 6 0 1112 0 6 6 0 01-12 0z" />
            </svg>
          </button>
          {/* Notifications */}
          <button className="p-2 hover:bg-[#2226] rounded-full transition" aria-label="Notifications">
            <svg fill="white" width="22" height="22" viewBox="0 0 24 24">
              <path d="M12 2a7 7 0 00-7 7v3.8c0 .7-.2 1.3-.7 1.8l-1 1A1 1 0 004 18h16a1 1 0 00.7-1.7l-1-1a2.6 2.6 0 01-.7-1.8V9a7 7 0 00-7-7zm0 20a2.5 2.5 0 002.5-2.5h-5A2.5 2.5 0 0012 22z" />
            </svg>
          </button>
          {/* Avatar */}
          <button className="ml-1 rounded-full border-2 border-[#e50914] overflow-hidden w-8 h-8 flex items-center justify-center bg-[#181818]">
            <img src="/avatar.png" alt="User" className="w-8 h-8 object-cover" />
          </button>
        </div>
      </nav>
    </header>
  );
}