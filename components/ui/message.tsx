"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  role?: "user" | "assistant";
  children: React.ReactNode;
}

const Message = React.forwardRef<HTMLDivElement, MessageProps>(
  ({ className, role = "assistant", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-lg p-3 text-sm whitespace-pre-wrap break-words",
          role === "user"
            ? "bg-primary text-primary-foreground ml-auto max-w-[85%]"
            : "bg-muted text-foreground max-w-[85%]",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Message.displayName = "Message";

export { Message };
