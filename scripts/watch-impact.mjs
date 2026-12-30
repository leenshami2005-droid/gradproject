// Trusted workstation only. Watch a finalized review file, never an editor draft.
import { stat } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const [review, approval] = process.argv.slice(2);
const project = process.env.FIRESTORE_EMULATOR_HOST ? (process.env.IMPACT_EMULATOR_PROJECT || "demo-rifq") : process.env.IMPACT_PROJECT;
if (process.env.FIRESTORE_EMULATOR_HOST && !project.startsWith("demo-")) throw Error("Expected a demo emulator project");
if (!review || !project || approval !== "--publish=" + project)
  throw Error("Expected a final review path and --publish=PROJECT_ID");
const publish = promisify(execFile);
const script = fileURLToPath(new URL("./publish-impact.mjs", import.meta.url));
async function version() {
  const file = await stat(review, { bigint: true });
  return [file.ino, file.mtimeNs, file.size].join("-");
}

// Serialize rebuilds, including a replacement that arrives during a publication.
// Poll only the local file. Unchanged reviews cost no extra Firestore reads.
let last;
while (true) {
  const current = await version();
  if (current !== last) {
    await wait(600);
    if (current !== await version()) continue;
    const { stdout } = await publish(process.execPath, [script, review, approval]);
    process.stdout.write(stdout);
    console.log("Published reviewed impact", project);
    last = current;
  }
  await wait(1000);
}
