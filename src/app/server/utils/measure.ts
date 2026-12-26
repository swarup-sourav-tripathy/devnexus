import "server-only";

export async function measure<T>(
  label: string,
  operation: () => Promise<T>,
): Promise<T> {
  const start = performance.now();

  const development =
    process.env.NODE_ENV === "development";

  if (development) {
    console.log(`[PERF] ${label} started`);
  }

  try {
    return await operation();
  } finally {
    if (development) {
      console.log(
        `[PERF] ${label} finished in ${
          Math.round(performance.now() - start)
        }ms`,
      );
    }
  }
}
