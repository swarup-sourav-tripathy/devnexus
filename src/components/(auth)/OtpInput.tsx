"use client";

import {
  forwardRef,
  useState,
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
  const [caret, setCaret] =
    useState<number | null>(null);

  const activeIndex = Math.min(
    caret ?? value.length,
    5,
  );

  const invalid =
    props["aria-invalid"] === true ||
    props["aria-invalid"] === "true";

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
        {Array.from({ length: 6 }).map((_, index) => {
          const digit = value[index];
          const active = index === activeIndex;

          return (
            <div
              key={index}
              className={cn(
                "flex h-14 min-w-0 items-center",
                "justify-center rounded-xl border",
                "bg-background text-xl font-semibold",
                "tabular-nums transition-all",

                digit &&
                  "border-primary/40 bg-primary/5",

                active &&
                  "group-focus-within:border-primary",

                active &&
                  "group-focus-within:ring-2 group-focus-within:ring-primary/20",

                invalid && "border-destructive",
              )}
            >
              {digit ? (
                <span
                  key={digit}
                  className="motion-safe:animate-in
                    motion-safe:zoom-in-75
                    motion-safe:fade-in
                    motion-safe:duration-150"
                >
                  {digit}
                </span>
              ) : (
                <span
                  className={cn(
                    "h-4 w-px bg-primary opacity-0",
                    active &&
                      "group-focus-within:opacity-100",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <input
        {...props}
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        disabled={disabled}
        value={value}
        onChange={(event) => {
          const raw = event.target.value;

          const next = raw
            .replace(/\D/g, "")
            .slice(0, 6);

          setCaret(
            Math.min(
              raw.slice(
                0,
                event.target.selectionStart ??
                  raw.length,
              ).replace(/\D/g, "").length,
              6,
            ),
          );

          onChange(next);
        }}
        onSelect={(event) => {
          setCaret(
            event.currentTarget.selectionStart ??
              value.length,
          );

          props.onSelect?.(event);
        }}
        onBlur={(event) => {
          setCaret(null);
          props.onBlur?.(event);
        }}
        className="absolute inset-0 z-10
          h-full w-full cursor-text
          bg-transparent text-transparent
          caret-transparent outline-none
          selection:bg-transparent
          disabled:cursor-not-allowed"
      />
    </div>
  );
});
