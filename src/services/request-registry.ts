// Browser-only cancellation registry for explicit uploads and streaming operations.
const active = new Map<string, AbortController>();

export function startRequest(id: string) {
  active.get(id)?.abort();
  const controller = new AbortController();
  active.set(id, controller);
  return controller;
}
export function finishRequest(id: string, controller: AbortController) {
  if (active.get(id) === controller) active.delete(id);
}
export function cancelRequest(id: string) {
  active.get(id)?.abort();
  active.delete(id);
}
export function cancelAllRequests() {
  for (const controller of active.values()) controller.abort();
  active.clear();
}
