import React from "react";
import Link from "next/link";

type Props = {
  id: string;
  title: string;
  thumb: string;
  ratingKey: string;
  vidSrcUrl: string;
};

const MovieCard: React.FC<Props> = ({ id, title, thumb, ratingKey }) => (
  <Link
    href={`/movie/${ratingKey}`}
    className="group relative rounded-lg overflow-hidden block shadow-netflix bg-netflix-mid transition-transform duration-200 hover:scale-110"
    tabIndex={0}
    aria-label={title}
  >
    <img
      src={thumb}
      alt={title}
      loading="lazy"
      className="w-full aspect-[2/3] object-cover object-top transition-opacity duration-300 group-hover:opacity-80"
    />
    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
      <span className="bg-black/60 rounded-full p-3">
        <svg
          fill="#fff"
          width="36"
          height="36"
          viewBox="0 0 24 24"
        >
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </div>
    <div className="absolute left-0 right-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent pt-12 pb-2 px-2 text-xs text-white font-semibold opacity-70 group-hover:opacity-100">
      {title}
    </div>
  </Link>
);

export default MovieCard;