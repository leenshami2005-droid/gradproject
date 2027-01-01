# Intermittent SOS withdrawal and confirmation race

The emulator test at `tests/helperReliability.emulator.mjs` starts owner confirmation and helper withdrawal concurrently. It expects exactly one successful operation. In intermittent failures both requests return `permission-denied`. The failed assertion occurs before the checks for the final offer, report and helper totals.

In the earlier isolated comparison, both operations were denied in two of five runs using deployed baseline `cdc20bb` and one of five using the rules tested for `9e65129`. This also occurred before the directory changes. These are small local samples, not a production failure rate. The observations did not show both writes succeeding.

To reproduce against a local demo Firestore emulator with the relevant rules loaded, run the following command multiple times using the emulator's loopback port.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test --test-name-pattern="concurrent withdrawal" tests/helperReliability.emulator.mjs
```

Open investigation: capture both error codes and read the final offer, report and helper totals on the double-denial path before deciding how to handle retries. The root cause is unconfirmed. No SOS logic, assertions, statistics or permissions were changed for this issue.
