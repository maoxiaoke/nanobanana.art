"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AIMessage } from "@/components/ai/message";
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
  Link,
  ImageIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  images?: Array<{
    data: string;
    mimeType: string;
    r2Url?: string;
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
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<{
    data: string;
    mimeType: string;
    r2Url?: string;
  } | null>(null);
  const defaultConfig: GenerationConfig = {
    aspectRatio: "16:9",
    resolution: "1K",
    negativePrompt: "",
  };
  const [config, setConfig] = useState<GenerationConfig>(defaultConfig);
  const [uploadedImages, setUploadedImages] = useState<
    Array<{ data: string; mimeType: string; name?: string }>
  >([]);
  const [promptHistory, setPromptHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dragCounterRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  // Animation variants
  const settingsPanelVariants = {
    hidden: {
      opacity: 0,
      x: -300,
      transition: {
        type: "spring" as const,
        stiffness: 400,
        damping: 30
      }
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        type: "spring" as const,
        stiffness: 400,
        damping: 30
      }
    }
  };

  const buttonTapAnimation = {
    scale: prefersReducedMotion ? 1 : 0.95,
    transition: { duration: 0.1 }
  };

  const buttonHoverAnimation = {
    scale: prefersReducedMotion ? 1 : 1.02,
    transition: {
      type: "spring" as const,
      stiffness: 400,
      damping: 10
    }
  };

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  // Load saved data from localStorage on mount
  useEffect(() => {
    try {
      // Load dark mode preference
      const savedDarkMode = localStorage.getItem("lumina-dark-mode");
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
      const savedConfig = localStorage.getItem("lumina-config");
      if (savedConfig) {
        setConfig(JSON.parse(savedConfig));
      }

      // Load saved prompt history
      const savedHistory = localStorage.getItem("lumina-history");
      if (savedHistory) {
        setPromptHistory(JSON.parse(savedHistory));
      }

      // Load saved messages (conversation)
      const savedMessages = localStorage.getItem("lumina-messages");
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        setMessages(parsed);
        // Set lastPrompt from the last user message if exists
        const lastUserMsg = parsed.findLast((m: Message) => m.role === "user");
        if (lastUserMsg) {
          setLastPrompt(lastUserMsg.content);
        }
      }

      // Check if there's an image to edit from the gallery
      const editImageData = sessionStorage.getItem("editImage");
      if (editImageData) {
        try {
          const imageData = JSON.parse(editImageData);
          setUploadedImages([imageData]);
          sessionStorage.removeItem("editImage");
          toast.success("Image loaded for editing!");
        } catch (error) {
          console.error("Failed to load edit image:", error);
        }
      }
    } catch (error) {
      console.error("Failed to load saved data:", error);
    }
  }, []);

  // Save dark mode preference
  useEffect(() => {
    localStorage.setItem("lumina-dark-mode", String(isDarkMode));
  }, [isDarkMode]);

  // Save config when it changes
  useEffect(() => {
    localStorage.setItem("lumina-config", JSON.stringify(config));
  }, [config]);

  // Save prompt history when it changes
  useEffect(() => {
    localStorage.setItem("lumina-history", JSON.stringify(promptHistory));
  }, [promptHistory]);

  // Save messages when they change (without image data to avoid quota issues)
  useEffect(() => {
    // Strip image data to avoid localStorage quota exceeded errors
    // Images are large base64 strings that can easily exceed the ~5-10MB limit
    // But keep r2Url so we can display images after refresh
    const messagesWithoutImages = messages.map((msg) => ({
      ...msg,
      images: msg.images?.map((img) => ({
        mimeType: img.mimeType,
        data: "", // Don't persist image data
        r2Url: img.r2Url, // Keep the R2 URL for display after refresh
      })),
    }));
    try {
      localStorage.setItem(
        "lumina-messages",
        JSON.stringify(messagesWithoutImages)
      );
    } catch (error) {
      // If still fails (e.g., too many messages), clear old messages
      console.warn("Failed to save messages to localStorage:", error);
    }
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setUploadedImages((prev) => [
          ...prev,
          { data: base64, mimeType: file.type, name: file.name },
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
          { data: base64, mimeType: file.type, name: file.name },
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

    const assistantId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setLastPrompt(prompt);
    // Add to prompt history if not already present
    if (prompt.trim() && !promptHistory.includes(prompt.trim())) {
      setPromptHistory((prev) => [prompt.trim(), ...prev].slice(0, 20)); // Keep last 20 prompts
    }
    setPrompt("");
    setUploadedImages([]);
    setIsLoading(true);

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

      await streamGenerate(
        {
          prompt: prompt,
          images: allPreviousImages.length > 0 ? allPreviousImages : undefined,
          config: {
            aspectRatio: config.aspectRatio,
            resolution: config.resolution,
            negativePrompt: config.negativePrompt || undefined,
          },
        },
        assistantId
      );
      setLastError(null);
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
    link.download = `lumina-${Date.now()}-${index}.${extension}`;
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

  const copyPublicUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public URL copied to clipboard!");
    } catch {
      toast.error("Failed to copy URL.");
    }
  };

  const streamGenerate = async (
    payload: {
      prompt: string;
      images?: Array<{ data: string; mimeType: string }>;
      config: {
        aspectRatio: GenerationConfig["aspectRatio"];
        resolution: GenerationConfig["resolution"];
        negativePrompt?: string;
      };
    },
    assistantId: string
  ) => {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({ ...payload, stream: true }),
    });

    if (!response.ok || !response.body) {
      let errorMessage = "Generation failed";
      try {
        const data = await response.json();
        errorMessage = data.error || errorMessage;
      } catch {
        // ignore parse errors
      }
      throw new Error(errorMessage);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const updateAssistantContent = (delta: string) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? { ...msg, content: `${msg.content || ""}${delta}` }
            : msg
        )
      );
    };

    const finalizeAssistant = (data: { text?: string; images?: Message["images"] }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantId
            ? {
                ...msg,
                content: data.text ?? msg.content ?? "",
                images: data.images,
                metadata: data.images?.length
                  ? {
                      aspectRatio: config.aspectRatio,
                      resolution: config.resolution,
                    }
                  : undefined,
              }
            : msg
        )
      );
    };

    const handleEvent = (raw: string) => {
      if (!raw.trim()) return;
      const lines = raw.split("\n");
      let eventType = "message";
      let dataPayload = "";
      for (const line of lines) {
        const cleaned = line.replace(/\r$/, "");
        if (cleaned.startsWith("event:")) {
          eventType = cleaned.slice(6).trim();
        } else if (cleaned.startsWith("data:")) {
          dataPayload += cleaned.slice(5).trimStart();
        }
      }
      if (!dataPayload) return;
      const parsed = JSON.parse(dataPayload);
      if (eventType === "text") {
        updateAssistantContent(parsed.text || "");
      } else if (eventType === "done") {
        finalizeAssistant(parsed);
      } else if (eventType === "error") {
        throw new Error(parsed.error || "Generation failed");
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop() || "";
      for (const event of events) {
        handleEvent(event);
      }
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

      const assistantId = Date.now().toString();
      const assistantMessage: Message = {
        id: assistantId,
        role: "assistant",
        content: "",
      };

      setMessages((prev) => [...prev, assistantMessage]);

      await streamGenerate(
        {
          prompt: lastPrompt,
          images: allPreviousImages.length > 0 ? allPreviousImages : undefined,
          config: {
            aspectRatio: config.aspectRatio,
            resolution: config.resolution,
            negativePrompt: config.negativePrompt || undefined,
          },
        },
        assistantId
      );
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
      className="h-screen bg-background relative flex flex-col overflow-hidden"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <Toaster position="top-center" />

      {/* Drag Overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center pointer-events-none"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="border-2 border-dashed border-primary rounded-2xl p-12 bg-background/90"
            >
              <div className="flex flex-col items-center gap-4 text-center">
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Upload className="size-16 text-primary" />
                </motion.div>
                <div>
                  <p className="font-semibold text-lg">Drop images here</p>
                  <p className="text-muted-foreground text-sm">Release to upload your images</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent
          className="w-[96vw] max-w-[96vw] h-[90vh] max-h-[90vh] p-3 sm:p-4 sm:max-w-[96vw]"
          showCloseButton={true}
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Image Preview</DialogTitle>
          {previewImage && (
            <div className="flex h-full flex-col items-center gap-4">
              <div className="flex w-full flex-1 items-center justify-center min-h-0">
                <img
                  src={previewImage.data ? `data:${previewImage.mimeType};base64,${previewImage.data}` : previewImage.r2Url}
                  alt="Preview"
                  className="max-h-full max-w-full object-contain rounded-lg"
                />
              </div>
              <div className="flex gap-2">
                {previewImage.data && (
                  <>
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
                  </>
                )}
                {previewImage.r2Url && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyPublicUrl(previewImage.r2Url!)}
                  >
                    <Link className="size-4 mr-2" />
                    Copy Link
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Header */}
      <header className="shrink-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg overflow-hidden">
              <img src="/icon.svg" alt="Lumina" className="size-10" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Lumina</h1>
              <p className="text-muted-foreground text-xs">
                AI Image Generation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.div whileHover={buttonHoverAnimation} whileTap={buttonTapAnimation} className="inline-block">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/gallery")}
                title="View gallery"
              >
                <ImageIcon className="size-5" />
              </Button>
            </motion.div>
            <motion.div whileHover={buttonHoverAnimation} whileTap={buttonTapAnimation} className="inline-block">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleDarkMode}
                title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              >
                <AnimatePresence mode="wait">
                  {isDarkMode ? (
                    <motion.div
                      key="sun"
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Sun className="size-5" />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="moon"
                      initial={{ rotate: 90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -90, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Moon className="size-5" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </Button>
            </motion.div>
            <motion.div whileHover={buttonHoverAnimation} whileTap={buttonTapAnimation} className="inline-block">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
                className={showSettings ? "bg-accent" : ""}
              >
                <motion.div
                  animate={{ rotate: showSettings ? 90 : 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                >
                  <Settings2 className="size-5" />
                </motion.div>
              </Button>
            </motion.div>
            <motion.div whileHover={buttonHoverAnimation} whileTap={buttonTapAnimation} className="inline-block">
              <Button
                variant="ghost"
                size="icon"
                onClick={clearConversation}
                disabled={messages.length === 0}
              >
                <Trash2 className="size-5" />
              </Button>
            </motion.div>
          </div>
        </div>
      </header>

      <div className="container mx-auto flex flex-col lg:flex-row gap-4 sm:gap-6 p-4 sm:p-6 flex-1 overflow-hidden">
        {/* Settings Panel */}
        <AnimatePresence mode="wait">
          {showSettings && (
            <motion.div
              initial="hidden"
              animate="visible"
              exit="hidden"
              variants={settingsPanelVariants}
              className="lg:w-80 shrink-0 h-full"
            >
              <Card className="h-full flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">Generation Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 overflow-y-auto flex-1">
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
        </motion.div>
          )}
        </AnimatePresence>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          {/* Messages */}
          <ScrollArea
            ref={scrollRef}
            className="flex-1 min-h-0 pr-4"
          >
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="flex flex-col items-center justify-center h-full text-center px-4"
              >
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="flex size-20 items-center justify-center rounded-2xl bg-primary/10 mb-6 overflow-hidden"
                >
                  <img src="/icon.svg" alt="Lumina" className="size-14" />
                </motion.div>
                <h2 className="font-semibold text-xl mb-2">
                  Start Creating with Lumina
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
                  ].map((suggestion, idx) => (
                    <motion.div
                      key={suggestion}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      <motion.div
                        whileHover={buttonHoverAnimation}
                        whileTap={buttonTapAnimation}
                        className="inline-block"
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPrompt(suggestion)}
                          className="text-xs"
                        >
                          {suggestion}
                        </Button>
                      </motion.div>
                    </motion.div>
                  ))}
                </div>
                <div className="mt-8 text-xs text-muted-foreground/60 hidden sm:block">
                  <span className="font-medium">Shortcuts:</span>{" "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘K</kbd> Settings{" · "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘D</kbd> Dark mode{" · "}
                  <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px]">⌘U</kbd> Upload
                </div>
              </motion.div>
            ) : (
              <div className="space-y-6 py-4">
                <AnimatePresence>
                  {messages.map((message) => (
                    <AIMessage
                      key={message.id}
                      role={message.role}
                      content={message.content}
                      images={message.images}
                      metadata={message.metadata}
                      onImageClick={(img) => setPreviewImage(img)}
                      onCopyImage={copyImageToClipboard}
                      onDownloadImage={downloadImage}
                      onCopyUrl={copyPublicUrl}
                    />
                  ))}
                </AnimatePresence>

                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex justify-start"
                  >
                    <div className="flex items-center gap-3 bg-muted rounded-2xl px-4 py-3">
                      <Spinner className="size-5" />
                      <span className="text-muted-foreground">
                        Generating...
                      </span>
                    </div>
                  </motion.div>
                )}

                {lastError && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex justify-start"
                  >
                    <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 rounded-2xl px-4 py-3">
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 0.5, repeat: 3 }}
                      >
                        <AlertCircle className="size-5 text-destructive" />
                      </motion.div>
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
                  </motion.div>
                )}

                {/* Scroll anchor */}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input Area */}
          <div className="shrink-0 pt-4 border-t">
            {/* Uploaded images preview */}
            <AnimatePresence>
              {uploadedImages.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap gap-2 mb-3"
                >
                  {uploadedImages.map((img, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ type: "spring", stiffness: 400, damping: 25 }}
                      className="relative flex flex-col items-center max-w-[100px]"
                    >
                      <img
                        src={`data:${img.mimeType};base64,${img.data}`}
                        alt={img.name || `Upload ${idx + 1}`}
                        className="h-16 w-auto rounded-lg border"
                      />
                      {img.name && (
                        <span className="mt-1 text-[10px] text-muted-foreground truncate w-full text-center" title={img.name}>
                          {img.name}
                        </span>
                      )}
                      <motion.button
                        type="button"
                        onClick={() => removeUploadedImage(idx)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="absolute -top-1.5 -right-1.5 size-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-xs"
                      >
                        <X className="size-3" />
                      </motion.button>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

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
                  <AnimatePresence>
                    {showHistory && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ type: "spring", stiffness: 400, damping: 25 }}
                        className="absolute bottom-full left-0 mb-2 w-72 max-h-64 overflow-y-auto bg-popover border rounded-lg shadow-lg z-50"
                      >
                        <div className="p-2 border-b">
                          <span className="text-sm font-medium">Recent Prompts</span>
                        </div>
                        <div className="p-1">
                          {promptHistory.map((historyPrompt, idx) => (
                            <motion.button
                              key={idx}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: idx * 0.05 }}
                              whileHover={{ backgroundColor: "var(--accent)", transition: { duration: 0.2 } }}
                              type="button"
                              onClick={() => {
                                setPrompt(historyPrompt);
                                setShowHistory(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm rounded truncate"
                            >
                              {historyPrompt}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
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
              <motion.div
                whileHover={!isLoading && prompt.trim() ? buttonHoverAnimation : {}}
                whileTap={!isLoading && prompt.trim() ? buttonTapAnimation : {}}
                className="inline-block"
              >
                <Button
                  type="submit"
                  disabled={isLoading || (!prompt.trim() && uploadedImages.length === 0)}
                  size="icon"
                >
                  <motion.div
                    animate={isLoading ? { rotate: 360 } : {}}
                    transition={isLoading ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}
                  >
                    <Send className="size-5" />
                  </motion.div>
                </Button>
              </motion.div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
