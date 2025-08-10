import React from "react";
import HeroBanner from "../components/HeroBanner";
import Row from "../components/Row";
import { GetServerSideProps } from "next";

type Embed = {
  _id?: string;
  vidSrcUrl: string;
  ratingKey: string;
  mediaType: "movie" | "tv";
  title: string;
  summary: string;
  year: string;
  thumb: string;
  createdAt?: string;
};

type Props = {
  embeds: Embed[];
};

const HomePage: React.FC<Props> = ({ embeds }) => {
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
};

export default HomePage;

export const getServerSideProps: GetServerSideProps<Props> = async () => {
  const res = await fetch(
    process.env.NODE_ENV === "production"
      ? `${process.env.NEXT_PUBLIC_VERCEL_URL ? "https://" + process.env.NEXT_PUBLIC_VERCEL_URL : ""}/api/embeds`
      : "http://localhost:3000/api/embeds"
  );
  const embeds: Embed[] = await res.json();
  return { props: { embeds } };
};