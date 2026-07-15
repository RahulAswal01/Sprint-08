import axios from "axios";

const searchMovie = async (movieName) => {
  const options = {
    method: "GET",
    url: "https://api.themoviedb.org/3/search/movie",
    params: {
      query: movieName,
      include_adult: "false",
      language: "en-US",
      page: "1",
    },
    headers: {
      accept: "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_ACCESS_TOKEN}`,
    },
  };
  try {
    const { data } = await axios.request(options);
    return data.results;
  } catch (error) {
    console.error(error);
  }
};
export default searchMovie;
