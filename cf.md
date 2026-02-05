ipcMain.handle(
  "cf-upload-file",
  async (
    event,
    {
      bucketName,
      fileName,
      filePath,
      fileType,
      fromPaste,
    }: {
      bucketName: string;
      fileName: string;
      filePath: string;
      fileType: string;
      fromPaste: boolean;
    }
  ) => {
    let file;

    if (fromPaste) {
      const imageData = clipboard.readImage();
      // Convert NativeImage to Buffer instead of trying to use it as a file path
      const imageBuffer = imageData.toPNG();
      file = imageBuffer;
    } else {
      file = fs.createReadStream(filePath);
    }
    const response = await _fetch<{
      key: string;
      size: number;
      etag: string;
      version: string;
      uploaded: string;
      storage_class: "Standard";
    }>(
      `https://api.cloudflare.com/client/v4/accounts/*/r2/buckets/${bucketName}/objects/${fileName}`,
      {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": fileType ?? "application/octet-stream",
        },
      }
    );
    const data = await response.json();

    try {
      if (data?.success && data?.result?.key) {
        const cover = await getCover(filePath, fileType);

        if (cover) {
          appendBucketObjects(bucketName, [
            {
              ...data?.result,
              cover: cover,
            },
          ]);
        }
      }
    } catch (error) {
      console.log("error", error);
    }

    return data;
  }
);


ipcMain.handle(
  "cf-get-bucket-objects",
  async (
    event,
    {
      bucketName,
      cursor,
      prefix,
      per_page = 1000,
      delimiter = "/",
    }: {
      bucketName: string;
      cursor: string;
      prefix?: string;
      per_page?: number;
      delimiter?: string;
    }
  ) => {
    const qs = qsStringify({
      cursor,
      prefix,
      per_page,
      delimiter,
    });
    const response = await _fetch(
      `https://api.cloudflare.com/client/v4/accounts/*/r2/buckets/${bucketName}/objects${
        qs ? `?${qs}` : ""
      }`,
      {
        method: "GET",
      }
    );
    const data = await response.json();
    try {
      if (data?.result) {
        appendBucketObjects(bucketName, data?.result ?? []);
      }
      if (data?.result_info) {
        appendBucketDelimiters(
          bucketName,
          (data?.result_info?.delimited ?? []).map((delimiter) => ({
            key: delimiter,
          }))
        );
      }

      const delimiterFromPrefix =
        prefix?.split("/")?.slice(0, -1).join("/") + "/";

      if (delimiterFromPrefix !== "/") {
        const findTheFirstImageOfThisFolder = data?.result?.find((object) =>
          object.http_metadata?.contentType?.startsWith("image/")
        );
        const publicDomain = getBucketPublicDomain(bucketName);
        if (findTheFirstImageOfThisFolder) {
          const cover = `${publicDomain}/${findTheFirstImageOfThisFolder.key}`;
          appendBucketDelimiters(bucketName, [
            {
              key: delimiterFromPrefix,
              coverImage: cover,
            },
          ]);
        }
      }
    } catch (error) {
      console.log("error", error);
      // do nothing...
    }

    return data;
  }
);

bucketName 默认为 assets，custom Domain 为 assets.nazha.co
