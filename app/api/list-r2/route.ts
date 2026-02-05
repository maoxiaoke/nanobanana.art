import { NextRequest, NextResponse } from "next/server";

export interface R2Object {
  key: string;
  url: string;
  size: number;
  uploaded: string;
}

export interface ListR2Response {
  success: boolean;
  objects?: R2Object[];
  error?: string;
}

export async function GET(request: NextRequest) {
  try {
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

    // Get prefix from query params (default to web-banana)
    const { searchParams } = new URL(request.url);
    const prefix = searchParams.get("prefix") || "web-banana/";

    // List objects from Cloudflare R2
    const listUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucketName}/objects?prefix=${encodeURIComponent(prefix)}`;

    const response = await fetch(listUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("R2 list failed:", errorData);
      return NextResponse.json(
        {
          success: false,
          error: `List failed: ${response.statusText}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    if (data.success && data.result) {
      // Check if objects array exists
      if (!data.result.objects || !Array.isArray(data.result.objects)) {
        console.log("R2 API response:", JSON.stringify(data, null, 2));
        return NextResponse.json({
          success: true,
          objects: [], // Return empty array if no objects
        });
      }

      const objects: R2Object[] = data.result.objects.map((obj: any) => ({
        key: obj.key,
        url: `https://${publicDomain}/${obj.key}`,
        size: obj.size,
        uploaded: obj.uploaded,
      }));

      return NextResponse.json({
        success: true,
        objects: objects,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: data.errors?.[0]?.message || "List failed",
      },
      { status: 500 }
    );
  } catch (error) {
    console.error("R2 list error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "List failed",
      },
      { status: 500 }
    );
  }
}
