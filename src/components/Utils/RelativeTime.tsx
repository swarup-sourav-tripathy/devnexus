"use client";

import { useSyncExternalStore } from "react";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

const listeners = new Set<() => void>();

let currentTime = Date.now();

let timer: ReturnType<typeof setInterval> | null =
  null;

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (!timer) {
    currentTime = Date.now();

    timer = setInterval(() => {
      currentTime = Date.now();

      listeners.forEach((callback) => {
        callback();
      });
    }, 60_000);
  }

  return () => {
    listeners.delete(listener);

    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  return currentTime;
}

function getServerSnapshot() {
  return null;
}

const absoluteDateFormatter =
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export default function RelativeTime({
  date,
  className,
}: {
  date: string;
  className?: string;
}) {
  const now = useSyncExternalStore<number | null>(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const timestamp = dayjs(date);

  if (!timestamp.isValid()) {
    return null;
  }

  const absoluteDate =
    absoluteDateFormatter.format(
      timestamp.toDate(),
    );

  return (
    <time
      dateTime={date}
      title={
        now === null
          ? absoluteDate
          : timestamp.format(
              "D MMM YYYY, h:mm A",
            )
      }
      className={className}
    >
      {now === null
        ? absoluteDate
        : timestamp.from(dayjs(now))}
    </time>
  );
}
