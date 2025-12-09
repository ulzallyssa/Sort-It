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
  
  // Also handle array responses
  const firstOpenArr = cleaned.indexOf('[');
  const lastCloseArr = cleaned.lastIndexOf(']');

  if (firstOpenArr !== -1 && lastCloseArr !== -1 && (firstOpen === -1 || firstOpenArr < firstOpen)) {
      return cleaned.substring(firstOpenArr, lastCloseArr + 1);
  }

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
    
    // Fix: Use local date for "today" to avoid timezone issues where UTC is tomorrow
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    const languageName = lang === 'de' ? 'German' : 'English';

    const systemInstruction = `You are a goal-planning AI. 
Your job is to generate a list of actionable steps that lead from the current date (${todayStr}) to the user’s deadline (${deadline}).

IMPORTANT RULES:
1. Return ONLY valid JSON.
2. The JSON must match this structure exactly:
{
  "steps": [
    {
      "date": "YYYY-MM-DD",
      "title": "Action title in ${languageName}"
    }
  ]
}
3. "steps" must be an array of objects.
4. Each "date" must be in YYYY-MM-DD format.
5. Dates should be inclusive, starting from ${todayStr} up to ${deadline}.
6. "title" should be short and actionable.
7. The "steps" array MUST contain at least one step. If the timeline is short or the deadline is today, generate a single step for today.
8. Do not include markdown formatting like \`\`\`json.`;

    const prompt = `Goal: "${goal}". Start Date: ${todayStr}. Deadline: ${deadline}. Generate a step-by-step plan.`;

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
                  date: { type: Type.STRING, description: "YYYY-MM-DD" },
                  title: { 
                    type: Type.STRING, 
                    description: "The title of the task" 
                  }
                },
                required: ["date", "title"]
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

/**
 * Generates a weekly meal prep plan.
 */
export const generateMealPlan = async (preferences: string, startDate: string, lang: 'en' | 'de' = 'en') => {
  try {
    const ai = getAiClient();
    const languageName = lang === 'de' ? 'German' : 'English';

    const systemInstruction = `You are a meal prep expert.
Generate a meal prep plan for the next 7 days starting from ${startDate}.
The user's preferences are: "${preferences || 'Healthy and balanced'}".
Return a JSON array of objects.
Each object must have:
- dayOffset (integer 0-6)
- plan (string, concise summary of the meal prep for that day, in ${languageName})

Structure:
[
  { "dayOffset": 0, "plan": "..." },
  ...
]
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: "Generate 7 day meal prep plan.",
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              dayOffset: { type: Type.INTEGER },
              plan: { type: Type.STRING }
            },
            required: ["dayOffset", "plan"]
          }
        }
      }
    });

    return JSON.parse(cleanJsonString(response.text || "[]"));
  } catch (error) {
    console.error("Gemini Meal Plan Error:", error);
    return [];
  }
};