"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster, toast } from "sonner";
import {
  Download,
  Settings2,
  Send,
  Trash2,
  Upload,
  X,
  Moon,
  Sun,
  Copy,
  Maximize2,
  RefreshCw,
  History,
  AlertCircle,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: Array<{
    data: string;
    mimeType: string;
  }>;
  metadata?: {
    aspectRatio: string;
    resolution: string;
  };
}

interface GenerationConfig {
  aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
  resolution: "1K" | "2K" | "4K";
  negativePrompt: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<{
    data: string;
    mimeType: string;
  } | null>(null);
  const [config, setConfig] = useState<GenerationConfig>({
    aspectRatio: "1:1",
    resolution: "1K",
    negativePrompt: "",
  });
  const [uploadedImages, setUploadedImages] = useState<
    Array<{ data: string; mimeType: string }>
  >([]);
  const [promptHistory, setPromptHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragCounterRef = useRef(0);

  // Load saved data from localStorage on mount
  useEffect(() => {
    try {
      // Load dark mode preference
      const savedDarkMode = localStorage.getItem("nano-banana-dark-mode");
      if (savedDarkMode !== null) {
        const isDark = savedDarkMode === "true";
        setIsDarkMode(isDark);
        if (isDark) {
          document.documentElement.classList.add("dark");
        }
      } else {
        // Fall back to system preference
        const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        setIsDarkMode(isDark);
        if (isDark) {
          document.documentElement.classList.add("dark");
        }
      }

      // Load saved config
      const savedConfig = localStorage.getItem("nano-banana-config");
      if (savedConfig) {
        setConfig(JSON.parse(savedConfig));
      }

      // Load saved prompt history
      const savedHistory = localStorage.getItem("nano-banana-history");
      if (savedHistory) {
        setPromptHistory(JSON.parse(savedHistory));
      }

      // Load saved messages (conversation)
      const savedMessages = localStorage.getItem("nano-banana-messages");
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        setMessages(parsed);
        // Set lastPrompt from the last user message if exists
        const lastUserMsg = parsed.findLast((m: Message) => m.role === "user");
        if (lastUserMsg) {
          setLastPrompt(lastUserMsg.content);
        }
      }
    } catch (error) {
      console.error("Failed to load saved data:", error);
    }
  }, []);

  // Save dark mode preference
  useEffect(() => {
    localStorage.setItem("nano-banana-dark-mode", String(isDarkMode));
  }, [isDarkMode]);

  // Save config when it changes
  useEffect(() => {
    localStorage.setItem("nano-banana-config", JSON.stringify(config));
  }, [config]);

  // Save prompt history when it changes
  useEffect(() => {
    localStorage.setItem("nano-banana-history", JSON.stringify(promptHistory));
  }, [promptHistory]);

  // Save messages when they change
  useEffect(() => {
    localStorage.setItem("nano-banana-messages", JSON.stringify(messages));
  }, [messages]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape: Close preview dialog or history dropdown
      if (e.key === "Escape") {
        if (previewImage) {
          setPreviewImage(null);
          return;
        }
        if (showHistory) {
          setShowHistory(false);
          return;
        }
      }

      // Cmd/Ctrl + K: Toggle settings
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSettings((prev) => !prev);
      }

      // Cmd/Ctrl + D: Toggle dark mode
      if ((e.metaKey || e.ctrlKey) && e.key === "d") {
        e.preventDefault();
        toggleDarkMode();
      }

      // Cmd/Ctrl + U: Open file upload
      if ((e.metaKey || e.ctrlKey) && e.key === "u") {
        e.preventDefault();
        if (!isLoading) {
          fileInputRef.current?.click();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImage, showHistory, isLoading]);

  // Toggle dark mode
  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const newValue = !prev;
      if (newValue) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return newValue;
    });
  };

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setUploadedImages((prev) => [
          ...prev,
          { data: base64, mimeType: file.type },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeUploadedImage = (index: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if (e.dataTransfer.types.includes("Files")) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setUploadedImages((prev) => [
          ...prev,
          { data: base64, mimeType: file.type },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() && uploadedImages.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: prompt,
      images: uploadedImages.length > 0 ? [...uploadedImages] : undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setLastPrompt(prompt);
    // Add to prompt history if not already present
    if (prompt.trim() && !promptHistory.includes(prompt.trim())) {
      setPromptHistory((prev) => [prompt.trim(), ...prev].slice(0, 20)); // Keep last 20 prompts
    }
    setPrompt("");
    setUploadedImages([]);
    setIsLoading(true);
    scrollToBottom();

    try {
      // Collect all previous images from conversation for context
      const allPreviousImages: Array<{ data: string; mimeType: string }> = [];

      // Add uploaded images for this message
      if (userMessage.images) {
        allPreviousImages.push(...userMessage.images);
      }

      // Add the most recent assistant image for editing context
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === "assistant" && messages[i].images?.length) {
          allPreviousImages.push(...messages[i].images!);
          break;
        }
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt,
          images: allPreviousImages.length > 0 ? allPreviousImages : undefined,
          config: {
            aspectRatio: config.aspectRatio,
            resolution: config.resolution,
            negativePrompt: config.negativePrompt || undefined,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed");
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.text || "",
        images: data.images,
        metadata: data.images?.length ? {
          aspectRatio: config.aspectRatio,
          resolution: config.resolution,
        } : undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setLastError(null);
      scrollToBottom();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to generate image";
      setLastError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const retryLastGeneration = () => {
    if (lastPrompt && !isLoading) {
      setLastError(null);
      setPrompt(lastPrompt);
      // Trigger submit after setting prompt
      setTimeout(() => {
        const form = document.querySelector("form");
        if (form) {
          form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        }
      }, 0);
    }
  };

  const downloadImage = (imageData: string, mimeType: string, index: number) => {
    const extension = mimeType.split("/")[1] || "png";
    const link = document.createElement("a");
    link.href = `data:${mimeType};base64,${imageData}`;
    link.download = `nano-banana-${Date.now()}-${index}.${extension}`;
    link.click();
  };

  const copyImageToClipboard = async (imageData: string, mimeType: string) => {
    try {
      const response = await fetch(`data:${mimeType};base64,${imageData}`);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [mimeType]: blob }),
      ]);
      toast.success("Image copied to clipboard!");
    } catch {
      toast.error("Failed to copy image. Try downloading instead.");
    }
  };

  const clearConversation = () => {
    setMessages([]);
    setUploadedImages([]);
    setLastPrompt("");
    setLastError(null);
  };

  const regenerate = async () => {
    if (!lastPrompt || isLoading) return;

    // Find the last assistant message to get the context
    const lastAssistantIndex = messages.findLastIndex(m => m.role === "assistant");

    if (lastAssistantIndex === -1) {
      // No previous generation, just regenerate with the last prompt
      setPrompt(lastPrompt);
      return;
    }

    // Remove the last assistant message
    setMessages((prev) => prev.slice(0, lastAssistantIndex));
    setIsLoading(true);
    scrollToBottom();

    try {
      // Get the context from the message before the one we're regenerating
      const previousMessages = messages.slice(0, lastAssistantIndex);
      const allPreviousImages: Array<{ data: string; mimeType: string }> = [];

      // Find the last user message's images (if any)
      const lastUserMessage = previousMessages.findLast(m => m.role === "user");
      if (lastUserMessage?.images) {
        allPreviousImages.push(...lastUserMessage.images);
      }

      // Find the last assistant image before the one we're regenerating
      for (let i = lastAssistantIndex - 1; i >= 0; i--) {
        if (messages[i].role === "assistant" && messages[i].images?.length) {
          allPreviousImages.push(...messages[i].images!);
          break;
        }
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: lastPrompt,
          images: allPreviousImages.length > 0 ? allPreviousImages : undefined,
          config: {
            aspectRatio: config.aspectRatio,
            resolution: config.resolution,
            negativePrompt: config.negativePrompt || undefined,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Regeneration failed");
      }

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: data.text || "",
        images: data.images,
        metadata: data.images?.length ? {
          aspectRatio: config.aspectRatio,
          resolution: config.resolution,
        } : undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      scrollToBottom();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to regenerate image"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-background relative"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <Toaster position="top-center" />

      {/* Drag Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="border-2 border-dashed border-primary rounded-2xl p-12 bg-background/90">
            <div className="flex flex-col items-center gap-4 text-center">
              <Upload className="size-16 text-primary" />
              <div>
                <p className="font-semibold text-lg">Drop images here</p>
                <p className="text-muted-foreground text-sm">Release to upload your images</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-[90vw] max-h-[90vh] p-2 sm:p-4" showCloseButton={true} aria-describedby={undefined}>
          <DialogTitle className="sr-only">Image Preview</DialogTitle>
          {previewImage && (
            <div className="flex flex-col items-center gap-4">
              <img
                src={`data:${previewImage.mimeType};base64,${previewImage.data}`}
                alt="Preview"
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyImageToClipboard(previewImage.data, previewImage.mimeType)}
                >
                  <Copy className="size-4 mr-2" />
                  Copy
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadImage(previewImage.data, previewImage.mimeType, 0)}
                >
                  <Download className="size-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg overflow-hidden">
              <img src="/icon.svg" alt="Nano Banana Pro" className="size-10" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Nano Banana Pro</h1>
              <p className="text-muted-foreground text-xs">
                AI Image Generation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSettings(!showSettings)}
              className={showSettings ? "bg-accent" : ""}
            >
              <Settings2 className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={clearConversation}
              disabled={messages.length === 0}
            >
              <Trash2 className="size-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto flex flex-col lg:flex-row gap-4 sm:gap-6 p-4 sm:p-6">
        {/* Settings Panel */}
        {showSettings && (
          <Card className="lg:w-80 shrink-0">
            <CardHeader>
              <CardTitle className="text-base">Generation Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Aspect Ratio */}
              <div className="space-y-2">
                <Label>Aspect Ratio</Label>
                <Select
                  value={config.aspectRatio}
                  onValueChange={(value) =>
                    setConfig((prev) => ({
                      ...prev,
                      aspectRatio: value as GenerationConfig["aspectRatio"],
                    }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1:1">1:1 (Square)</SelectItem>
                    <SelectItem value="4:3">4:3 (Landscape)</SelectItem>
                    <SelectItem value="3:4">3:4 (Portrait)</SelectItem>
                    <SelectItem value="16:9">16:9 (Wide)</SelectItem>
                    <SelectItem value="9:16">9:16 (Tall)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Resolution */}
              <div className="space-y-2">
                <Label>Resolution</Label>
                <Select
                  value={config.resolution}
                  onValueChange={(value) =>
                    setConfig((prev) => ({
                      ...prev,
                      resolution: value as GenerationConfig["resolution"],
                    }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1K">1K (Standard)</SelectItem>
                    <SelectItem value="2K">2K (High)</SelectItem>
                    <SelectItem value="4K">4K (Ultra)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Negative Prompt */}
              <div className="space-y-2">
                <Label>Negative Prompt</Label>
                <Textarea
                  placeholder="What to avoid in the image..."
                  value={config.negativePrompt}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      negativePrompt: e.target.value,
                    }))
                  }
                  className="min-h-20 resize-none"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-h-[calc(100vh-8rem)] lg:min-h-[calc(100vh-8rem)]">
          {/* Messages */}
          <ScrollArea
            ref={scrollRef}
            className="flex-1 pr-4"
            style={{ maxHeight: "calc(100vh - 14rem)" }}
          >
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[300px] sm:min-h-[400px] text-center px-4">
                <div className="flex size-20 items-center justify-center rounded-2xl bg-primary/10 mb-6 overflow-hidden">
                  <img src="/icon.svg" alt="Nano Banana Pro" className="size-14" />
                </div>
                <h2 className="font-semibold text-xl mb-2">
                  Start Creating with Nano Banana
                </h2>
                <p className="text-muted-foreground max-w-md mb-8">
                  Describe the image you want to create, or upload an image to
                  edit. You can continue the conversation to refine your
                  results.
                </p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {[
                    "A serene Japanese garden at sunset",
                    "A futuristic city in the clouds",
                    "A cozy cabin in snowy mountains",
                  ].map((suggestion) => (
                    <Button
                      key={suggestion}
                      variant="outline"
                      size="sm"
                      onClick={() => setPrompt(suggestion)}
                      className="text-xs"
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
                <div className="mt-8 text-xs text-muted-foreground/60 hidden sm:block">
                  <span className="font-medium">Shortcuts:</span>{" "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘K</kbd> Settings{" · "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘D</kbd> Dark mode{" · "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘U</kbd> Upload
                </div>
              </div>
            ) : (
              <div className="space-y-6 py-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] ${
                        message.role === "user"
                          ? "bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-3"
                          : "space-y-3"
                      }`}
                    >
                      {/* User uploaded images */}
                      {message.role === "user" && message.images && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {message.images.map((img, idx) => (
                            <img
                              key={idx}
                              src={`data:${img.mimeType};base64,${img.data}`}
                              alt={`Uploaded ${idx + 1}`}
                              className="max-w-32 rounded-lg"
                            />
                          ))}
                        </div>
                      )}

                      {/* Message content */}
                      {message.content && (
                        <p
                          className={
                            message.role === "assistant"
                              ? "text-foreground"
                              : ""
                          }
                        >
                          {message.content}
                        </p>
                      )}

                      {/* Generated images */}
                      {message.role === "assistant" && message.images && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {message.images.map((img, idx) => (
                              <div key={idx} className="relative group">
                                <img
                                  src={`data:${img.mimeType};base64,${img.data}`}
                                  alt={`Generated ${idx + 1}`}
                                  className="rounded-xl border shadow-sm w-full cursor-pointer hover:opacity-95 transition-opacity"
                                  onClick={() => setPreviewImage(img)}
                                />
                                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    className="size-8"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewImage(img);
                                    }}
                                    title="Fullscreen"
                                  >
                                    <Maximize2 className="size-3" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    className="size-8"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      copyImageToClipboard(img.data, img.mimeType);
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
                                      downloadImage(img.data, img.mimeType, idx);
                                    }}
                                    title="Download"
                                  >
                                    <Download className="size-3" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                          {message.metadata && (
                            <div className="text-xs text-muted-foreground/70 flex gap-3">
                              <span>{message.metadata.aspectRatio}</span>
                              <span>·</span>
                              <span>{message.metadata.resolution}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-3 bg-muted rounded-2xl px-4 py-3">
                      <Spinner className="size-5" />
                      <span className="text-muted-foreground">
                        Generating...
                      </span>
                    </div>
                  </div>
                )}

                {lastError && !isLoading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 rounded-2xl px-4 py-3">
                      <AlertCircle className="size-5 text-destructive" />
                      <span className="text-destructive text-sm flex-1">
                        {lastError}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={retryLastGeneration}
                        className="ml-2"
                      >
                        <RefreshCw className="size-4 mr-1" />
                        Retry
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input Area */}
          <div className="mt-auto pt-4 border-t">
            {/* Uploaded images preview */}
            {uploadedImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {uploadedImages.map((img, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={`data:${img.mimeType};base64,${img.data}`}
                      alt={`Upload ${idx + 1}`}
                      className="h-16 w-auto rounded-lg border"
                    />
                    <button
                      type="button"
                      onClick={() => removeUploadedImage(idx)}
                      className="absolute -top-1.5 -right-1.5 size-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                title="Upload image"
              >
                <Upload className="size-5" />
              </Button>
              {lastPrompt && messages.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={regenerate}
                  disabled={isLoading}
                  title="Regenerate last image"
                >
                  <RefreshCw className="size-5" />
                </Button>
              )}
              {promptHistory.length > 0 && (
                <div className="relative">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowHistory(!showHistory)}
                    disabled={isLoading}
                    title="Prompt history"
                    className={showHistory ? "bg-accent" : ""}
                  >
                    <History className="size-5" />
                  </Button>
                  {showHistory && (
                    <div className="absolute bottom-full left-0 mb-2 w-72 max-h-64 overflow-y-auto bg-popover border rounded-lg shadow-lg z-50">
                      <div className="p-2 border-b">
                        <span className="text-sm font-medium">Recent Prompts</span>
                      </div>
                      <div className="p-1">
                        {promptHistory.map((historyPrompt, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setPrompt(historyPrompt);
                              setShowHistory(false);
                            }}
                            className="w-full text-left px-3 py-2 text-sm rounded hover:bg-accent truncate"
                          >
                            {historyPrompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <div className="flex-1 relative">
                <Textarea
                  placeholder="Describe the image you want to create..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  disabled={isLoading}
                  className="min-h-12 resize-none pr-16"
                  rows={1}
                />
                {prompt.length > 0 && (
                  <span className="absolute bottom-2 right-2 text-xs text-muted-foreground/60">
                    {prompt.length}
                  </span>
                )}
              </div>
              <Button
                type="submit"
                disabled={isLoading || (!prompt.trim() && uploadedImages.length === 0)}
                size="icon"
              >
                <Send className="size-5" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
