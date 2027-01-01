// No production config, credential discovery or general-purpose import path.
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, getDocs } from "firebase/firestore";
import { directory, saveStore } from "../src/features/stores/stores.js";

const host = process.env.FIRESTORE_EMULATOR_HOST || "";
const port = Number(host.split(":")[1]);
const uid = process.env.RIFQ_DEMO_ADMIN_UID || "";
if (!/^127\.0\.0\.1:[0-9]{1,5}$/.test(host) || port<1 || port>65535 ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || uid==="owner") {
  throw new Error("Set FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 and RIFQ_DEMO_ADMIN_UID to a local admin UID.");
}
const app = initializeApp({projectId:"demo-rifq",apiKey:"demo-only"});
try {
  const db = getFirestore(app);
  connectFirestoreEmulator(db,"127.0.0.1",port,{mockUserToken:{sub:uid}});
  const existing = await getDocs(directory(db,true));
  const names = new Set(existing.docs.map(d=>d.data().name));
  for (const [index,keys] of [["food","cats"],["birds","supplies"],["fish"]].entries()) {
    const name = "متجر افتراضي للاختبار " + (index+1);
    if (names.has(name)) continue;
    await saveStore(db,uid,{name,area:"منطقة تجريبية",address:"عنوان وهمي للتجربة فقط",
      description:"بيانات خيالية لا تمثل نشاطاً تجارياً",categories:keys,active:index!==2,
      location:{latitude:31.9+index/100,longitude:35.9}});
    console.log("Seeded",name);
  }
} finally {
  await deleteApp(app);
}
