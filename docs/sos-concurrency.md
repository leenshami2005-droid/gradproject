# SOS withdrawal and confirmation concurrency

## Resolution on the integrated client

The isolated Firestore emulator (1.23.0) reproduced the failure on 74af376. Sixteen sequential trials each had a winner. In three parallel groups of sixteen independent reports there were 45 closures, two withdrawals and one double denial. In that failure both commits returned permission-denied after 2.19 seconds. The rule diagnostics showed service call failures reading the selected offer for result creation and reading the parent report for withdrawal. The report remained active, the offer remained present and the helper count was zero.

The owner batch wrote the report while needing a rule read of the offer. Withdrawal wrote the offer while needing a rule read of the report. Lock contention during those opposing lookups surfaced as authorization errors. This is a timing-dependent emulator reproduction with unique records. It does not establish a production failure rate.

The updated client reads the parent and every selected offer in a transaction before writing the complete closure. This puts the decision documents in the version checks. A retry cannot silently credit a replacement offer. The closure key is stable across retries. The original withdrawal transaction now lives in the same service for direct testing. No authorization exceptions, retries of permission errors, or changes to impact calculations are involved.

All 48 repeated direct-delete races had one winner. An additional 64 transaction races had 13 closures and 51 withdrawals. The permanent regression ran 100 races with registered rescuer fixtures and both launch orders, with 25 closures and 75 withdrawals. It verifies the report, offer, private history pointer, rating, completion count and pending peer vote. The original direct-delete assertions remain in place.

With the local rules loaded into a loopback demo-rifq emulator, repeat using

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:18786 RIFQ_SOS_RACE_ROUNDS=100 node --test --test-name-pattern="SOS transaction race|concurrent withdrawal" tests/helperReliability.emulator.mjs
```

The client update must ship for the transaction fix to take effect. The rules release alone does not replace previously installed batch-based clients.

## Original observation

The emulator test at `tests/helperReliability.emulator.mjs` starts owner confirmation and helper withdrawal concurrently. It expects exactly one successful operation. In intermittent failures both requests return `permission-denied`. The failed assertion occurs before the checks for the final offer, report and helper totals.

In the earlier isolated comparison, both operations were denied in two of five runs using deployed baseline `cdc20bb` and one of five using the rules tested for `9e65129`. This also occurred before the directory changes. These are small local samples, not a production failure rate. The observations did not show both writes succeeding.

To reproduce against a local demo Firestore emulator with the relevant rules loaded, run the following command multiple times using the emulator's loopback port.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test --test-name-pattern="concurrent withdrawal" tests/helperReliability.emulator.mjs
```
