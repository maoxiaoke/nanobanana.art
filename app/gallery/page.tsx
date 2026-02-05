"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import {
  ArrowLeft,
  Maximize2,
  Copy,
  Link as LinkIcon,
  Upload,
  ImageIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface R2Image {
  key: string;
  url: string;
  size: number;
  uploaded: string;
}

export default function GalleryPage() {
  const router = useRouter();
  const [images, setImages] = useState<R2Image[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<R2Image | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchImages();
  }, []);

  const fetchImages = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/list-r2");
      const data = await response.json();

      if (data.success && data.objects) {
        // Sort by upload date (newest first)
        const sortedImages = data.objects.sort(
          (a: R2Image, b: R2Image) =>
            new Date(b.uploaded).getTime() - new Date(a.uploaded).getTime()
        );
        setImages(sortedImages);
      } else {
        toast.error(data.error || "Failed to load gallery");
      }
    } catch (error) {
      toast.error("Failed to fetch images from gallery");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyImageToClipboard = async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob }),
      ]);
      toast.success("Image copied to clipboard!");
    } catch {
      toast.error("Failed to copy image. Try copying the link instead.");
    }
  };

  const copyPublicUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Failed to copy URL.");
    }
  };

  const handleEditImage = async (imageUrl: string) => {
    try {
      // Fetch the image and convert to base64
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const reader = new FileReader();

      reader.onloadend = () => {
        const base64 = (reader.result as string).split(",")[1];
        const imageData = {
          data: base64,
          mimeType: blob.type,
        };
        // Store in sessionStorage to pass to main page
        sessionStorage.setItem("editImage", JSON.stringify(imageData));
        router.push("/");
      };

      reader.readAsDataURL(blob);
    } catch (error) {
      toast.error("Failed to load image for editing");
      console.error(error);
    }
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 25,
      },
    },
  };

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: 0.2 }
    },
  };

  const actionButtonVariants = {
    hidden: { opacity: 0, y: 10, scale: 0.9 },
    visible: (custom: number) => ({
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        delay: custom * 0.05,
        type: "spring",
        stiffness: 400,
        damping: 20,
      },
    }),
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/")}
                title="Back to home"
              >
                <ArrowLeft className="size-5" />
              </Button>
            </motion.div>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg overflow-hidden">
                <img src="/icon.svg" alt="Lumina" className="size-10" />
              </div>
              <div>
                <h1 className="font-semibold text-lg">Gallery</h1>
                <p className="text-muted-foreground text-xs">
                  {isLoading ? "Loading..." : `${images.length} ${images.length === 1 ? "image" : "images"}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 sm:px-6 py-8">
        {isLoading ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="aspect-square rounded-lg bg-muted animate-pulse"
              />
            ))}
          </motion.div>
        ) : images.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4"
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="flex size-24 items-center justify-center rounded-2xl bg-muted/50 mb-6"
            >
              <ImageIcon className="size-12 text-muted-foreground" />
            </motion.div>
            <h2 className="font-semibold text-xl mb-2">No Images Yet</h2>
            <p className="text-muted-foreground max-w-md mb-8">
              Your gallery is empty. Start creating beautiful images with Lumina
              and they'll appear here.
            </p>
            <Button onClick={() => router.push("/")}>
              <Upload className="size-4 mr-2" />
              Create First Image
            </Button>
          </motion.div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="columns-2 sm:columns-3 lg:columns-4 xl:columns-5 gap-4 space-y-4"
          >
            <AnimatePresence>
              {images.map((image, index) => (
                <motion.div
                  key={image.key}
                  variants={itemVariants}
                  className="relative break-inside-avoid group"
                  onHoverStart={() => setHoveredIndex(index)}
                  onHoverEnd={() => setHoveredIndex(null)}
                >
                  <div className="relative overflow-hidden rounded-lg border bg-card shadow-sm">
                    <img
                      src={image.url}
                      alt={`Gallery image ${index + 1}`}
                      className="w-full h-auto object-cover"
                      loading="lazy"
                    />

                    {/* Hover Overlay with Actions */}
                    <AnimatePresence>
                      {hoveredIndex === index && (
                        <motion.div
                          variants={overlayVariants}
                          initial="hidden"
                          animate="visible"
                          exit="hidden"
                          className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center gap-2 p-4"
                        >
                          <motion.div
                            custom={0}
                            variants={actionButtonVariants}
                            initial="hidden"
                            animate="visible"
                            exit="hidden"
                          >
                            <Button
                              variant="secondary"
                              size="icon-sm"
                              onClick={() => setPreviewImage(image)}
                              title="Preview fullscreen"
                              className="bg-background/90 hover:bg-background"
                            >
                              <Maximize2 className="size-4" />
                            </Button>
                          </motion.div>

                          <motion.div
                            custom={1}
                            variants={actionButtonVariants}
                            initial="hidden"
                            animate="visible"
                            exit="hidden"
                          >
                            <Button
                              variant="secondary"
                              size="icon-sm"
                              onClick={() => copyImageToClipboard(image.url)}
                              title="Copy image"
                              className="bg-background/90 hover:bg-background"
                            >
                              <Copy className="size-4" />
                            </Button>
                          </motion.div>

                          <motion.div
                            custom={2}
                            variants={actionButtonVariants}
                            initial="hidden"
                            animate="visible"
                            exit="hidden"
                          >
                            <Button
                              variant="secondary"
                              size="icon-sm"
                              onClick={() => copyPublicUrl(image.url)}
                              title="Copy link"
                              className="bg-background/90 hover:bg-background"
                            >
                              <LinkIcon className="size-4" />
                            </Button>
                          </motion.div>

                          <motion.div
                            custom={3}
                            variants={actionButtonVariants}
                            initial="hidden"
                            animate="visible"
                            exit="hidden"
                          >
                            <Button
                              variant="secondary"
                              size="icon-sm"
                              onClick={() => handleEditImage(image.url)}
                              title="Edit image"
                              className="bg-background/90 hover:bg-background"
                            >
                              <Upload className="size-4" />
                            </Button>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent
          className="max-w-[90vw] max-h-[90vh] p-2 sm:p-4"
          showCloseButton={true}
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">Image Preview</DialogTitle>
          {previewImage && (
            <div className="flex flex-col items-center gap-4">
              <img
                src={previewImage.url}
                alt="Preview"
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
              <div className="flex gap-2 flex-wrap justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyImageToClipboard(previewImage.url)}
                >
                  <Copy className="size-4 mr-2" />
                  Copy Image
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyPublicUrl(previewImage.url)}
                >
                  <LinkIcon className="size-4 mr-2" />
                  Copy Link
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleEditImage(previewImage.url);
                    setPreviewImage(null);
                  }}
                >
                  <Upload className="size-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
