"use client";

import {
  forwardRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";

import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<
  ComponentPropsWithoutRef<typeof Input>,
  "type"
>;

export const PasswordInput = forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(function PasswordInput(
  { className, disabled, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        ref={ref}
        disabled={disabled}
        type={visible ? "text" : "password"}
        className={cn("pr-10", className)}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => setVisible(!visible)}
        aria-label={
          visible ? "Hide password" : "Show password"
        }
        aria-pressed={visible}
        className="absolute inset-y-1 right-1
          flex w-9 items-center justify-center
          rounded-lg text-muted-foreground
          transition-colors
          hover:bg-muted hover:text-foreground
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-ring
          disabled:opacity-50"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
      </button>
    </div>
  );
});
