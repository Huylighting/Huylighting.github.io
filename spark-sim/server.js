// Read-only Art-Net -> WebSocket bridge. This server never sends ArtDMX/DMX.
const dgram = require("node:dgram");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const WebSocket = require("ws");
const ROOT = __dirname, HTTP_PORT = Number(process.env.HTTP_PORT || 8080), ARTNET_PORT = 6454;
const mime = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
const server = http.createServer((req,res) => {
  const pathname = decodeURIComponent((req.url || "/").split("?")[0]);
  const file = path.resolve(ROOT, "." + (pathname === "/" ? "/index.html" : pathname));
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT,"index.html")) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end("Not found");}res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","X-Content-Type-Options":"nosniff"});res.end(data);});
});
const wss = new WebSocket.Server({server,path:"/ws"});
function broadcast(payload){const text=JSON.stringify(payload);for(const client of wss.clients)if(client.readyState===WebSocket.OPEN)client.send(text);}
const udp = dgram.createSocket({type:"udp4",reuseAddr:true});
udp.on("message",(packet)=>{
  if(packet.length<18 || packet.subarray(0,8).toString("ascii")!=="Art-Net\0")return;
  const opcode=packet.readUInt16LE(8); if(opcode!==0x5000)return; // ArtDMX only; ignore all other Art-Net opcodes
  const protocolVersion=packet.readUInt16BE(10); if(protocolVersion<14)return;
  const universe=packet.readUInt16LE(14), length=packet.readUInt16BE(16);
  if(length<2 || length>512 || packet.length<18+length)return;
  broadcast({type:"dmx",universe,sequence:packet[12],data:Array.from(packet.subarray(18,18+length))});
});
udp.on("error",err=>console.error("Art-Net UDP:",err.message));
server.on("error",err=>{console.error("Web server:",err.message,"- the app may already be running.");setTimeout(()=>process.exit(1),10000);});
wss.on("error",()=>{});
server.listen(HTTP_PORT,"127.0.0.1",()=>{const url="http://127.0.0.1:"+HTTP_PORT;console.log("Web UI: "+url+" (close this window to quit)");
  // packaged .exe: open the default browser
  if(process.pkg&&process.platform==="win32")require("node:child_process").spawn("cmd",["/c","start","",url],{detached:true,stdio:"ignore"}).unref();});
udp.bind(ARTNET_PORT,"0.0.0.0",()=>console.log("Listening for ArtDMX on UDP "+ARTNET_PORT+" (receive only)"));
function shutdown(){udp.close();server.close(()=>process.exit(0));}
process.on("SIGINT",shutdown);process.on("SIGTERM",shutdown);