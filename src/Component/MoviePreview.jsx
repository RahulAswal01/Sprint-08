import { useEffect } from "react";

const MoviePreview = ({ movie, onClose, isFavorite, onToggleFavorite }) => {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  if (!movie) return null;

  const backdropUrl = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : null;

  const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : null;

  const formatDate = (dateStr) => {
    if (!dateStr) return "Unknown Release Date";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC"
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm transition-opacity duration-300">
      <div 
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl shadow-amber-500/5 flex flex-col scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-64 sm:h-80 md:h-96 w-full bg-zinc-900 overflow-hidden shrink-0">
          {backdropUrl ? (
            <>
              <img
                src={backdropUrl}
                alt={movie.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent"></div>
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-zinc-950 to-zinc-800 flex items-center justify-center">
              <span className="text-zinc-500 text-lg font-medium">No backdrop available</span>
            </div>
          )}

          <div className="absolute top-4 right-4 flex items-center gap-3 z-10">
            <button
              onClick={() => onToggleFavorite(movie)}
              title={isFavorite ? "Remove from favorites" : "Add to favorites"}
              className="p-3 bg-zinc-950/60 hover:bg-zinc-900/90 border border-zinc-800 backdrop-blur-md rounded-full text-zinc-100 transition-all duration-200 active:scale-95 group focus:outline-none cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill={isFavorite ? "currentColor" : "none"}
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
                className={`w-6 h-6 transition-all duration-300 ${
                  isFavorite ? "text-red-500 scale-110 filter drop-shadow-[0_0_6px_rgba(239,68,68,0.5)]" : "text-zinc-400 group-hover:text-red-400"
                }`}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                />
              </svg>
            </button>

            <button
              onClick={onClose}
              title="Close preview"
              className="p-3 bg-zinc-950/60 hover:bg-zinc-900/90 border border-zinc-800 backdrop-blur-md rounded-full text-zinc-400 hover:text-zinc-100 transition-all duration-200 active:scale-95 focus:outline-none cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex flex-col justify-end">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-zinc-50 tracking-tight drop-shadow-md">
              {movie.title}
            </h1>
            {movie.title !== movie.original_title && (
              <p className="text-zinc-400 text-sm sm:text-base mt-1 italic font-medium drop-shadow-sm">
                Original Title: {movie.original_title}
              </p>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col md:flex-row gap-8">
          {posterUrl && (
            <div className="hidden sm:block sm:w-48 md:w-64 shrink-0">
              <div className="relative overflow-hidden rounded-2xl border border-zinc-800/80 shadow-lg bg-zinc-900 aspect-[2/3]">
                <img
                  src={posterUrl}
                  alt={movie.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 border border-zinc-700/25 rounded-2xl pointer-events-none"></div>
              </div>
            </div>
          )}

          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap gap-2.5 mb-6">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-xs sm:text-sm font-semibold text-amber-400 shadow-sm shadow-amber-400/5">
                  <span>★</span>
                  <span>{movie.vote_average?.toFixed(1) || "N/A"}</span>
                  <span className="text-zinc-500 font-normal">({movie.vote_count?.toLocaleString() || 0} votes)</span>
                </div>

                <div className="px-3 py-1.5 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-xs sm:text-sm font-medium text-zinc-300">
                  <span className="text-zinc-500 mr-1">Released:</span>
                  <span>{movie.release_date ? movie.release_date.split("-")[0] : "N/A"}</span>
                </div>

                <div className="px-3 py-1.5 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-xs sm:text-sm font-medium text-zinc-300 uppercase">
                  <span className="text-zinc-500 mr-1">Language:</span>
                  <span>{movie.original_language}</span>
                </div>

                <div className="px-3 py-1.5 bg-zinc-900/90 border border-zinc-800/80 rounded-xl text-xs sm:text-sm font-medium text-zinc-300">
                  <span className="text-zinc-500 mr-1">Popularity:</span>
                  <span>{movie.popularity?.toFixed(0) || "N/A"}</span>
                </div>
              </div>

              {movie.geminiReason && (
                <div className="mb-6 p-4 sm:p-5 bg-gradient-to-r from-amber-500/15 to-amber-600/5 border border-amber-500/25 rounded-2xl shadow-md shadow-amber-500/5">
                  <h3 className="text-xs sm:text-sm font-black text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4.5 h-4.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.913-6.111L21 9l-8.913 6.111L9 15.904z" />
                    </svg>
                    AI Mood Match Reason
                  </h3>
                  <p className="text-amber-100 text-sm sm:text-base leading-relaxed italic font-medium">
                    "{movie.geminiReason}"
                  </p>
                </div>
              )}

              <h2 className="text-lg font-bold text-zinc-200 mb-3 tracking-wide uppercase">Overview</h2>
              <p className="text-zinc-400 text-sm sm:text-base leading-relaxed mb-6 font-normal whitespace-pre-line">
                {movie.overview || "No overview available for this movie."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-t border-b border-zinc-900/80 mb-6 text-sm">
                <div>
                  <span className="text-zinc-500 font-medium block">Full Release Date</span>
                  <span className="text-zinc-300 font-semibold">{formatDate(movie.release_date)}</span>
                </div>
                <div>
                  <span className="text-zinc-500 font-medium block">Adult Classification</span>
                  <span className="text-zinc-300 font-semibold">{movie.adult ? "18+ Rated" : "General Audience (PG/G)"}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between pt-2">
              <button
                onClick={() => onToggleFavorite(movie)}
                className={`w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 active:scale-98 focus:outline-none shadow-md cursor-pointer ${
                  isFavorite
                    ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 shadow-red-500/5"
                    : "bg-zinc-900 hover:bg-zinc-850 text-zinc-100 border border-zinc-800 shadow-zinc-950"
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill={isFavorite ? "currentColor" : "none"}
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                  stroke="currentColor"
                  className={`w-5 h-5 transition-transform duration-300 ${isFavorite ? "text-red-500 scale-110" : "text-zinc-400"}`}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                  />
                </svg>
                {isFavorite ? "Remove from Favorites" : "Add to Favorites"}
              </button>

              <button
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-xl text-sm font-bold tracking-wide transition-all duration-200 active:scale-98 shadow-md shadow-amber-500/10 cursor-pointer"
              >
                Close Movie Preview
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MoviePreview;
