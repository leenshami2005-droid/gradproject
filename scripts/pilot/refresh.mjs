// Hosted publisher only. No Auth access, seed manifest or participant passwords.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {publish,subscribe} from "./impact.mjs";

const require=createRequire(import.meta.url);
const {initializeApp,deleteApp}=require("firebase-admin/app");
const {getFirestore}=require("firebase-admin/firestore");
const {PILOT_PROJECT:projectId,PILOT_RUN:run,FIRESTORE_EMULATOR_HOST:host}=process.env;
if(host){
  assert.equal(host,"127.0.0.1:8080");
  assert.equal(projectId,"demo-rifq-pilot");
}else{
  assert.match(projectId,/^rifq-pilot-[a-z0-9-]{3,19}$/);
}
assert.match(run,/^[a-f0-9]{8}$/);
const app=initializeApp({projectId});
const db=getFirestore(app);
const refresh=()=>publish(db,null,run);
try{
  await refresh();
  console.log("Pilot statistics synchronized");
  if(process.argv[2]==="live"){
    let timer,stop,finish,queue=Promise.resolve();
    try{
      await new Promise((resolve,reject)=>{
        finish=setTimeout(resolve,45*60000);
        const schedule=()=>{
          clearTimeout(timer);
          timer=setTimeout(()=>{queue=queue.then(refresh).catch(reject)},1500);
        };
        stop=subscribe(db,schedule,reject);
      });
    }finally{
      stop?.();
      clearTimeout(timer);
      clearTimeout(finish);
      await queue;
    }
  }
}finally{
  await db.terminate();
  await deleteApp(app);
}
