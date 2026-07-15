import { useEffect, useState } from "react";
import apiData from "../apiResponse/getApiResponse";
import MoviePreview from "./MoviePreview";
import searchMovie from "../apiResponse/searchMovie";
import { recommendMoviesByMood } from "../apiResponse/geminiRecommend";

const Home = () => {
  const [pageNo, setpageNo] = useState(1);
  const [popularMovies, setPopularMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeTab, setActiveTab] = useState("all");

  const [favorites, setFavorites] = useState(() => {
    try {
      const storedFavorites = localStorage.getItem("favorites");
      return storedFavorites ? JSON.parse(storedFavorites) : [];
    } catch (error) {
      console.error("Error parsing favorites from localStorage:", error);
      return [];
    }
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const [moodInput, setMoodInput] = useState("");
  const [moodMovies, setMoodMovies] = useState([]);
  const [isMoodLoading, setIsMoodLoading] = useState(false);
  const [moodError, setMoodError] = useState(null);
  
  const [customApiKey, setCustomApiKey] = useState(() => {
    return localStorage.getItem("custom_gemini_api_key") || "";
  });
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  const activeApiKey = import.meta.env.VITE_GEMINI_API_KEY || customApiKey;

  useEffect(() => {
    if (activeTab !== "all" || isSearchActive) return;

    const handleScroll = () => {
      const isAtBottom =
        window.innerHeight + document.documentElement.scrollTop >=
        document.documentElement.offsetHeight - 400;

      if (isAtBottom && !loadingMore) {
        setLoadingMore(true);
      }
    };

    let isWaiting = false;
    const throttledScroll = () => {
      if (isWaiting) return;
      handleScroll();
      isWaiting = true;
      setTimeout(() => {
        isWaiting = false;
      }, 200);
    };

    window.addEventListener("scroll", throttledScroll);

    return () => window.removeEventListener("scroll", throttledScroll);
  }, [loadingMore, activeTab, isSearchActive]);

  useEffect(() => {
    if (!loadingMore) return;

    const fetchNextPage = async () => {
      try {
        const nextPage = pageNo + 1;
        console.log("Fetching page:", nextPage);

        const nextpgdata = await apiData(nextPage);

        if (nextpgdata && nextpgdata.length > 0) {
          setPopularMovies((prev) => {
            const existingIds = new Set(prev.map((movie) => movie.id));
            const uniqueNewMovies = nextpgdata.filter(
              (movie) => !existingIds.has(movie.id),
            );
            return [...prev, ...uniqueNewMovies];
          });

          setpageNo(nextPage);
        }
      } catch (error) {
        console.error("Error loading next page:", error);
      } finally {
        setLoadingMore(false);
      }
    };

    fetchNextPage();
  }, [loadingMore]);

  useEffect(() => {
    const handlePopularMovie = async () => {
      try {
        const data = await apiData(1);
        setPopularMovies(data || []);
      } catch (error) {
        console.error("Error loading movies:", error);
      } finally {
        setLoading(false);
      }
    };
    handlePopularMovie();
  }, []);

  const toggleFavorite = (movie) => {
    if (!movie) return;
    setFavorites((prevFavorites) => {
      const isFav = prevFavorites.some((fav) => fav.id === movie.id);
      let updatedFavorites;
      if (isFav) {
        updatedFavorites = prevFavorites.filter((fav) => fav.id !== movie.id);
      } else {
        updatedFavorites = [...prevFavorites, movie];
      }
      localStorage.setItem("favorites", JSON.stringify(updatedFavorites));
      return updatedFavorites;
    });
  };

  const isMovieFavorite = (movieId) => {
    return favorites.some((fav) => fav.id === movieId);
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setIsSearchActive(false);
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    setIsSearchActive(true);
    setActiveTab("all");
    try {
      const results = await searchMovie(searchQuery.trim());
      setSearchResults(results || []);
    } catch (error) {
      console.error("Error searching movie:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (!query.trim()) {
      setIsSearchActive(false);
      setSearchResults([]);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setIsSearchActive(false);
    setSearchResults([]);
  };

  const handleSaveApiKey = (key) => {
    setCustomApiKey(key);
    localStorage.setItem("custom_gemini_api_key", key);
    setShowApiKeyInput(false);
  };

  const handleMoodSubmit = async (e, directMood = null) => {
    if (e) e.preventDefault();
    const queryMood = directMood || moodInput;
    if (!queryMood.trim()) return;

    if (!activeApiKey) {
      setMoodError("Please enter a Gemini API Key to use this feature.");
      setShowApiKeyInput(true);
      return;
    }

    setIsMoodLoading(true);
    setMoodError(null);
    setMoodMovies([]);

    try {
      const recommendations = await recommendMoviesByMood(queryMood.trim(), activeApiKey);
      
      const fetchedMovies = [];
      for (const rec of recommendations) {
        try {
          const tmdbResults = await searchMovie(rec.title);
          if (tmdbResults && tmdbResults.length > 0) {
            const bestMatch = tmdbResults[0];
            bestMatch.geminiReason = rec.reason;
            fetchedMovies.push(bestMatch);
          } else {
            const fallbackId = `fallback-${rec.title.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
            fetchedMovies.push({
              id: fallbackId,
              title: rec.title,
              overview: "This movie recommendation was generated by Gemini. Details could not be retrieved from TMDB.",
              geminiReason: rec.reason,
              vote_average: 0.0,
              vote_count: 0,
              release_date: "",
              original_language: "en"
            });
          }
        } catch (tmdbErr) {
          console.error(`Error searching details for ${rec.title}:`, tmdbErr);
        }
      }

      setMoodMovies(fetchedMovies);
    } catch (err) {
      console.error("Mood recommendation error:", err);
      setMoodError(err.message || "An error occurred while fetching recommendations. Please verify your API key and try again.");
    } finally {
      setIsMoodLoading(false);
    }
  };

  const displayedMovies = isSearchActive
    ? searchResults
    : activeTab === "all"
    ? popularMovies
    : activeTab === "favorites"
    ? favorites
    : moodMovies;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 px-4 py-8 sm:px-6 lg:px-8 selection:bg-amber-500/30 selection:text-amber-200">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 border-b border-zinc-900 pb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 bg-clip-text text-transparent">
              CineSphere
            </h1>
            <p className="mt-2 text-sm text-zinc-400 font-medium">
              Explore trending motion pictures and curations.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md w-full relative">
            <div className="relative">
              <input
                type="text"
                placeholder="Search movies..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full bg-zinc-900/60 text-zinc-100 placeholder-zinc-500 text-sm rounded-xl pl-10 pr-10 py-2.5 border border-zinc-800/80 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 focus:outline-none transition-all duration-200"
              />
              <button
                type="submit"
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 hover:text-amber-500 transition-colors cursor-pointer"
                title="Search"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="2.5"
                  stroke="currentColor"
                  className="w-4 h-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                  title="Clear search"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2.5"
                    stroke="currentColor"
                    className="w-4 h-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          </form>

          <div className="flex bg-zinc-900/80 border border-zinc-800 p-1 rounded-xl shadow-inner self-start">
            <button
              onClick={() => {
                setActiveTab("all");
                setIsSearchActive(false);
                setSearchQuery("");
                setSearchResults([]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 focus:outline-none cursor-pointer ${
                activeTab === "all" && !isSearchActive
                  ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                />
              </svg>
              Discover
            </button>

            <button
              onClick={() => {
                setActiveTab("favorites");
                setIsSearchActive(false);
                setSearchQuery("");
                setSearchResults([]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 focus:outline-none cursor-pointer ${
                activeTab === "favorites"
                  ? "bg-red-500 text-zinc-50 shadow-md shadow-red-500/10"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 24 24"
                className="w-4 h-4 text-red-500"
              >
                <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
              </svg>
              My Favorites
              {favorites.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-zinc-950 text-red-400 rounded-md text-[10px] font-black border border-red-500/20">
                  {favorites.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("mood");
                setIsSearchActive(false);
                setSearchQuery("");
                setSearchResults([]);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 focus:outline-none cursor-pointer ${
                activeTab === "mood"
                  ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
                stroke="currentColor"
                className="w-4 h-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.813 15.904L9 21l8.913-6.111L21 9l-8.913 6.111L9 15.904z"
                />
              </svg>
              AI Mood Matcher
            </button>
          </div>
        </div>

        {activeTab === "mood" && !loading && !isSearching && (
          <div className="mb-10 p-6 sm:p-8 bg-zinc-900/40 border border-zinc-900 rounded-3xl relative overflow-hidden shadow-xl">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full filter blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-600/10 rounded-full filter blur-3xl pointer-events-none"></div>

            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-zinc-100 flex items-center gap-2">
                    <span className="text-amber-500">🎭</span> AI Mood Matcher
                  </h2>
                  <p className="text-sm text-zinc-400 mt-1">
                    Describe your mood, feelings, or the specific vibe you're in the mood for, and Gemini will curate the perfect movie selection.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                  className="px-3 py-1.5 bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 rounded-lg flex items-center gap-1.5 transition cursor-pointer self-start sm:self-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12a7.5 7.5 0 0015 0m-15 0a7.5 7.5 0 1115 0m-15 0H3m16.5 0H21m-1.5 0H12m-8.457 3.077l1.41-.513m14.095-5.13l1.41-.513M5.106 17.785l1.15-.827m11.379-8.16l1.15-.827M8.14 21.27l.707-1.03m10.274-14.99l.707-1.03M12 3v1.5m0 15V21m-3.077-16.5l.513 1.41m5.13 14.095l.513 1.41M17.785 5.106l-.827 1.15m-8.16 11.379l-.827 1.15M21.27 8.14l-1.03.707m-14.99 10.274l-1.03.707" />
                  </svg>
                  {activeApiKey ? "API Key Configured" : "Configure API Key"}
                </button>
              </div>

              {(showApiKeyInput || !activeApiKey) && (
                <div className="mb-6 p-4 bg-zinc-950/80 border border-zinc-800/80 rounded-2xl">
                  <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
                    Gemini API Configuration
                  </h3>
                  <p className="text-xs text-zinc-500 mb-3 leading-relaxed">
                    A Gemini API Key is required. You can set it as <code className="text-amber-400 font-mono">VITE_GEMINI_API_KEY</code> in your <code className="font-mono">.env</code> file, or enter it below (saved to browser memory). Get a free key at <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">Google AI Studio</a>.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      placeholder="Paste your Gemini API Key here..."
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      className="flex-1 bg-zinc-900 text-zinc-100 placeholder-zinc-600 text-xs rounded-xl px-4 py-2.5 border border-zinc-800 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 focus:outline-none transition"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveApiKey(customApiKey)}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 text-xs font-bold rounded-xl transition cursor-pointer"
                      >
                        Save Key
                      </button>
                      {customApiKey && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomApiKey("");
                            localStorage.removeItem("custom_gemini_api_key");
                          }}
                          className="px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 rounded-xl transition cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleMoodSubmit} className="flex flex-col gap-4">
                <div className="relative">
                  <textarea
                    rows="2"
                    placeholder="Tell me how you are feeling, or what kind of vibe you're in the mood for (e.g., 'I want a relaxing, nostalgic film with great music', 'I'm feeling down and need an inspiring true story', 'looking for a dark, mind-bending mystery with a crazy twist')..."
                    value={moodInput}
                    onChange={(e) => setMoodInput(e.target.value)}
                    className="w-full bg-zinc-950/60 text-zinc-100 placeholder-zinc-500 text-sm rounded-2xl px-4 py-3 border border-zinc-800/80 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/50 focus:outline-none transition duration-200 resize-none"
                  ></textarea>
                </div>

                <div>
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
                    Or select a preset vibe:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { emoji: "😊", label: "Joyful & Heartwarming", prompt: "I am happy and want a heartwarming, feel-good movie that makes me smile" },
                      { emoji: "🍿", label: "Mind-Bending Sci-Fi", prompt: "I'm in the mood for a mind-bending, intelligent sci-fi thriller with huge twists" },
                      { emoji: "😱", label: "Intense Thriller", prompt: "I want an intense, fast-paced action thriller or suspenseful mystery" },
                      { emoji: "😢", label: "Emotional Drama", prompt: "I'm feeling emotional and want a deep, moving drama or tearjerker" },
                      { emoji: "😂", label: "Hilarious Comedy", prompt: "I want a hilarious, lighthearted comedy to laugh and relax" },
                      { emoji: "❤️", label: "Sweet Romance", prompt: "I want a charming, cozy romantic movie or cute rom-com" },
                    ].map((vibe) => (
                      <button
                        key={vibe.label}
                        type="button"
                        onClick={(e) => {
                          setMoodInput(vibe.prompt);
                          handleMoodSubmit(e, vibe.prompt);
                        }}
                        className="px-3 py-1.5 bg-zinc-950/50 hover:bg-zinc-900 border border-zinc-800/60 hover:border-zinc-700/80 text-xs text-zinc-300 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{vibe.emoji}</span>
                        <span>{vibe.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {moodError && (
                  <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-400 mt-2 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4 shrink-0">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                    </svg>
                    <span>{moodError}</span>
                  </div>
                )}

                <div className="flex justify-end mt-2">
                  <button
                    type="submit"
                    disabled={isMoodLoading || !moodInput.trim()}
                    className={`px-6 py-3 bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-zinc-950 font-black rounded-xl text-sm transition-all duration-200 shadow-md shadow-amber-500/10 flex items-center gap-2 cursor-pointer ${
                      (isMoodLoading || !moodInput.trim()) ? "opacity-50 cursor-not-allowed" : "active:scale-95"
                    }`}
                  >
                    {isMoodLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin"></div>
                        <span>Curating Recommendations...</span>
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l8.913-6.111L21 9l-8.913 6.111L9 15.904z" />
                        </svg>
                        <span>Match My Mood</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading || isSearching || isMoodLoading ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-zinc-400 text-sm font-medium animate-pulse">
              {isSearching 
                ? `Searching for "${searchQuery}"...` 
                : isMoodLoading 
                ? "Gemini is dreaming up the perfect film selection for you..." 
                : "Retrieving cinematic library..."}
            </p>
          </div>
        ) : (
          <>
            {displayedMovies && displayedMovies.length > 0 ? (
              <div className="grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-x-8">
                {displayedMovies.map((movie) => {
                  const isFav = isMovieFavorite(movie.id);
                  return (
                    <div
                      key={movie.id}
                      onClick={() => setSelectedMovie(movie)}
                      className="group flex flex-col bg-zinc-900/40 border border-zinc-900 hover:border-zinc-800 rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl hover:shadow-amber-500/5 transition-all duration-300 hover:-translate-y-2 cursor-pointer"
                    >
                      <div className="aspect-w-2 aspect-h-3 w-full bg-zinc-950 relative overflow-hidden">
                        {movie.poster_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                            alt={movie.title}
                            className="w-full h-[400px] object-cover object-center transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-[400px] flex items-center justify-center text-zinc-500 bg-zinc-900/80 font-medium text-sm">
                            No Poster Available
                          </div>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(movie);
                          }}
                          className="absolute top-3.5 left-3.5 p-2 bg-zinc-950/70 hover:bg-zinc-900/90 border border-zinc-800/80 backdrop-blur-md rounded-xl transition-all duration-200 hover:scale-105 active:scale-95 group/fav focus:outline-none cursor-pointer z-10"
                          title={
                            isFav ? "Remove from favorites" : "Add to favorites"
                          }
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill={isFav ? "currentColor" : "none"}
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                            stroke="currentColor"
                            className={`w-5 h-5 transition-transform duration-300 ${
                              isFav
                                ? "text-red-500 scale-110 filter drop-shadow-[0_0_4px_rgba(239,68,68,0.4)]"
                                : "text-zinc-300 group-hover/fav:text-red-400"
                            }`}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                            />
                          </svg>
                        </button>

                        <div className="absolute top-3.5 right-3.5 bg-zinc-950/70 border border-zinc-800/80 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center gap-1 shadow-md">
                          <span className="text-amber-400 font-bold text-sm">
                            ★
                          </span>
                          <span className="text-xs font-bold text-zinc-100">
                            {movie.vote_average?.toFixed(1) || "N/A"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-5 bg-gradient-to-b from-transparent to-zinc-950/40">
                        <div className="flex-1">
                          <h2 className="text-lg font-extrabold text-zinc-100 line-clamp-1 group-hover:text-amber-400 transition-colors duration-200">
                            {movie.title}
                          </h2>
                          <div className="flex items-center gap-2 mt-1 mb-3 text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                            <span>
                              {movie.release_date
                                ? movie.release_date.split("-")[0]
                                : "Unknown Year"}
                            </span>
                            <span>•</span>
                            <span>{movie.original_language}</span>
                          </div>

                          <p className="text-sm text-zinc-400 line-clamp-3 leading-relaxed">
                            {movie.overview ||
                              "No overview available for this movie."}
                          </p>

                          {movie.geminiReason && (
                            <div className="mt-3.5 p-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-200 leading-relaxed shadow-sm">
                              <span className="font-extrabold text-amber-400 block mb-1 uppercase tracking-wider text-[10px]">
                                ✨ Why it matches your mood:
                              </span>
                              "{movie.geminiReason}"
                            </div>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-zinc-900/80 flex items-center justify-between text-xs text-zinc-500 font-semibold">
                          <span>
                            {movie.vote_count?.toLocaleString() || 0} votes
                          </span>
                          <span className="text-amber-500 flex items-center gap-1 group-hover:text-amber-400 transition-colors">
                            View Details{" "}
                            <span className="transform group-hover:translate-x-1 transition-transform">
                              →
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-24 bg-zinc-900/10 border border-dashed border-zinc-800 rounded-3xl">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  className="mx-auto h-12 w-12 text-zinc-600 mb-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                  />
                </svg>
                <h3 className="text-base font-semibold text-zinc-300">
                  {isSearchActive
                    ? `No results found for "${searchQuery}"`
                    : activeTab === "favorites"
                    ? "No favorites yet"
                    : activeTab === "mood"
                    ? "Tell me how you are feeling!"
                    : "No movies found"}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-500 max-w-sm mx-auto leading-relaxed">
                  {isSearchActive
                    ? "Try checking your spelling or search for another movie title."
                    : activeTab === "favorites"
                    ? "Click the heart icon on any movie in the Discover tab to build your library!"
                    : activeTab === "mood"
                    ? "Type your current feelings or desired movie vibe in the box above or select one of the quick presets to get personalized film recommendations instantly!"
                    : "No cinematic productions available in our collection at this time."}
                </p>
                {(activeTab === "favorites" || isSearchActive || activeTab === "mood") && (
                  <button
                    onClick={() => {
                      setActiveTab("all");
                      setIsSearchActive(false);
                      setSearchQuery("");
                      setSearchResults([]);
                    }}
                    className="mt-6 px-4.5 py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-sm transition-all shadow-md shadow-amber-500/15 cursor-pointer"
                  >
                    {isSearchActive ? "Clear Search" : activeTab === "mood" ? "Go Back to Discover" : "Go Discover Movies"}
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {selectedMovie && (
          <MoviePreview
            movie={selectedMovie}
            onClose={() => setSelectedMovie(null)}
            isFavorite={isMovieFavorite(selectedMovie.id)}
            onToggleFavorite={toggleFavorite}
          />
        )}
      </div>
    </div>
  );
};

export default Home;
