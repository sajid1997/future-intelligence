const { GoogleGenAI } = require("@google/genai");

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  return new GoogleGenAI({ apiKey });
}

async function askAI(prompt) {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new Error("A non-empty prompt is required");
  }

  const ai = getAIClient();
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.6-flash",
    contents: prompt.trim(),
  });

  const answer = response.text;
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("The AI provider returned an empty response");
  }

  return answer.trim();
}

async function generateForecast(question) {
  const prompt = `
You are an AI forecasting assistant. Provide a cautious, evidence-aware forecast.
Do not present speculation as fact. If the question lacks enough context,
state the uncertainty clearly in the prediction.

Question:
${question}

Return ONLY valid JSON in exactly this format:
{
  "prediction": "A concise forecast statement",
  "probability": 0,
  "confidence": "Low",
  "time_horizon": "1-3 years"
}

Rules:
- probability must be a number from 0 to 100
- confidence must be exactly "Low", "Medium", or "High"
- time_horizon must be a concise string
- do not include markdown or text outside the JSON
`;

  const response = await askAI(prompt);
  const cleaned = response
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();

  let forecast;
  try {
    forecast = JSON.parse(cleaned);
  } catch {
    throw new Error("The AI provider returned invalid forecast JSON");
  }

  const probability = Number(forecast.probability);
  const validConfidence = ["Low", "Medium", "High"].includes(forecast.confidence);

  if (
    typeof forecast.prediction !== "string" ||
    !forecast.prediction.trim() ||
    !Number.isFinite(probability) ||
    probability < 0 ||
    probability > 100 ||
    !validConfidence ||
    typeof forecast.time_horizon !== "string" ||
    !forecast.time_horizon.trim()
  ) {
    throw new Error("The AI provider returned a forecast with an invalid structure");
  }

  return {
    prediction: forecast.prediction.trim(),
    probability,
    confidence: forecast.confidence,
    time_horizon: forecast.time_horizon.trim(),
  };
}

module.exports = {
  askAI,
  generateForecast,
};
