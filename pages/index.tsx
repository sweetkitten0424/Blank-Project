import React, { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import Row from "../components/Row";
import { useRouter } from "next/router";

type Embed = {
  id: string;
  title: string;
  thumb: string;
  ratingKey: string;
  vidSrcUrl: string;
};

function getEmbeds(): Embed[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("embeds");
    if (raw) return JSON.parse(raw);
  } catch {}
  // Fallback: Try from memory
  if ((window as any)._embeds) return (window as any)._embeds;
  return [];
}

export default function HomePage() {
  const [embeds, setEmbeds] = useState<Embed[]>([]);

  useEffect(() => {
    setEmbeds(getEmbeds());
    // Listen for embeds added from EmbedManager
    window.addEventListener("embeds-updated", () => setEmbeds(getEmbeds()));
    return () => window.removeEventListener("embeds-updated", () => {});
  }, []);

  // For demo, first 5 for HeroBanner, all for My List
  const heroItems = embeds.slice(0, 5);
  const myList = embeds;

  return (
    <div className="w-full">
      {heroItems.length > 0 && <HeroBanner items={heroItems} />}
      <Row title="My List" items={myList} />
      {myList.length === 0 && (
        <div className="text-center text-gray-400 mt-12">
          Nothing in <span className="text-netflix font-bold">My List</span> yet.<br />
          Visit the <a href="/embed-manager" className="text-netflix underline">Embed Manager</a> to add items!
        </div>
      )}
    </div>
  );
}