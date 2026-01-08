import { GoogleGenAI, Modality } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

export interface GenerateRequest {
  prompt: string;
  // Optional: previous images for conversation/editing
  images?: Array<{
    data: string; // base64 encoded
    mimeType: string;
  }>;
  // Optional: generation config
  config?: {
    aspectRatio?: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
    resolution?: "1K" | "2K" | "4K";
    negativePrompt?: string;
  };
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json();
    const { prompt, images, config } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    // Build the contents array for the request
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contents: any[] = [];

    // If there are previous images (conversation mode), add them
    if (images && images.length > 0) {
      for (const img of images) {
        contents.push({
          inlineData: {
            data: img.data,
            mimeType: img.mimeType,
          },
        });
      }
    }

    // Add the text prompt, incorporating negative prompt if provided
    let fullPrompt = prompt;
    if (config?.negativePrompt) {
      fullPrompt = `${prompt}. Please avoid: ${config.negativePrompt}`;
    }
    contents.push({ text: fullPrompt });

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-image-preview",
      contents: contents,
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
        imageConfig: {
          aspectRatio: config?.aspectRatio || "1:1",
          imageSize: config?.resolution || "1K",
        },
      },
    });

    // Extract generated images and text from the response
    const result: {
      text?: string;
      images: Array<{
        data: string;
        mimeType: string;
      }>;
    } = {
      images: [],
    };

    // Process the response parts
    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          result.text = (result.text || "") + part.text;
        }
        if (part.inlineData) {
          result.images.push({
            data: part.inlineData.data || "",
            mimeType: part.inlineData.mimeType || "image/png",
          });
        }
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Generation failed" },
      { status: 500 },
    );
  }
}
