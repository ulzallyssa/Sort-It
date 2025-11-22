import { GoogleGenAI, Type } from "@google/genai";

// Helper to safely get the AI client instance
// This prevents the app from crashing on load if the API key is missing
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper to clean JSON string from potential Markdown code blocks or extra text
const cleanJsonString = (str: string) => {
  if (!str) return "{}";
  
  // First, try to remove markdown code blocks wrappers
  let cleaned = str.replace(/```json\s*/g, "").replace(/```\s*/g, "");

  // Find the first '{' and the last '}' to extract the JSON object
  const firstOpen = cleaned.indexOf('{');
  const lastClose = cleaned.lastIndexOf('}');
  
  if (firstOpen !== -1 && lastClose !== -1) {
    return cleaned.substring(firstOpen, lastClose + 1);
  }
  
  return cleaned;
};

/**
 * Analyzes a meal description or image to estimate macros.
 */
export const analyzeMeal = async (description: string, imageBase64?: string) => {
  try {
    const ai = getAiClient();
    const modelId = 'gemini-2.5-flash';
    
    const parts: any[] = [];
    
    if (imageBase64) {
      // Strip header if present (data:image/jpeg;base64,)
      const data = imageBase64.split(',')[1] || imageBase64;
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: data
        }
      });
    }
    
    parts.push({
      text: `Estimate the nutrition facts for this meal: "${description}". Return JSON with keys: calories (number), protein (number in grams), carbs (number in grams), fats (number in grams). Keep estimates realistic.`
    });

    const response = await ai.models.generateContent({
      model: modelId,
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            calories: { type: Type.NUMBER },
            protein: { type: Type.NUMBER },
            carbs: { type: Type.NUMBER },
            fats: { type: Type.NUMBER }
          },
          required: ["calories", "protein", "carbs", "fats"]
        }
      }
    });

    return JSON.parse(cleanJsonString(response.text || "{}"));
  } catch (error) {
    console.error("Gemini Meal Analysis Error:", error);
    // Fallback or rethrow
    return null;
  }
};

/**
 * Generates actionable steps for a user goal with a deadline.
 */
export const generateGoalPlan = async (goal: string, deadline: string, lang: 'en' | 'de' = 'en') => {
  try {
    const ai = getAiClient();
    const todayStr = new Date().toISOString().split('T')[0];

    const systemInstruction = "You are an experienced productivity coach. Your task is to break goals down into concrete steps and schedule them up to the deadline. You must provide titles in both English and German.";

    const prompt = lang === 'de' 
      ? `Ich habe ein Ziel: "${goal}". Heute ist ${todayStr}. Die Deadline ist: ${deadline}. Erstelle einen detaillierten Plan mit ausreichend vielen Schritten, die über den gesamten Zeitraum bis zur Deadline verteilt sind. Gib ein JSON-Objekt mit einem 'steps'-Array zurück. Jeder Schritt benötigt 'title_en' (Englisch), 'title_de' (Deutsch) und 'daysFromNow' (Integer, Tage von heute).`
      : `I have a goal: "${goal}". Today is ${todayStr}. The deadline is: ${deadline}. Create a detailed plan with enough steps distributed across the entire period until the deadline. Return a JSON object with a 'steps' array. Each step needs 'title_en' (English), 'title_de' (German), and 'daysFromNow' (Integer, days from today).`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title_en: { 
                    type: Type.STRING, 
                    description: "The title of the task in English" 
                  },
                  title_de: { 
                    type: Type.STRING, 
                    description: "The title of the task in German" 
                  },
                  daysFromNow: {
                    type: Type.INTEGER,
                    description: "Days from today to schedule this task."
                  }
                },
                required: ["title_en", "title_de", "daysFromNow"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return { steps: [] };
    
    return JSON.parse(cleanJsonString(text));
  } catch (error) {
    console.error("Gemini Goal Plan Error:", error);
    return { steps: [] };
  }
};

/**
 * Suggests workout progression based on history.
 */
export const suggestProgression = async (lastWorkout: string) => {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `My last workout was: ${lastWorkout}. Suggest a specific progression for next time (e.g. weight increase or rep change). Keep it short (1 sentence).`
    });
    return response.text;
  } catch (e) {
    return "Great job! Try adding 2.5kg next time.";
  }
};