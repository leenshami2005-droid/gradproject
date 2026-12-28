// Keep firebase.json and the emulator administration hub bound to loopback.
// Forward only the two SDK ports, only while this process is running.
import { createServer, createConnection, isIPv4 } from "node:net";
import { networkInterfaces } from "node:os";

const host = process.env.EXPO_PUBLIC_RIFQ_EMULATOR_HOST;
const phones = process.argv.slice(2);
function privateAddress(ip) {
  return isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
}
if (!privateAddress(host) || !Object.values(networkInterfaces()).flat().some(i => i.address === host) ||
    !phones.length || !phones.every(privateAddress)) {
  console.error("Set EXPO_PUBLIC_RIFQ_EMULATOR_HOST to the Mac Wi-Fi IPv4 and pass each phone's private IPv4 as an argument.");
  process.exit(1);
}
const allowed = new Set([host, ...phones]);
for (const port of [9099, 8080]) {
  const server = createServer(client => {
    if (!allowed.has(client.remoteAddress)) {
      client.destroy();
      return;
    }
    console.log("Connection from",client.remoteAddress,"on",port);
    const upstream = createConnection({host:"127.0.0.1",port});
    client.on("error",()=>upstream.destroy());
    upstream.on("error",error=>{
      console.error("Check the local emulator on",port,error.code);
      client.destroy();
    });
    client.on("close",()=>upstream.destroy());
    upstream.on("close",()=>client.destroy());
    client.pipe(upstream).pipe(client);
  });
  server.on("error",error=>{
    console.error("Cannot listen on",host,port,error.message);
    process.exit(1);
  });
  server.listen(port,host,()=>console.log("Trusted Wi-Fi only. Listening on http://"+host+":"+port));
}
