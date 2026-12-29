type ReactionType =
  | "upvote"
  | "downvote"
  | "like"
  | "repost"
  | "bookmark";

const animations: Record<ReactionType, Keyframe[]> = {
  upvote: [
    { transform: "scale(1)" },
    { transform: "translateY(2px) scale(0.85)" },
    { transform: "translateY(-4px) scale(1.2)" },
    { transform: "scale(1)" },
  ],

  downvote: [
    { transform: "scale(1)" },
    { transform: "translateY(-2px) scale(0.85)" },
    { transform: "translateY(4px) scale(1.2)" },
    { transform: "scale(1)" },
  ],

  like: [
    { transform: "scale(1)" },
    { transform: "scale(0.75)" },
    { transform: "scale(1.35)" },
    { transform: "scale(0.95)" },
    { transform: "scale(1)" },
  ],

  repost: [
    { transform: "scale(1) rotate(0deg)" },
    { transform: "scale(0.85) rotate(-12deg)" },
    { transform: "scale(1.2) rotate(12deg)" },
    { transform: "scale(1) rotate(0deg)" },
  ],

  bookmark: [
    { transform: "scale(1)" },
    { transform: "scale(0.8)" },
    { transform: "scale(1.2)" },
    { transform: "scale(1)" },
  ],
};

export function animateReaction(
  button: HTMLButtonElement,
  type: ReactionType,
) {
  if (
    window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
  ) {
    return;
  }

  const icon = button.querySelector("svg");

  if (!icon) return;

  icon.getAnimations().forEach((animation) => {
    animation.cancel();
  });

  icon.animate(animations[type], {
    duration: 320,
    easing: "ease-out",
  });
}
