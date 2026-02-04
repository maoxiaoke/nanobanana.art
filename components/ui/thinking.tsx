"use client";

import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Brain } from "lucide-react";

interface ThinkingProps extends Omit<HTMLMotionProps<"div">, "ref"> {
  children?: React.ReactNode;
  loading?: boolean;
}

const Thinking = React.forwardRef<HTMLDivElement, ThinkingProps>(
  ({ className, children, loading = false, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className={cn(
          "flex items-start gap-3 rounded-lg border border-dashed bg-muted/50 p-4 text-sm",
          className
        )}
        {...props}
      >
        <div className="shrink-0 mt-0.5">
          <motion.div
            animate={loading ? { rotate: 360 } : {}}
            transition={
              loading
                ? {
                    duration: 2,
                    repeat: Infinity,
                    ease: "linear",
                  }
                : {}
            }
          >
            <Brain className="size-4 text-muted-foreground" />
          </motion.div>
        </div>
        <div className="flex-1 space-y-1">
          <div className="font-medium text-muted-foreground text-xs">
            Thinking...
          </div>
          {children && (
            <div className="text-muted-foreground whitespace-pre-wrap">
              {children}
            </div>
          )}
        </div>
      </motion.div>
    );
  }
);

Thinking.displayName = "Thinking";

export { Thinking };
