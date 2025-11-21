import { GoogleGenAI, Type } from "@google/genai";
import { CarConfig, CarBrand, WeaponType } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key not found");
  return new GoogleGenAI({ apiKey });
};

export const generateRandomCarConfig = async (): Promise<CarConfig> => {
  const ai = getClient();
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: "Generate a random, cool, and valid car configuration for a 2D platformer game.",
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          bodyColor: { type: Type.STRING, description: "Hex color code" },
          brand: { type: Type.STRING, enum: Object.values(CarBrand) },
          weapon: { type: Type.STRING, enum: Object.values(WeaponType) },
          wheelSize: { type: Type.NUMBER, description: "Between 10 and 30" },
          wheelColor: { type: Type.STRING, description: "Hex color code" },
          hoodLength: { type: Type.NUMBER, description: "Between 10 and 50" },
          windshieldColor: { type: Type.STRING, description: "Hex color code" },
          roofHeight: { type: Type.NUMBER, description: "Between 5 and 20" },
        },
        required: ["bodyColor", "brand", "weapon", "wheelSize", "wheelColor", "hoodLength", "windshieldColor", "roofHeight"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text) as CarConfig;
};