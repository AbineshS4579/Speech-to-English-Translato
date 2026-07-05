import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Setup Gemini SDK
  const apiKey = process.env.GEMINI_API_KEY;
  
  // Lazy init and robust check
  const getGeminiClient = () => {
    if (!apiKey) {
      console.warn("GEMINI_API_KEY environment variable is not defined.");
    }
    return new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  const ai = getGeminiClient();

  // API endpoint for translation and linguistic refinement
  app.post("/api/translate", async (req, res) => {
    try {
      const { text, userSelectedLanguage } = req.body;
      if (!text || text.trim() === "") {
        return res.status(400).json({ error: "No text provided for translation" });
      }

      if (!apiKey) {
        // Return a elegant fallback when no API key is present
        return res.json({
          detectedLanguage: userSelectedLanguage && userSelectedLanguage !== "auto" ? userSelectedLanguage : "Auto-Detected",
          languageCode: "auto",
          englishTranslation: `[Simulation Mode] Transcribed text: "${text}"`,
          grammarImprovements: "To experience full AI translation and grammar feedback, please configure GEMINI_API_KEY in the Secrets panel.",
          confidence: 0.9
        });
      }

      const prompt = `Translate this spoken phrase into natural, elegant, fluent English.
The user speaks: "${userSelectedLanguage || 'Auto-detect'}".
Phrase: "${text}"

If the phrase is already in English, refine its grammar or vocabulary to sound even more polished and professional, and note it in grammarImprovements.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a world-class real-time speech translator. Your goal is to translate any input spoken language into highly natural, modern, native-sounding English. You must detect the language, specify its full name and ISO-639-1 code, correct punctuation/grammar, and provide a 1-sentence helpful cultural insight or grammar enhancement note. Be accurate and direct.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { 
                type: Type.STRING,
                description: "Name of the detected language (e.g., 'Spanish', 'Japanese', 'French')." 
              },
              languageCode: { 
                type: Type.STRING,
                description: "ISO 639-1 language code (e.g., 'es', 'ja', 'fr')." 
              },
              englishTranslation: { 
                type: Type.STRING,
                description: "The high-quality, fluent English translation." 
              },
              grammarImprovements: { 
                type: Type.STRING,
                description: "A constructive, 1-sentence note about grammar improvements, cultural context, or colloquial alternatives." 
              },
              confidence: { 
                type: Type.NUMBER,
                description: "Confidence level of translation quality (0.0 to 1.0)." 
              }
            },
            required: ["detectedLanguage", "languageCode", "englishTranslation", "grammarImprovements", "confidence"]
          }
        }
      });

      const resultText = response.text;
      if (!resultText) {
        throw new Error("No text response received from Gemini API");
      }

      const parsedResult = JSON.parse(resultText.trim());
      res.json(parsedResult);
    } catch (error: any) {
      console.error("Translation API error:", error);
      res.status(500).json({ 
        error: "Translation failed", 
        details: error.message 
      });
    }
  });

  // Vite Integration based on environment
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
