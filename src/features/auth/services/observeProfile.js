import { completeProfile } from "../utils/registration.js";

// One observer per signed-in session. Only a server result can settle initial loading.
export function observeProfile({ uid, registrationService, subscribe, readServer, onLoaded, onFailure }) {
  let active = true;
  let unsubscribe;
  let draft = null;
  let waiting = true;
  let checkingServer = false;
  let offlineTimer;

  function settle() {
    waiting = false;
    clearTimeout(offlineTimer);
  }

  function fail(error, operation = "onSnapshot") {
    if (!active) return;
    settle();
    onFailure(operation, error, draft);
  }

  function receive(snapshot) {
    if (!active || snapshot.metadata.hasPendingWrites) return;
    if (snapshot.metadata.fromCache) {
      // Listeners can stay open indefinitely offline. Confirm availability once,
      // and discard the result if the listener or a newer session won the race.
      if (waiting && !checkingServer) {
        checkingServer = true;
        readServer().then(
          result => { if (waiting) receive(result); },
          error => {
            if (!waiting) return;
            if (error?.code !== "unavailable") return fail(error, "getDocFromServer");
            // Give the existing listener time to reconnect without issuing another read.
            offlineTimer = setTimeout(() => {
              if (waiting) fail(error, "getDocFromServer");
            }, 3000);
          },
        );
      }
      return;
    }

    settle();
    const profile = snapshot.exists() ? snapshot.data() : null;
    if (profile && !completeProfile(profile, uid)) {
      fail(new Error("Incomplete or mismatched profile"));
      return;
    }
    if (profile) {
      draft = null;
      void registrationService.clearPending(uid);
    }
    onLoaded(profile, draft);
  }

  registrationService.loadPending(uid).catch(() => null).then(saved => {
    if (!active) return;
    draft = saved;
    unsubscribe = subscribe(receive, fail);
  });

  return () => {
    active = false;
    settle();
    unsubscribe?.();
  };
}
