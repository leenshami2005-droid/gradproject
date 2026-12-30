import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {randomBytes} from "node:crypto";
import {homedir} from "node:os";
import {resolve,join,sep} from "node:path";
import {mkdir,readFile,writeFile,rename,stat} from "node:fs/promises";
import {createInterface} from "node:readline";
import {accounts,dataset} from "./data.mjs";
import {publish,subscribe} from "./impact.mjs";

const env=process.env;
const [mode,project,action,confirmation]=process.argv.slice(2);
assert.ok(["seed","watch","cleanup","verify","exercise"].includes(action),"Choose seed, watch, verify or cleanup");
const local=mode==="local";
const home=join(homedir(),".rifq-pilot");
const dir=join(home,project||"invalid");
const config={projectId:project};
if(local){
  assert.equal(project,"demo-rifq-pilot");
  assert.equal(env.FIRESTORE_EMULATOR_HOST,"127.0.0.1:8080");
  assert.equal(env.FIREBASE_AUTH_EMULATOR_HOST,"127.0.0.1:9099");
}else{
  assert.equal(mode,"hosted");
  assert.match(project,/^rifq-pilot-[a-z0-9-]{3,19}$/);
  assert.equal(env.RIFQ_APPROVED_PILOT,project,"Explicit project approval required");
  assert.ok(!env.FIRESTORE_EMULATOR_HOST&&!env.FIREBASE_AUTH_EMULATOR_HOST&&!env.FIREBASE_CONFIG);
  assert.ok(env.GOOGLE_APPLICATION_CREDENTIALS && !resolve(env.GOOGLE_APPLICATION_CREDENTIALS).startsWith(process.cwd()+sep));
}
const require=createRequire(import.meta.url);
const {initializeApp,cert,deleteApp}=require("firebase-admin/app");
const {getAuth}=require("firebase-admin/auth");
const {getFirestore}=require("firebase-admin/firestore");
if(!local){
  const key=JSON.parse(await readFile(env.GOOGLE_APPLICATION_CREDENTIALS,"utf8"));
  assert.equal(key.project_id,project);
  config.credential=cert(key);
}
const app=initializeApp(config);
const db=getFirestore(app),auth=getAuth(app);
const marker=db.doc("pilotState/current");
const credentials=join(dir,"credentials.json"), reviewFile=join(dir,"review.json");
const read=async file=>JSON.parse(await readFile(file,"utf8"));
async function write(file,value){
  const temp=file+"."+randomBytes(6).toString("hex");
  await writeFile(temp,JSON.stringify(value,null,2)+"\n",{mode:0o600,flag:"wx"});
  await rename(temp,file);
}
async function lookup(uid){
  try{return await auth.getUser(uid)}
  catch(e){if(e.code!=="auth/user-not-found")throw e}
}
function owned(user,a,state){
  assert.equal(user.email,a.email);
  assert.equal(user.customClaims?.pilotRun,state.run,"Foreign Auth identity");
  assert.equal(user.uid,a.uid);
}
async function prepare(){
  await mkdir(dir,{recursive:true,mode:0o700});
  assert.equal((await stat(dir)).mode&0o077,0);
  const guard=await marker.get();
  let state;
  try{state=await read(credentials)}
  catch(e){
    if(e.code!=="ENOENT"||action!=="seed"||guard.exists) throw e;
    const run=randomBytes(4).toString("hex"),list=accounts(run,local);
    const admin=local?list.at(-1).uid:env.RIFQ_PILOT_ADMIN_UID;
    assert.ok(admin && !admin.includes("/"),"Set an existing dedicated operator UID");
    state={project,run,admin,anchor:Date.now(),accounts:list};
    const {review}=dataset(state);
    await writeFile(credentials,JSON.stringify(state,null,2)+"\n",{flag:"wx",mode:0o600});
    await write(reviewFile,review);
  }
  assert.equal(state.project,project);
  if(!local){
    assert.equal(state.admin,env.RIFQ_PILOT_ADMIN_UID);
    assert.ok(await lookup(state.admin));
    assert.equal((await db.doc("administrators/"+state.admin).get()).get("active"),true);
  }
  if(guard.exists)assert.equal(guard.get("run"),state.run);
  else assert.equal(action,"seed","No pilot marker");
  return {state,guard};
}
async function seed(state,guard){
  if(!guard.exists){
    const allowed=local?[]:["administrators"];
    for(const c of await db.listCollections())assert.ok(allowed.includes(c.id),"Start with an empty dedicated pilot");
    const users=await auth.listUsers(1000);
    assert.ok(!users.pageToken);
    for(const u of users.users)if(local||u.uid!==state.admin){
      const a=state.accounts.find(a=>a.uid===u.uid);
      assert.ok(a,"Unexpected Auth user");
      owned(u,a,state);
    }
  }
  for(const a of state.accounts){
    const user=await lookup(a.uid);
    if(user)owned(user,a,state);
    else{
      assert.ok(!guard.exists,"Seed identity missing. Refusing to overwrite live data");
      await auth.createUser({uid:a.uid,email:a.email,password:a.password,displayName:a.name,emailVerified:true,disabled:true});
      await auth.setCustomUserClaims(a.uid,{pilotRun:state.run});
    }
  }
  if(!guard.exists){
    const {docs}=dataset(state);
    const batch=db.batch();
    for(const [path,data] of docs) batch.create(db.doc(path),data);
    batch.create(marker,{run:state.run,paths:[...docs.keys()]});
    await batch.commit();
  }
  const result=await publish(db,await read(reviewFile),state.run);
  if(!state.ready || !guard.exists){
    for(const a of state.accounts)await auth.updateUser(a.uid,{disabled:false});
    state.ready=true;
    await write(credentials,state);
  }
  console.log("Pilot ready",project,state.run,credentials,result.stats,result.summary);
}

// Strict reset for an untouched seed. Never remove live additions or an existing operator.
async function cleanup(state,guard){
  assert.equal(confirmation,"--remove="+state.run,"Check the run ID in your private manifest");
  const paths=new Set(guard.get("paths"));
  const accounts=[];
  for(const a of state.accounts){
    const u=await lookup(a.uid);
    if(u){owned(u,a,state);accounts.push(u)}
  }
  const batch=db.batch();
  async function inspect(collection){
    const snapshot=await collection.get();
    for(const d of snapshot.docs){
      const path=d.ref.path;
      if(!local&&path==="administrators/"+state.admin) continue;
      if(path===marker.path)continue;
      if(path==="pilotState/review") assert.equal(d.get("run"),state.run);
      else if(paths.delete(path)) assert.ok(d.updateTime.isEqual(guard.updateTime),"Edited seed: "+path);
      else assert.ok(["impact","impactMembers"].includes(collection.id) && d.get("pilotRun")===state.run,"Unexpected document "+path);
      batch.delete(d.ref,{lastUpdateTime:d.updateTime});
      for(const child of await d.ref.listCollections())await inspect(child);
    }
    // Firestore allows subcollections whose parent document does not exist.
    const actual=new Set(snapshot.docs.map(d=>d.id));
    for(const ref of await collection.listDocuments())if(!actual.has(ref.id))
      for(const child of await ref.listCollections())await inspect(child);
  }
  for(const c of await db.listCollections()) await inspect(c);
  assert.equal(paths.size,0,"Seed documents missing");
  batch.delete(marker,{lastUpdateTime:guard.updateTime});
  await batch.commit();
  for(const u of accounts)await auth.deleteUser(u.uid);
  console.log("Removed untouched seed. Retain the private file for reproducible local tests.");
}

async function watch(state){
  const input=createInterface({input:process.stdin});
  let queue=Promise.resolve(),timer;
  function refresh(operation){
    queue=queue.then(async()=>{
      const review=await read(reviewFile);
      assert.equal(review.project,project);
      const result=await publish(db,review,state.run,operation);
      if(operation)await write(reviewFile,result.review);
      console.log("Published",result.stats,"Review candidates",JSON.stringify(result.pending));
    }).catch(error=>{console.error("Publication failed",error.message);if(!operation)timer=setTimeout(()=>refresh(),10000)});
  }
  const stop=subscribe(db,()=>{clearTimeout(timer);timer=setTimeout(()=>refresh(),1200)},error=>{
    console.error("Listener stopped",error.message);process.exitCode=1;input.close();
  });
  console.log("After independent verification enter sos ID, adoption ID, or reunion LOST_ID [FOUND_ID]. Type refresh or quit.");
  try{
    for await(const line of input){
      const words=line.trim().split(/\s+/);
      if(words[0]==="quit")break;
      refresh(words[0]==="refresh"?undefined:words);
    }
  }finally{stop();clearTimeout(timer);await queue}
}

try{
  const {state,guard}=await prepare();
  if(action==="seed")await seed(state,guard);
  if(action==="cleanup")await cleanup(state,guard);
  if(action==="watch")await watch(state);
  if(action==="exercise"){
    assert.ok(local && confirmation==="--disposable","Local disposable test only");
    const {exercise}=await import("./exercise.mjs");
    await exercise(state,db);
  }
  if(action==="verify"){
    assert.ok(local,"Login integration tests run only against the local emulator");
    const {verify}=await import("./verify.mjs");
    await verify(state,db,reviewFile);
  }
}finally{await db.terminate();await deleteApp(app)}
