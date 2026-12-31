# Public impact publication check

The app subscribes to a signed-in document get at `impact/public`. It waits for server confirmation and reads a JSON string in `payload` with a Firestore timestamp in `asOf`. This read needs no composite index. A missing document, a failed read, and a valid publication with zero outcomes have separate UI states. A null response rate means no eligible SOS denominator. An empty trend says nothing about response coverage.

## Proposed operator action if publication is stale or absent

Compare the displayed Amman timestamp with the latest eligible activity and the last successful RIFQ production impact run on main. The workflow runs hourly at minute 37 UTC and checks repository ID 1471532229. Check the existing job’s identity, target project, readback, 900,000-byte per-payload limit and 500-write limit. With separate authorization, rerun the existing workflow after resolving any reported failure. Verify the public, admin and member snapshots together. If current totals are zero, inspect evidence against PRODUCTION_OUTCOMES.md before considering a publisher change. Never infer missing votes or hand-edit counters.
