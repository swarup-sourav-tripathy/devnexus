"use client";

import {
  useRef,
  type ReactNode,
} from "react";

import {
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useReducedMotion,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";

interface LandingMotionProps {
  children: ReactNode;
}

export function LandingMotion({
  children,
}: LandingMotionProps) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion
        features={domAnimation}
        strict
      >
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  entrance?: "load" | "scroll";
}

// Animation for the initial hero section.
function LoadReveal({
  children,
  className,
  delay = 0,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  return (
    <m.div
      data-landing-reveal
      className={className}
      initial={
        reduceMotion
          ? false
          : {
              y: 24,
              opacity: 0.75,
            }
      }
      animate={{
        y: 0,
        opacity: 1,
      }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              duration: 0.7,
              delay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
    >
      {children}
    </m.div>
  );
}

// Animation linked directly to scroll position.
function ScrollReveal({
  children,
  className,
  delay = 0,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,

    offset: [
      "start end",
      "start 65%",
    ],
  });

  const progress = useSpring(
    scrollYProgress,
    {
      stiffness: 160,
      damping: 30,
      mass: 0.6,
      restDelta: 0.001,
    },
  );

  const start = Math.min(delay * 1.8, 0.3);

  const y = useTransform(
    progress,
    [start, 1],
    [48, 0],
  );

  const opacity = useTransform(
    progress,
    [start, 1],
    [0.65, 1],
  );

  const scale = useTransform(
    progress,
    [start, 1],
    [0.97, 1],
  );

  return (
    <div
      ref={ref}
      className={className}
    >
      <m.div
        data-landing-reveal
        className="h-full"
        style={
          reduceMotion
            ? undefined
            : {
                y,
                opacity,
                scale,
              }
        }
      >
        {children}
      </m.div>
    </div>
  );
}

export function Reveal(
  props: RevealProps,
) {
  if (props.entrance === "load") {
    return <LoadReveal {...props} />;
  }

  return <ScrollReveal {...props} />;
}
