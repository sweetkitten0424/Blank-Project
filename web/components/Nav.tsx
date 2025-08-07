import Link from "next/link";

export default function Nav() {
  return (
    <header className="w-full bg-gradient-to-b from-black via-netflix-bg/90 to-transparent fixed top-0 z-30">
      <nav className="max-w-7xl mx-auto flex items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center space-x-2">
          <span className="text-netflix-red text-3xl font-bold tracking-tight font-netflix">
            N
          </span>
          <span className="text-white text-lg font-bold font-netflix tracking-tight">
            PlexNetflix
          </span>
        </Link>
        <div className="space-x-7 text-white font-medium hidden md:flex">
          <Link href="/">Home</Link>
          <a href="#" className="opacity-60 pointer-events-none">My List</a>
          <a href="https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/" target="_blank" rel="noopener noreferrer" className="hover:underline">Help</a>
        </div>
      </nav>
    </header>
  );
}