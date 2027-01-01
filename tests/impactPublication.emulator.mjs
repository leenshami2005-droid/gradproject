import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";
import { initializeApp, deleteApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator, setDoc, doc, Timestamp } from "firebase/firestore";
import { impactSource, watchMember } from "../src/features/impact/impactSource.js";

test("a reviewed contribution reaches a focused member in either mode and can be revoked", async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.match(host ?? "", /^127\.0\.0\.1:\d+$/);
  const projectId = "demo-impact-" + randomUUID().slice(0,8);
  const content = await readFile(new URL("../docs/firestore.rules",import.meta.url),"utf8");
  const response = await fetch("http://"+host+"/emulator/v1/projects/"+projectId+":securityRules", {
    method:"PUT", redirect:"error", body:JSON.stringify({rules:{files:[{content}]}}),
  });
  assert.ok(response.ok, await response.text());
  const apps = [];
  function client(uid) {
    const app = initializeApp({projectId}, randomUUID());
    apps.push(app);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]), {
      mockUserToken: uid === "owner" ? "owner" : {sub:uid},
    });
    return db;
  }
  const root = client("owner"), member = client("helper");
  const directory = await mkdtemp(tmpdir()+"/rifq-review-");
  const review = directory+"/review.json";
  const save = rescued => writeFile(review, JSON.stringify({
    project:projectId, sos:{case1:{rescued,helpers:["helper","helper"]}},
    adoptions:[],reunions:[],exclude:[],
  }));
  const results = [];
  let child, error = "";
  const stops = [];
  async function until(condition) {
    for(let i=0;i<300;i++) {
      if(condition()) return;
      if(child && child.exitCode !== null) break;
      await wait(100);
    }
    assert.fail(error + JSON.stringify(results));
  }
  try {
    for (const demo of [true,false]) {
      assert.equal(impactSource("impactMembers/helper", demo, "helper"), "member");
      const index = results.push(null)-1;
      stops.push(watchMember(member,"helper",result=>{results[index]=result}));
    }
    await until(()=>results.every(r=>r?.missing));
    const now = Date.now();
    await setDoc(doc(root,"sos/case1"), {ownerId:"reporter",status:"resolved",outcome:"rescued",
      createdAt:Timestamp.fromMillis(now-5000),resolvedAt:Timestamp.fromMillis(now)});
    await setDoc(doc(root,"sos/case1/offers/helper"), {helperId:"helper",assistanceType:"rescue",
      createdAt:Timestamp.fromMillis(now-2000)});
    await setDoc(doc(root,"sosClosures/key1"),{reportId:"case1",ownerId:"reporter"});
    await setDoc(doc(root,"helperStats/helper/results/key1"),{rated:false});
    await save(false);
    child=spawn(process.execPath,["scripts/watch-impact.mjs",review,"--publish="+projectId],
      {env:{...process.env,IMPACT_EMULATOR_PROJECT:projectId}});
    child.stderr.on("data",line=>{error+=line});
    for(const rescued of [0,1,0]) {
      if(results[0]?.data) await save(Boolean(rescued));
      await until(()=>results.every(r=>r?.data?.rescues===rescued && r.data.cases===1));
    }
  } finally {
    child?.kill();
    for (const stop of stops) stop();
    await Promise.all(apps.map(deleteApp));
    await unlink(review).catch(()=>{});
    await rmdir(directory);
  }
});
