import { ReactNode } from "react";
import Navbar from "./Navbar";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen bg-base44-neutral-950">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}