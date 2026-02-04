import { GoogleGenAI, Modality } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

// Configure the AI client with optional custom baseURL and authorization
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
  httpOptions: {
    // Support custom base URL from environment variable
    baseUrl: process.env.GEMINI_BASE_URL,
    // Support custom authorization header
    headers: process.env.GEMINI_AUTH_TOKEN
      ? {
          Authorization: `Bearer ${process.env.GEMINI_AUTH_TOKEN}`,
        }
      : undefined,
  },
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
        r2Url?: string;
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

    // Upload images to R2 if configured
    if (result.images.length > 0) {
      const accountId = process.env.CF_ACCOUNT_ID;
      const apiToken = process.env.CF_API_TOKEN;
      const bucketName = process.env.CF_BUCKET_NAME || "assets";
      const publicDomain = process.env.CF_PUBLIC_DOMAIN || "assets.nazha.co";

      if (accountId && apiToken) {
        // Upload each image to R2 directly
        for (const image of result.images) {
          try {
            // Generate UUID filename
            const uuid = randomUUID();
            const extension = image.mimeType.split("/")[1] || "png";
            const fileName = `${uuid}.${extension}`;
            const key = `web-banana/${fileName}`;

            // Convert base64 to buffer
            const buffer = Buffer.from(image.data, "base64");

            // Upload to Cloudflare R2
            const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucketName}/objects/${key}`;

            const uploadResponse = await fetch(uploadUrl, {
              method: "PUT",
              body: buffer,
              headers: {
                Authorization: `Bearer ${apiToken}`,
                "Content-Type": image.mimeType,
              },
            });

            if (uploadResponse.ok) {
              const uploadData = await uploadResponse.json();
              if (uploadData.success) {
                image.r2Url = `https://${publicDomain}/${key}`;
              }
            }
          } catch (error) {
            console.error("Failed to upload image to R2:", error);
            // Continue without R2 URL if upload fails
          }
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
