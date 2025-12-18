
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function stylizeImage(base64Image: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image.split(',')[1],
            mimeType: 'image/png',
          },
        },
        {
          text: 'Convert this photo into a flat, simplified, minimalist vector-style illustration with clearly defined large color regions and high contrast. Use exactly 12-16 distinct, flat colors that capture the original vibrant color essence of the photo. Do NOT make it pastel unless the original photo is pastel; preserve the original saturation and hue. Remove all gradients, shadows, and fine details. The output must be a clean digital illustration with sharp edges between color zones, perfect for a paint-by-numbers template.',
        },
      ],
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("Failed to receive stylised image from Gemini");
}
