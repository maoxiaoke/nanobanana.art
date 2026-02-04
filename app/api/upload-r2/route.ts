import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

export interface UploadR2Request {
  imageData: string; // base64 encoded
  mimeType: string;
  path?: string; // Optional path prefix, default is "/web-banana"
}

export interface UploadR2Response {
  success: boolean;
  url?: string;
  key?: string;
  error?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: UploadR2Request = await request.json();
    const { imageData, mimeType, path = "/web-banana" } = body;

    if (!imageData || !mimeType) {
      return NextResponse.json(
        { success: false, error: "Image data and mimeType are required" },
        { status: 400 }
      );
    }

    // Check required environment variables
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;
    const bucketName = process.env.CF_BUCKET_NAME || "assets";
    const publicDomain = process.env.CF_PUBLIC_DOMAIN || "assets.nazha.co";

    if (!accountId || !apiToken) {
      console.error("Missing Cloudflare credentials");
      return NextResponse.json(
        {
          success: false,
          error: "Cloudflare R2 is not configured",
        },
        { status: 500 }
      );
    }

    // Generate UUID filename
    const uuid = randomUUID();
    const extension = mimeType.split("/")[1] || "png";
    const fileName = `${uuid}.${extension}`;

    // Clean path (ensure it starts with / and ends with /)
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const fullPath = cleanPath.endsWith("/")
      ? `${cleanPath}${fileName}`
      : `${cleanPath}/${fileName}`;

    // Remove leading slash for R2 key
    const key = fullPath.startsWith("/") ? fullPath.slice(1) : fullPath;

    // Convert base64 to buffer
    const buffer = Buffer.from(imageData, "base64");

    // Upload to Cloudflare R2
    const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucketName}/objects/${key}`;

    const response = await fetch(uploadUrl, {
      method: "PUT",
      body: buffer,
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": mimeType,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("R2 upload failed:", errorData);
      return NextResponse.json(
        {
          success: false,
          error: `Upload failed: ${response.statusText}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    if (data.success) {
      const publicUrl = `https://${publicDomain}/${key}`;
      return NextResponse.json({
        success: true,
        url: publicUrl,
        key: key,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: data.errors?.[0]?.message || "Upload failed",
      },
      { status: 500 }
    );
  } catch (error) {
    console.error("R2 upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Upload failed",
      },
      { status: 500 }
    );
  }
}
