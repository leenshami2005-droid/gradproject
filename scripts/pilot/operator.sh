#!/bin/sh
set -eu
# Isolate the pinned Admin SDK from the Expo dependency graph.
export NODE_PATH="$(npm exec --yes --package=firebase-admin@13.10.0 -- node -e 'const bin=process.env.PATH.split(":").find(p=>p.includes("/_npx/")&&p.endsWith("/node_modules/.bin"));if(!bin)process.exit(1);console.log(require("path").dirname(bin))')"
test -f "$NODE_PATH/firebase-admin/package.json"
exec node scripts/pilot/run.mjs "$@"
