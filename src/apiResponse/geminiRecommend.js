import { GoogleGenerativeAI } from "@google/generative-ai";

export const recommendMoviesByMood = async (mood, apiKey) => {
  if (!apiKey) {
    throw new Error(
      "Gemini API Key is missing. Please configure it in .env or enter it in the input field.",
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  const model = genAI.getGenerativeModel({
    model: `${import.meta.env.VITE_MODEL_NAME}`,
    generationConfig: {
      responseMimeType: "application/json",
    },
  });

  const prompt = `
You are a movie recommendation expert. The user is describing their current mood, feelings, or the specific vibe/genre they want to watch.
User's input: "${mood}"

Suggest 5 to 7 real, well-known movies that perfectly match this mood. For each movie, provide:
1. The exact movie title (properly spelled, standard English release title, e.g., "Inception", "The Grand Budapest Hotel").
2. A short, compelling, and highly personalized explanation (1-2 sentences) of why this specific movie fits their current mood/vibe.

Your response MUST be a valid JSON array of objects with exactly the following keys:
[
  {
    "title": "Exact Movie Title",
    "reason": "Personalized reason of why it matches their mood."
  }
]
`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const recommendations = JSON.parse(responseText);

    if (!Array.isArray(recommendations)) {
      throw new Error("Response is not a JSON array.");
    }

    return recommendations;
  } catch (error) {
    console.error("Error generating recommendations from Gemini:", error);
    throw error;
  }
};
