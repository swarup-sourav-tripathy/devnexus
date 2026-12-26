"use client";

import {
  forwardRef,
  type ComponentPropsWithoutRef,
} from "react";

import { cn } from "@/lib/utils";

type OtpInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  | "type"
  | "value"
  | "onChange"
  | "inputMode"
  | "autoComplete"
  | "maxLength"
> & {
  value: string;
  onChange: (value: string) => void;
};

export const OtpInput = forwardRef<
  HTMLInputElement,
  OtpInputProps
>(function OtpInput(
  {
    value,
    onChange,
    disabled,
    className,
    ...props
  },
  ref,
) {
  const activeIndex = Math.min(value.length, 5);

  return (
    <div
      className={cn(
        "group relative w-full",
        disabled && "opacity-50",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="grid grid-cols-6 gap-2 sm:gap-3"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className={cn(
              "flex h-12 min-w-0 items-center justify-center",
              "rounded-lg border bg-background",
              "text-xl font-semibold transition-colors",
              index === activeIndex &&
                "group-focus-within:border-primary group-focus-within:ring-2 group-focus-within:ring-primary/20",
              props["aria-invalid"] === true &&
                "border-destructive",
            )}
          >
            {value[index] ?? ""}
          </div>
        ))}
      </div>

      <input
        {...props}
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        disabled={disabled}
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value
              .replace(/\D/g, "")
              .slice(0, 6),
          )
        }
        className="absolute inset-0 z-10 h-full w-full
          cursor-text bg-transparent text-transparent
          caret-transparent outline-none
          disabled:cursor-not-allowed"
      />
    </div>
  );
});
