export default function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Developer is typing"
      className="flex justify-start"
    >
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm bg-muted px-4 py-3">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            aria-hidden="true"
            className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/70 motion-reduce:animate-none"
            style={{
              animationDelay: `${index * 150}ms`,
              animationDuration: "900ms",
            }}
          />
        ))}
      </div>
    </div>
  );
}
