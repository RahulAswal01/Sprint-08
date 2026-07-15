import axios from "axios";

const apiData = async (pageNo) => {
  const options = {
    method: "GET",
    url: "https://api.themoviedb.org/3/movie/popular",
    params: { language: "en-US", page: pageNo },
    headers: {
      accept: "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_ACCESS_TOKEN}`,
    },
  };
  try {
    const { data } = await axios.request(options);
    console.log(data.results);
    return data.results;
  } catch (error) {
    console.error(error.message);
  }
};
apiData(0);
export default apiData;
