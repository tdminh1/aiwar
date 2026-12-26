"use client";

import { useSyncExternalStore } from "react";

// Read changes made in this tab, on top of what the server rendered. Kept
// outside React so the feed and the article sheet above it always agree.
type ReadChanges = ReadonlyMap<string, boolean>;

const NO_CHANGES: ReadChanges = new Map();
let changes: ReadChanges = NO_CHANGES;
const listeners = new Set<() => void>();

function publish(next: ReadChanges) {
  changes = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReadChanges() {
  return useSyncExternalStore(subscribe, () => changes, () => NO_CHANGES);
}

/** Updates the UI at once, saves, and undoes the change if saving fails. */
export async function markArticle(articleId: string, read: boolean, kind: "articles" | "papers" = "articles") {
  const previous = changes;
  publish(new Map(changes).set(articleId, read));

  const response = await fetch(`/api/${kind}/${articleId}/read`, { method: read ? "PUT" : "DELETE" }).catch(() => null);
  if (response?.ok) return true;

  const reverted = new Map(changes);
  if (previous.has(articleId)) reverted.set(articleId, previous.get(articleId) as boolean);
  else reverted.delete(articleId);
  publish(reverted);
  return false;
}

/** Call on sign-out so the next member in this tab starts clean. */
export function clearReadChanges() {
  publish(NO_CHANGES);
}
