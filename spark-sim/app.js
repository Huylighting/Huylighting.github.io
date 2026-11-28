(() => {
  const $ = id => document.getElementById(id);
  const canvas = $("sparkCanvas"), ctx = canvas.getContext("2d");
  const state = { particles: [], frames: 0, testing: false, socket: null, dmx: new Uint8Array(512), lastPacket: 0 };
  const ch1Level = value => value < 16 ? 0 : Math.min(10, Math.floor((value - 16) / 24) + 1);
  const ch2Mode = value => value >= 240 ? "HEAT" : value >= 60 && value <= 80 ? "PURGE" : value >= 20 && value <= 40 ? "STOP" : value <= 10 ? "OFF" : "IDLE";
  const machineCount = () => Math.max(1, Math.min(12, Number($("machineCount").value) || 1));
  const startAddress = () => Math.max(1, Math.min(512, Number($("startAddress").value) || 1));
  function resize() { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(r.width*d); canvas.height = Math.round(r.height*d); ctx.setTransform(d,0,0,d,0,0); }
  function machineData(index) { const offset = startAddress()-1 + index*2; const a = offset < 512 ? state.dmx[offset] : 0, b = offset+1 < 512 ? state.dmx[offset+1] : 0; const mode = ch2Mode(b); const heater = mode === "HEAT"; const level = ch1Level(a); const emergency = mode === "STOP"; return {address:offset+1,ch1:a,ch2:b,mode,heater,level,emergency,spraying:heater && level>0 && !emergency}; }
  function selected() { return machineData(0); }
  function renderTelemetry() {
    const m=selected(); $("selectedMachine").textContent="Máy 1"; $("ch1Value").innerHTML=m.ch1+' <small>/ 255</small>'; $("ch2Value").innerHTML=m.ch2+' <small>/ 255</small>';
    $("heaterState").textContent=m.heater?"ĐANG SẤY":"TẮT"; $("heaterState").className=m.heater?"state-on":"muted"; $("levelState").textContent=m.level+" / 10";
    $("machineState").textContent=m.emergency?"DỪNG KHẨN":m.spraying?"ĐANG PHUN":m.mode==="PURGE"?"XẢ HẠT":m.heater?"ĐANG SẤY":"SẴN SÀNG";
    $("ch1Bar").style.width=(m.ch1/255*100)+"%"; $("ch2Bar").style.width=(m.ch2/255*100)+"%";
    $("stageState").textContent=m.emergency?"DỪNG KHẨN":m.spraying?"ĐANG PHUN":m.heater?"ĐANG SẤY":"ĐANG CHỜ";
    $("stageState").classList.toggle("active",m.spraying||m.heater);
    $("canvasHint").style.display=(m.spraying||state.testing)?"none":"grid";
    $("canvasHint").textContent=m.heater?"Đang sấy — chưa có lệnh phun":"Bật TEST để xem hiệu ứng";
    $("particleCount").textContent=state.particles.length+" hạt sáng";
    const rows=$("machineRows"); rows.innerHTML="";
    for(let i=0;i<machineCount();i++){const d=machineData(i),tr=document.createElement("tr");const status=d.emergency?"DỪNG KHẨN":d.spraying?"ĐANG PHUN":d.heater?"ĐANG SẤY":d.mode==="PURGE"?"XẢ HẠT":"SẴN SÀNG";tr.innerHTML='<td>Máy '+(i+1)+'</td><td>'+d.address+'–'+(d.address+1)+'</td><td>'+d.ch1+'</td><td>'+d.ch2+'</td><td class="'+(d.heater?'state-on':'state-off')+'">'+(d.heater?'BẬT':'TẮT')+'</td><td class="'+(d.emergency?'state-stop':d.spraying?'state-on':'state-off')+'">'+status+'</td>';rows.appendChild(tr);}
  }
  function burst(level) { const rect=canvas.getBoundingClientRect(), count=7+level*4, x=rect.width*(.28+Math.random()*.44), y=rect.height*.79; for(let i=0;i<count;i++){const angle=(-Math.PI/2)+(Math.random()-.5)*1.15,speed=1.2+Math.random()*(1.8+level*.35);state.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:45+Math.random()*35,max:80,size:1+Math.random()*1.8,hue:30+Math.random()*28});}}
  function animate(){const w=canvas.clientWidth,h=canvas.clientHeight;ctx.clearRect(0,0,w,h);const m=selected();if((state.testing||m.spraying)&&++state.frames%5===0)burst(state.testing?6:m.level);for(let i=state.particles.length-1;i>=0;i--){const p=state.particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.045;p.vx*=.995;p.life--;const alpha=Math.max(0,p.life/p.max);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*3,p.y-p.vy*3);ctx.strokeStyle='hsla('+p.hue+',100%,65%,'+alpha+')';ctx.lineWidth=p.size;ctx.shadowBlur=12;ctx.shadowColor='#ffad45';ctx.stroke();ctx.shadowBlur=0;if(p.life<=0||p.y>h+10)state.particles.splice(i,1);}requestAnimationFrame(animate);}
  function connect(){if(state.socket&&state.socket.readyState===WebSocket.OPEN)return;const protocol=location.protocol==="https:"?"wss:":"ws:";const url=protocol+"//"+location.host+"/ws";try{const ws=new WebSocket(url);state.socket=ws;ws.onopen=()=>{$("connectionText").textContent="WebSocket đã kết nối";$("connectionDot").parentElement.classList.add("connected");};ws.onmessage=e=>{try{const msg=JSON.parse(e.data);if(msg.type==="dmx"&&Number(msg.universe)===Number($("universe").value)){const data=Uint8Array.from(msg.data||[]);state.dmx.fill(0);state.dmx.set(data.slice(0,512));state.lastPacket=Date.now();renderTelemetry();}}catch(err){console.warn("Gói dữ liệu không hợp lệ",err);}};ws.onerror=()=>{$("connectionText").textContent="Không kết nối được — hãy chạy Node.js local";};ws.onclose=()=>{$("connectionText").textContent="Chưa kết nối · dùng TEST hoặc chạy Node.js";$("connectionDot").parentElement.classList.remove("connected");};}catch(e){$("connectionText").textContent="WebSocket không khả dụng";}}
  $("testButton").addEventListener("click",()=>{state.testing=true;state.dmx.fill(0);state.dmx[0]=160;state.dmx[1]=250;renderTelemetry();$("connectionText").textContent="TEST đang chạy · dữ liệu giả lập";});
  $("stopButton").addEventListener("click",()=>{state.testing=false;state.dmx.fill(0);state.particles=[];renderTelemetry();});
  $("connectButton").addEventListener("click",connect);
  $("disconnectButton").addEventListener("click",()=>{if(state.socket)state.socket.close();state.socket=null;});
  ["machineCount","universe","startAddress"].forEach(id=>$(id).addEventListener("change",renderTelemetry));
  window.addEventListener("resize",resize);resize();renderTelemetry();animate();
  if(location.protocol!=="file:")connect();
})();