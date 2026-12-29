"use client";

import { useRef, type ReactNode } from "react";

import {
  m,
  useSpring,
  useMotionTemplate,
  useReducedMotion,
} from "framer-motion";

interface HeroSpotlightProps {
  children: ReactNode;
  className?: string;
  gridClassName?: string;
  spotlightClassName?: string;
}

export default function HeroSpotlight({
  children,
  className,
  gridClassName,
  spotlightClassName,
}: HeroSpotlightProps) {
  const reduceMotion = useReducedMotion();
  const active = useRef(false);

  const mouseX = useSpring(0, {
    stiffness: 180,
    damping: 25,
    mass: 0.5,
  });

  const mouseY = useSpring(0, {
    stiffness: 180,
    damping: 25,
    mass: 0.5,
  });

  const opacity = useSpring(0, {
    stiffness: 120,
    damping: 22,
  });

  const maskImage = useMotionTemplate`
    radial-gradient(
      280px circle at ${mouseX}px ${mouseY}px,
      black 0%,
      transparent 100%
    )
  `;

  function hideSpotlight() {
    active.current = false;
    opacity.set(0);
  }

  return (
    <section
      className={className}
      aria-labelledby="hero-title"
      onPointerMove={(event) => {
        if (
          reduceMotion ||
          event.pointerType !== "mouse"
        ) {
          return;
        }

        const rect =
          event.currentTarget.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        if (!active.current) {
          mouseX.jump(x);
          mouseY.jump(y);
          active.current = true;
        } else {
          mouseX.set(x);
          mouseY.set(y);
        }

        opacity.set(1);
      }}
      onPointerLeave={hideSpotlight}
      onPointerCancel={hideSpotlight}
    >
      <div
        className={gridClassName}
        aria-hidden="true"
      />

      <m.div
        aria-hidden="true"
        className={spotlightClassName}
        style={{
          opacity,
          maskImage,
          WebkitMaskImage: maskImage,
        }}
      />

      {children}
    </section>
  );
}
