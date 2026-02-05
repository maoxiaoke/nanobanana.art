import { NextRequest, NextResponse } from "next/server";

export interface DeleteR2Response {
  success: boolean;
  error?: string;
}

export async function DELETE(request: NextRequest) {
  try {
    // Check required environment variables
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;
    const bucketName = process.env.CF_BUCKET_NAME || "assets";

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

    // Get the key from the request body
    const body = await request.json();
    const { key } = body;

    if (!key) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing image key",
        },
        { status: 400 }
      );
    }

    // Delete object from Cloudflare R2
    const deleteUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucketName}/objects/${encodeURIComponent(key)}`;

    const response = await fetch(deleteUrl, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("R2 delete failed:", errorData);
      return NextResponse.json(
        {
          success: false,
          error: `Delete failed: ${response.statusText}`,
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("R2 delete error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Delete failed",
      },
      { status: 500 }
    );
  }
}
