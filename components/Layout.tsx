import React, { ReactNode } from "react";
import NavBar from "./NavBar";

type Props = { children: ReactNode };

export default function Layout({ children }: Props) {
  return (
    <div className="bg-[#141414] min-h-screen flex flex-col font-netflix">
      <NavBar />
      {/* Content, with top padding for sticky header */}
      <div className="flex-1 pt-20 md:pt-24 w-full max-w-7xl mx-auto px-2 sm:px-6">
        {children}
      </div>
      <footer className="w-full text-center py-6 mt-10 text-gray-400 text-sm border-t border-[#222] bg-[#181818]">
        <div className="flex flex-wrap justify-center gap-6 mb-2">
          <a href="#" className="hover:text-[#e50914] transition">FAQ</a>
          <a href="#" className="hover:text-[#e50914] transition">Help Center</a>
          <a href="#" className="hover:text-[#e50914] transition">Terms of Use</a>
          <a href="#" className="hover:text-[#e50914] transition">Privacy</a>
          <a href="#" className="hover:text-[#e50914] transition">Cookie Preferences</a>
          <a href="#" className="hover:text-[#e50914] transition">Corporate Info</a>
        </div>
        <div>
          <span className="mr-2">© {new Date().getFullYear()} Netflix Clone. Built for demo purposes.</span>
        </div>
      </footer>
    </div>
  );
}