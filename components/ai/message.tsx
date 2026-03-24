"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { Thinking } from "@/components/ui/thinking";
import { Copy, Download, Link as LinkIcon } from "lucide-react";

interface AIMessageProps {
  role: "user" | "assistant";
  content?: string;
  images?: Array<{
    data: string;
    mimeType: string;
    r2Url?: string;
  }>;
  metadata?: {
    aspectRatio?: string;
    resolution?: string;
  };
  onImageClick?: (image: { data: string; mimeType: string; r2Url?: string }) => void;
  onCopyImage?: (data: string, mimeType: string) => void;
  onDownloadImage?: (data: string, mimeType: string, index: number) => void;
  onCopyUrl?: (url: string) => void;
  className?: string;
}

const messageVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      type: "spring" as const,
      stiffness: 400,
      damping: 25
    }
  }
};

const imageVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 300,
      damping: 24
    }
  }
};

export function AIMessage({
  role,
  content,
  images,
  metadata,
  onImageClick,
  onCopyImage,
  onDownloadImage,
  onCopyUrl,
  className,
}: AIMessageProps) {
  const thinkingMatch = content?.match(/^\s*Thinking Process\s*:\s*([\s\S]*)$/i);
  const isThinking = role === "assistant" && Boolean(thinkingMatch);
  const thinkingContent = thinkingMatch?.[1]?.trim();

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={messageVariants}
      className={cn(
        "flex w-full",
        role === "user" ? "justify-end" : "justify-start",
        className
      )}
    >
      <div
        className={cn(
          "space-y-3",
          role === "user" ? "ml-auto max-w-[85%]" : images?.length ? "max-w-[92%]" : "max-w-[85%]"
        )}
      >
        {/* User uploaded images */}
        {role === "user" && images && images.some(img => img.data) && (
          <div className="flex flex-wrap gap-2 justify-end">
            {images.filter(img => img.data).map((img, idx) => (
              <img
                key={idx}
                src={`data:${img.mimeType};base64,${img.data}`}
                alt={`Uploaded ${idx + 1}`}
                className="max-w-32 max-h-32 w-auto h-auto rounded-lg object-contain"
              />
            ))}
          </div>
        )}

        {/* Message content using HextaUI Message component */}
        {content && (
          isThinking ? (
            <Thinking loading={false}>
              {thinkingContent || content}
            </Thinking>
          ) : (
            <Message role={role}>
              {content}
            </Message>
          )
        )}

        {/* Generated images */}
        {role === "assistant" && images && (
          <div className="space-y-2">
            {images.some(img => img.data || img.r2Url) ? (
              <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
                {images.filter(img => img.data || img.r2Url).map((img, idx) => (
                  <motion.div
                    key={idx}
                    initial="hidden"
                    animate="visible"
                    variants={imageVariants}
                    className="relative group"
                  >
                    <motion.img
                      src={img.data ? `data:${img.mimeType};base64,${img.data}` : img.r2Url}
                      alt={`Generated ${idx + 1}`}
                      className="rounded-xl border shadow-sm w-full cursor-pointer"
                      onClick={() => onImageClick?.(img)}
                    />
                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        size="icon"
                        variant="secondary"
                        className="size-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          onImageClick?.(img);
                        }}
                        title="Fullscreen"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-3"
                        >
                          <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                          <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                          <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                          <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                        </svg>
                      </Button>
                      {img.data && (
                        <>
                          <Button
                            size="icon"
                            variant="secondary"
                            className="size-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCopyImage?.(img.data, img.mimeType);
                            }}
                            title="Copy to clipboard"
                          >
                            <Copy className="size-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="secondary"
                            className="size-8"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDownloadImage?.(img.data, img.mimeType, idx);
                            }}
                            title="Download"
                          >
                            <Download className="size-3" />
                          </Button>
                        </>
                      )}
                      {img.r2Url && (
                        <Button
                          size="icon"
                          variant="secondary"
                          className="size-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCopyUrl?.(img.r2Url!);
                          }}
                          title="Copy public link"
                        >
                          <LinkIcon className="size-3" />
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic p-4 bg-muted/50 rounded-xl border border-dashed">
                Image from previous session (not persisted)
              </div>
            )}
            {(metadata || images?.some(img => img.r2Url)) && (
              <div className="text-xs text-muted-foreground/70 flex items-center gap-3">
                {metadata && (
                  <>
                    <span>{metadata.aspectRatio}</span>
                    <span>·</span>
                    <span>{metadata.resolution}</span>
                  </>
                )}
                {images?.filter(img => img.r2Url).map((img, idx) => (
                  <div key={idx} className="flex items-center gap-2 flex-1 min-w-0">
                    {metadata && <span>·</span>}
                    <LinkIcon className="size-3 shrink-0" />
                    <span className="truncate text-[10px]">
                      {img.r2Url}
                    </span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-5 shrink-0 hover:bg-muted/50"
                      onClick={() => onCopyUrl?.(img.r2Url!)}
                      title="Copy link"
                    >
                      <Copy className="size-2.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
