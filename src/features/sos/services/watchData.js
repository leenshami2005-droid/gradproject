import { onSnapshot } from "firebase/firestore";

export function logSosError(operation, error) {
  console.warn("[SOS]", operation, { code: error?.code ?? "unknown", message: error?.message });
}

// Cached collections can be empty or partial, especially after switching accounts.
// Keep listening after a timeout so a server response can replace the error.
export function watchData(ref, operation, ready, failed, listen = onSnapshot) {
  let active = true;
  const timeout = setTimeout(() => {
    if (!active) return;
    logSosError(operation, { code: "client-timeout", message: "No server snapshot within 15s" });
    failed();
  }, 15000);
  const stop = listen(ref, { includeMetadataChanges: true }, snapshot => {
    if (!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
    clearTimeout(timeout);
    ready(snapshot);
  }, error => {
    if (!active) return;
    clearTimeout(timeout);
    logSosError(operation, error);
    failed(error);
  });
  return () => {
    active = false;
    clearTimeout(timeout);
    stop();
  };
}
