(() => {
  const $ = id => document.getElementById(id);
  const state = { objects: [], selected: null, nextId: 1, view: "both", grid: true, labels: true, running: false, sparks: [], cue: 1, elapsed: 0, lastFrame: 0, drag: null };
  const colors = { moving: 0x55c7e9, wash: 0xb69cff, bar: 0xd0a7ff, spark: 0xf2ad54, haze: 0x8ac8b5, truss: 0x8295a8, ledwall: 0x4e9bb7 };
  const labels = { moving:"Moving Head", wash:"LED Wash", bar:"LED Bar", spark:"Sparkular", haze:"Haze", truss:"Truss", ledwall:"LED Wall" };
  const symbols = { moving:"✳", wash:"◉", bar:"▥", spark:"✦", haze:"≋", truss:"▤", ledwall:"▰" };
  const sceneHost = $("sceneHost"), topCanvas = $("topCanvas"), topCtx = topCanvas.getContext("2d");
  let scene, camera, renderer, raycaster, pointer, floor, stageGroup, fixtureGroup, particleGroup, animationFrame = 0;
  let importedStage = null;
  let orbit = { yaw: .68, pitch: .95, distance: 15, targetY: 1.1 }, draggingOrbit = null;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const toast=(message)=>{const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),1900);};
  function makeObject(type,x,z){
    const id=state.nextId++, count=state.objects.filter(o=>o.type===type).length+1;
    const obj={id,type,name:labels[type]+" "+String(count).padStart(2,"0"),x:x??((count%4-1.5)*2.3),y:type==="moving"?3.4:type==="spark"?0.08:1,z:z??(type==="spark"?2.5:-1.8),rx:0,ry:0,rz:0,color:colors[type]||0x55c7e9,intensity:80,density:65,height:4,active:false};
    state.objects.push(obj);createMesh(obj);selectObject(id);renderLists();drawTop();$("objectCount").textContent="OBJECTS: "+state.objects.length;toast(obj.name+" đã được thêm");return obj;
  }
  function init3D(){
    if(!window.THREE){$("sceneLoading").textContent="Không tải được thư viện 3D. Kiểm tra kết nối Internet.";return;}
    const T=window.THREE;scene=new T.Scene();scene.background=new T.Color(0x080e15);scene.fog=new T.Fog(0x080e15,22,48);
    camera=new T.PerspectiveCamera(43,1,.1,100);renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;sceneHost.appendChild(renderer.domElement);
    scene.add(new T.HemisphereLight(0x9dbbd0,0x202632,1.1));const key=new T.DirectionalLight(0xffffff,1.2);key.position.set(-5,10,7);key.castShadow=true;scene.add(key);
    stageGroup=new T.Group();fixtureGroup=new T.Group();particleGroup=new T.Group();scene.add(stageGroup,fixtureGroup,particleGroup);
    const floorMat=new T.MeshStandardMaterial({color:0x18232d,roughness:.9,metalness:.1});floor=new T.Mesh(new T.PlaneGeometry(22,16),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.06;floor.receiveShadow=true;stageGroup.add(floor);
    const grid=new T.GridHelper(22,22,0x456174,0x263746);grid.position.y=-.045;grid.name="grid";stageGroup.add(grid);
    const deck=new T.Mesh(new T.BoxGeometry(14,.22,8),new T.MeshStandardMaterial({color:0x293642,roughness:.8}));deck.position.set(0,.06,0);deck.receiveShadow=true;stageGroup.add(deck);
    const front=new T.Mesh(new T.BoxGeometry(14,.25,.15),new T.MeshStandardMaterial({color:0x6c8291,metalness:.6,roughness:.35}));front.position.set(0,-.08,4.05);stageGroup.add(front);
    const trussMat=new T.MeshStandardMaterial({color:0x8295a4,metalness:.72,roughness:.35});
    const beam=(a,b,r=.055)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=new T.Vector3().subVectors(B,A);const m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),8),trussMat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;stageGroup.add(m);};
    const z=-3.1,y=5.3,w=13.5;beam([-w/2,y,z],[w/2,y,z]);beam([-w/2,y,z-0.12],[-w/2,y,z+0.12]);beam([w/2,y,z-0.12],[w/2,y,z+0.12]);beam([-w/2,y,z],[ -w/2,0,z]);beam([w/2,y,z],[w/2,0,z]);
    for(let i=0;i<14;i++){const x=-6.5+i;beam([x,y,z-.13],[x+.5,y,z+.13],.018);beam([x,y,z+.13],[x+.5,y,z-.13],.018);}
    const back=new T.Mesh(new T.BoxGeometry(9,3.6,.16),new T.MeshStandardMaterial({color:0x123449,emissive:0x071b2b,roughness:.45}));back.position.set(0,2, -3.8);stageGroup.add(back);
    const screen=new T.Mesh(new T.PlaneGeometry(8.6,3.2),new T.MeshBasicMaterial({color:0x0a2638}));screen.position.set(0,2,-3.7);stageGroup.add(screen);
    raycaster=new T.Raycaster();pointer=new T.Vector2();resize3D();$("sceneLoading").remove();
    renderer.domElement.addEventListener("pointerdown",onSceneDown);renderer.domElement.addEventListener("pointermove",onSceneMove);renderer.domElement.addEventListener("pointerup",()=>draggingOrbit=null);renderer.domElement.addEventListener("wheel",e=>{orbit.distance=clamp(orbit.distance+e.deltaY*.012,7,28);},{passive:true});
    sceneHost.addEventListener("pointerdown",e=>{if(e.target===renderer.domElement)draggingOrbit={x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch};});
    window.addEventListener("pointermove",e=>{if(draggingOrbit){orbit.yaw=draggingOrbit.yaw-(e.clientX-draggingOrbit.x)*.006;orbit.pitch=clamp(draggingOrbit.pitch+(e.clientY-draggingOrbit.y)*.005,.25,1.45);}});
    window.addEventListener("resize",resize3D);
  }
  function resize3D(){if(!renderer||!camera)return;const r=sceneHost.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
  function createMesh(obj){
    if(!scene)return;const T=THREE,group=new T.Group();group.userData.fixtureId=obj.id;const color=obj.color;
    if(obj.type==="moving"||obj.type==="wash"){
      const base=new T.Mesh(new T.CylinderGeometry(.34,.42,.28,20),new T.MeshStandardMaterial({color:0x293946,metalness:.65,roughness:.35}));base.position.y=.15;group.add(base);
      const head=new T.Mesh(new T.BoxGeometry(.42,.65,.5),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.12,metalness:.45,roughness:.3}));head.position.y=.62;head.name="head";group.add(head);
      const lens=new T.Mesh(new T.CircleGeometry(.15,24),new T.MeshBasicMaterial({color:0xbdefff}));lens.position.set(0,.63,.256);group.add(lens);
      const cone=new T.Mesh(new T.ConeGeometry(.62,2.5,24,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.075,side:T.DoubleSide,depthWrite:false}));cone.position.set(0,-.9,0);cone.rotation.x=Math.PI;cone.name="beam";group.add(cone);
    }else if(obj.type==="spark"){
      const base=new T.Mesh(new T.CylinderGeometry(.22,.3,.45,16),new T.MeshStandardMaterial({color:0x40464b,metalness:.7,roughness:.38}));base.position.y=.22;group.add(base);
      const rim=new T.Mesh(new T.TorusGeometry(.19,.035,8,20),new T.MeshStandardMaterial({color:0xf2ad54,emissive:0x6e3508,emissiveIntensity:.3}));rim.rotation.x=Math.PI/2;rim.position.y=.46;group.add(rim);
      const glow=new T.PointLight(0xffa84c,0,5);glow.position.y=.8;glow.name="glow";group.add(glow);
    }else if(obj.type==="ledwall"){
      const wall=new T.Mesh(new T.BoxGeometry(5,2.5,.18),new T.MeshStandardMaterial({color:0x123b51,emissive:0x0b3146,emissiveIntensity:.8}));wall.position.y=1.3;group.add(wall);
      for(let i=0;i<12;i++){const line=new T.Mesh(new T.BoxGeometry(.012,2.35,.01),new T.MeshBasicMaterial({color:0x4cb8d9,transparent:true,opacity:.35}));line.position.set(-2.3+i*.42,1.3,.1);group.add(line);}
    }else if(obj.type==="truss"){
      const mat=new T.MeshStandardMaterial({color:0x8295a4,metalness:.8,roughness:.3});const bar=new T.Mesh(new T.BoxGeometry(4,.12,.12),mat);bar.position.y=.1;group.add(bar);
      for(let i=0;i<7;i++){const x=-1.8+i*.6;const v=new T.Mesh(new T.BoxGeometry(.035,.25,.035),mat);v.position.set(x,.1,0);group.add(v);}
    }else if(obj.type==="bar"){
      const bar=new T.Mesh(new T.BoxGeometry(1.8,.12,.2),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.5}));bar.position.y=.35;group.add(bar);
      for(let i=0;i<8;i++){const p=new T.Mesh(new T.SphereGeometry(.07,8,8),new T.MeshBasicMaterial({color:0xe6d9ff}));p.position.set(-.78+i*.22,.35,.13);group.add(p);}
    }else{const cloud=new T.Mesh(new T.SphereGeometry(.7,12,8),new T.MeshBasicMaterial({color:0x93cbbd,transparent:true,opacity:.12,wireframe:true}));cloud.position.y=1;group.add(cloud);}
    group.position.set(obj.x,obj.y,obj.z);group.rotation.set(rad(obj.rx),rad(obj.ry),rad(obj.rz));group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.fixtureId=obj.id;}});fixtureGroup.add(group);obj.mesh=group;obj.meshes=group.children;
  }
  const rad=d=>d*Math.PI/180;
  function syncMesh(obj){if(!obj.mesh)return;obj.mesh.position.set(obj.x,obj.y,obj.z);obj.mesh.rotation.set(rad(obj.rx),rad(obj.ry),rad(obj.rz));obj.mesh.traverse(o=>{if(o.name==="beam")o.visible=obj.type==="moving"||obj.type==="wash";if(o.name==="glow")o.intensity=obj.active?obj.intensity/18:0;});}
  function onSceneDown(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(fixtureGroup.children,true);if(hits.length){let g=hits[0].object;while(g.parent&&g.userData.fixtureId===undefined)g=g.parent;if(g.userData.fixtureId!==undefined)selectObject(g.userData.fixtureId);}}
  function onSceneMove(){}
  function updateCamera(){if(!camera)return;const cp=Math.cos(orbit.pitch);camera.position.set(orbit.targetY+orbit.distance*Math.sin(orbit.yaw)*cp,orbit.targetY+orbit.distance*Math.sin(orbit.pitch),orbit.distance*Math.cos(orbit.yaw)*cp);camera.lookAt(0,1.1,0);}
  function animate3D(){animationFrame=requestAnimationFrame(animate3D);if(!renderer)return;updateCamera();const t=performance.now()*.001;state.objects.forEach(o=>{if(o.mesh){const beam=o.mesh.getObjectByName("beam");if(beam){beam.material.opacity=o.active?.13:.045;beam.rotation.z=Math.sin(t*.7+o.id)*.08;}const head=o.mesh.getObjectByName("head");if(head)head.rotation.y=Math.sin(t*.8+o.id)*.22;}});updateSparks3D();renderer.render(scene,camera);}
  function emitSparks(obj){if(!obj||obj.type!=="spark")return;const n=Math.round(obj.density*.7);for(let i=0;i<n;i++){const angle=(Math.random()-.5)*.72,speed=1.4+Math.random()*2.3;state.sparks.push({x:obj.x+(Math.random()-.5)*.12,y:.55,z:obj.z+(Math.random()-.5)*.12,vx:Math.sin(angle)*speed*.22,vy:speed*(.65+obj.height*.09),vz:Math.cos(angle)*speed*.18,life:1,max:1.2+Math.random()*.8});}}
  function updateSparks3D(){if(!scene)return;const T=THREE,dt=.016;for(let i=state.sparks.length-1;i>=0;i--){const p=state.sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=3.2*dt;p.life-=dt;if(!p.mesh){const m=new T.Mesh(new T.SphereGeometry(.025,5,5),new T.MeshBasicMaterial({color:0xffc36d}));particleGroup.add(m);p.mesh=m;}p.mesh.position.set(p.x,p.y,p.z);p.mesh.material.opacity=Math.max(0,p.life/p.max);p.mesh.material.transparent=true;if(p.life<=0||p.y<.05){particleGroup.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();state.sparks.splice(i,1);}}}
  function selectObject(id){state.selected=id;const obj=state.objects.find(o=>o.id===id);$("emptySelection").hidden=!!obj;$("propertyEditor").hidden=!obj;$("selectedType").textContent=obj?obj.type.toUpperCase():"NO SELECTION";$("selectionHint").textContent=obj?obj.name+" · ID "+String(obj.id).padStart(3,"0"):"Chọn thiết bị trong sân khấu hoặc Fixture List";if(obj){$("selectedName").textContent=obj.name;$("selectedId").textContent="Fixture ID · "+String(obj.id).padStart(3,"0");$("selectedSymbol").textContent=symbols[obj.type];["posX","posY","posZ"].forEach((id,i)=>$(id).value=[obj.x,obj.y,obj.z][i].toFixed(1));["rotX","rotY","rotZ"].forEach((id,i)=>$(id).value=[obj.rx,obj.ry,obj.rz][i]);$("fixtureColor").value="#"+obj.color.toString(16).padStart(6,"0");$("intensity").value=obj.intensity;$("intensityOut").textContent=obj.intensity+"%";$("density").value=obj.density;$("densityOut").textContent=obj.density+"%";$("sparkHeight").value=obj.height;$("heightOut").textContent=obj.height.toFixed(1)+" m";$("sparkProperties").hidden=obj.type!=="spark";}renderLists();drawTop();}
  function renderLists(){const list=$("fixtureList");list.innerHTML="";state.objects.forEach(o=>{const row=document.createElement("div");row.className="fixture-row"+(o.id===state.selected?" selected":"");row.innerHTML='<span class="fixture-mini">'+symbols[o.type]+'</span><span><b>'+o.name+'</b><small>'+o.type.toUpperCase()+' · '+o.x.toFixed(1)+', '+o.z.toFixed(1)+'</small></span><span class="row-id">'+String(o.id).padStart(3,"0")+'</span>';row.addEventListener("click",()=>selectObject(o.id));list.appendChild(row);});if(!state.objects.length)list.innerHTML='<div class="empty-list">Chưa có thiết bị. Thêm từ Library.</div>';$("fixtureCount").textContent=state.objects.length;}
  function drawTop(){const r=topCanvas.getBoundingClientRect();if(!r.width||!r.height)return;const d=Math.min(devicePixelRatio||1,2);topCanvas.width=Math.round(r.width*d);topCanvas.height=Math.round(r.height*d);topCtx.setTransform(d,0,0,d,0,0);const w=r.width,h=r.height,c=topCtx;c.clearRect(0,0,w,h);if(state.grid){c.strokeStyle="#2a3b4a55";c.lineWidth=1;for(let x=0;x<w;x+=25){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=25){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}}
    const scale=Math.min((w-55)/18,(h-50)/14),cx=w/2,cy=h/2;const px=(x)=>cx+x*scale,pz=(z)=>cy+z*scale;
    c.fillStyle="#263642";c.strokeStyle="#526879";c.lineWidth=1;c.fillRect(px(-7),pz(-4),14*scale,8*scale);c.strokeRect(px(-7),pz(-4),14*scale,8*scale);c.fillStyle="#526b7c";c.fillRect(px(-4.5),pz(-3.85),9*scale,.14*scale);c.fillStyle="#3a5262";c.fillRect(px(-6.8),pz(3.8),13.6*scale,.12*scale);
    c.strokeStyle="#7d99aa";c.setLineDash([4,4]);c.strokeRect(px(-6.5),pz(-3.2),13*scale,.05*scale);c.setLineDash([]);
    state.objects.forEach(o=>{const x=px(o.x),y=pz(o.z),selected=o.id===state.selected;c.save();c.translate(x,y);c.fillStyle=o.type==="spark"?"#f3ad54":o.type==="ledwall"?"#4e9bb7":"#55c7e9";c.strokeStyle=selected?"#ffffff":"#071019";c.lineWidth=selected?2:1;c.beginPath();if(o.type==="spark"){c.moveTo(0,-8);c.lineTo(7,0);c.lineTo(0,8);c.lineTo(-7,0);c.closePath();}else if(o.type==="ledwall"){c.rect(-11,-4,22,8);}else{c.arc(0,0,6,0,Math.PI*2);}c.fill();c.stroke();if(selected){c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.strokeStyle="#e8f8ff";c.stroke();}if(state.labels){c.font="8px Roboto Mono";c.fillStyle="#dce8ef";c.fillText(String(o.id).padStart(3,"0"),8, -8);}c.restore();});}
  function topPointer(e){const r=topCanvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=r.width,h=r.height,scale=Math.min((w-55)/18,(h-50)/14),cx=w/2,cy=h/2;return {x:(x-cx)/scale,z:(y-cy)/scale,screenX:x,screenY:y};}
  topCanvas.addEventListener("pointerdown",e=>{const p=topPointer(e);let nearest=null,dist=.5;state.objects.forEach(o=>{const d=Math.hypot(o.x-p.x,o.z-p.z);if(d<dist){nearest=o;dist=d;}});if(nearest){selectObject(nearest.id);state.drag=nearest.id;topCanvas.setPointerCapture(e.pointerId);}});
  topCanvas.addEventListener("pointermove",e=>{if(state.drag){const p=topPointer(e),o=state.objects.find(v=>v.id===state.drag);if(o){o.x=clamp(p.x,-8,8);o.z=clamp(p.z,-6,6);syncMesh(o);["posX","posZ"].forEach((id,i)=>$(id).value=[o.x,o.z][i].toFixed(1));renderLists();drawTop();}}});
  topCanvas.addEventListener("pointerup",()=>state.drag=null);topCanvas.addEventListener("pointercancel",()=>state.drag=null);
  function add(type){makeObject(type);}
  ["addMoving"].forEach(id=>$(id).addEventListener("click",()=>add("moving")));$("addSpark").addEventListener("click",()=>add("spark"));$("addLed").addEventListener("click",()=>add("ledwall"));
  document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>add(b.dataset.add)));
  $("librarySearch").addEventListener("input",e=>{const q=e.target.value.toLowerCase();document.querySelectorAll(".library-item").forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q));});
  document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>{state.view=b.dataset.view;document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x===b));$("viewportGrid").dataset.mode=state.view;$("viewportGrid").style.gridTemplateColumns=state.view==="3d"?"1fr":state.view==="2d"?"1fr":"1fr 1fr";document.querySelector(".view-3d").hidden=state.view==="2d";document.querySelector(".view-2d").hidden=state.view==="3d";setTimeout(()=>{resize3D();drawTop();},50);}));
  document.querySelectorAll("[data-panel]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-panel]").forEach(x=>x.classList.toggle("active",x===b));$("inspectorPanel").hidden=b.dataset.panel!=="inspector";$("fixturesPanel").hidden=b.dataset.panel!=="fixtures";}));
  $("gridToggle").addEventListener("click",()=>{state.grid=!state.grid;$("gridToggle").classList.toggle("active",state.grid);if(scene){const g=stageGroup.getObjectByName("grid");if(g)g.visible=state.grid;}drawTop();});
  $("labelsToggle").addEventListener("click",()=>{state.labels=!state.labels;$("labelsToggle").classList.toggle("active",state.labels);drawTop();});
  function bindNumber(id,key){$(id).addEventListener("change",()=>{const o=state.objects.find(v=>v.id===state.selected);if(!o)return;o[key]=Number($(id).value)||0;syncMesh(o);drawTop();renderLists();});}
  [["posX","x"],["posY","y"],["posZ","z"],["rotX","rx"],["rotY","ry"],["rotZ","rz"]].forEach(([id,key])=>bindNumber(id,key));
  $("fixtureColor").addEventListener("input",e=>{const o=state.objects.find(v=>v.id===state.selected);if(!o)return;o.color=parseInt(e.target.value.slice(1),16);if(o.mesh)o.mesh.traverse(m=>{if(m.material&&m.material.emissive)m.material.emissive.setHex(o.color);});drawTop();});
  [["intensity","intensity","intensityOut","%"],["density","density","densityOut","%"],["sparkHeight","height","heightOut"," m"]].forEach(([id,key,out,suffix])=>$(id).addEventListener("input",e=>{const o=state.objects.find(v=>v.id===state.selected);if(!o)return;o[key]=Number(e.target.value);$(out).textContent=Number(e.target.value).toFixed(key==="height"?1:0)+suffix;}));
  $("deleteFixture").addEventListener("click",()=>{const i=state.objects.findIndex(o=>o.id===state.selected);if(i<0)return;const o=state.objects[i];if(o.mesh)fixtureGroup.remove(o.mesh);state.objects.splice(i,1);state.selected=null;selectObject(null);renderLists();$("objectCount").textContent="OBJECTS: "+state.objects.length;toast("Đã xóa thiết bị");});
  $("sparkPreview").addEventListener("click",()=>{const o=state.objects.find(v=>v.id===state.selected);if(!o)return;o.active=true;emitSparks(o);setTimeout(()=>o.active=false,1800);toast("Đang preview hiệu ứng đồ họa");});
  function setRun(run){state.running=run;$("playBtn").classList.toggle("running",run);$("playBtn").textContent=run?"■ DỪNG MÔ PHỎNG":"▶ CHẠY MÔ PHỎNG";state.objects.filter(o=>o.type==="spark").forEach(o=>o.active=run);if(run)toast("Mô phỏng đang chạy — dữ liệu ảo");else toast("Đã dừng mô phỏng");}
  $("playBtn").addEventListener("click",()=>setRun(!state.running));
  function addCueBlock(label,left){const block=document.createElement("div");block.className="cue-block fx-cue";block.dataset.user="1";block.style.left=left;block.textContent=label;[...document.querySelectorAll(".track")].at(-1).appendChild(block);}
  $("addCue").addEventListener("click",()=>{state.cue++;$("cueStatus").textContent="CUE "+String(state.cue).padStart(2,"0");addCueBlock("CUE "+String(state.cue).padStart(2,"0"),(8+(state.cue*13)%75)+"%");toast("Đã thêm cue demo");});
  $("prevCue").addEventListener("click",()=>{state.cue=Math.max(1,state.cue-1);$("cueStatus").textContent="CUE "+String(state.cue).padStart(2,"0");});
  $("nextCue").addEventListener("click",()=>{state.cue++;$("cueStatus").textContent="CUE "+String(state.cue).padStart(2,"0");});
  $("resetView").addEventListener("click",()=>{orbit={yaw:.68,pitch:.95,distance:15,targetY:1.1};toast("Đã reset góc nhìn");});
  $("fullscreenBtn").addEventListener("click",()=>{const el=document.querySelector(".center-area");if(!document.fullscreenElement)el.requestFullscreen?.();else document.exitFullscreen?.();});
  function tick(now){const dt=Math.min(.05,(now-state.lastFrame)/1000||0);state.lastFrame=now;if(state.running){state.elapsed+=dt;const seconds=state.elapsed;$("timecode").textContent="00:"+String(Math.floor(seconds)).padStart(2,"0")+"."+Math.floor((seconds%1)*10);$("playhead").style.left=(1+(seconds%26)/26*96)+"%";if(Math.floor(now/450)%2===0)state.objects.filter(o=>o.type==="spark").forEach(o=>{if(Math.random()<.22)emitSparks(o);});}requestAnimationFrame(tick);}
  // Save / Load show (JSON)
  const SHOW_VERSION=1, NUM_KEYS=["x","y","z","rx","ry","rz","color","intensity","density","height"];
  function showData(){return {app:"spark-sim",version:SHOW_VERSION,cue:state.cue,stageModel:importedStage?importedStage.toJSON():null,
    cues:[...document.querySelectorAll(".cue-block[data-user]")].map(b=>({label:b.textContent,left:b.style.left})),
    objects:state.objects.map(o=>Object.fromEntries(["id","type","name",...NUM_KEYS].map(k=>[k,o[k]])))};}
  function saveShow(){const url=URL.createObjectURL(new Blob([JSON.stringify(showData(),null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="spark-show.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Đã lưu show");}
  function checkShow(d){
    if(!d||d.app!=="spark-sim"||d.version!==SHOW_VERSION||!Array.isArray(d.objects)||!Array.isArray(d.cues))throw new Error("Không đúng định dạng show");
    const ids=new Set();
    d.objects.forEach(o=>{if(!o||!Object.hasOwn(labels,o.type)||!Number.isInteger(o.id)||o.id<1||ids.has(o.id)||typeof o.name!=="string"||!NUM_KEYS.every(k=>Number.isFinite(o[k])))throw new Error("Dữ liệu thiết bị bị lỗi");ids.add(o.id);});
    d.cues.forEach(c=>{if(!c||typeof c.label!=="string"||!/^[\d.]+%$/.test(c.left))throw new Error("Dữ liệu cue bị lỗi");});
    if(!Number.isInteger(d.cue)||d.cue<1)throw new Error("Số cue bị lỗi");
    return d;
  }
  function loadShow(d){
    setRun(false);
    if(importedStage&&scene){scene.remove(importedStage);importedStage=null;}
    if(d.stageModel&&scene){try{importedStage=new THREE.ObjectLoader().parse(d.stageModel);scene.add(importedStage);}catch(err){throw new Error("Mô hình 3D trong show không đọc được: "+err.message);}}
    state.objects.forEach(o=>{if(o.mesh)fixtureGroup.remove(o.mesh);});
    state.objects=d.objects.map(o=>({...Object.fromEntries(NUM_KEYS.map(k=>[k,o[k]])),id:o.id,type:o.type,name:o.name.replace(/[<>&"']/g,"").slice(0,60),active:false}));
    state.objects.forEach(createMesh);
    state.nextId=state.objects.reduce((m,o)=>Math.max(m,o.id),0)+1;
    document.querySelectorAll(".cue-block[data-user]").forEach(b=>b.remove());
    d.cues.forEach(c=>addCueBlock(c.label,c.left));
    state.cue=d.cue;$("cueStatus").textContent="CUE "+String(state.cue).padStart(2,"0");
    selectObject(null);$("objectCount").textContent="OBJECTS: "+state.objects.length;
  }
  function fitImportedModel(root){
    const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    if(!Number.isFinite(size.x+size.y+size.z)||Math.max(size.x,size.y,size.z)===0)throw new Error("Mô hình không có hình học 3D");
    root.position.sub(center);
    const maxDim=Math.max(size.x,size.y,size.z);
    if(maxDim>1000||maxDim<.001)throw new Error("Kích thước mô hình bất thường; hãy đổi đơn vị hoặc xuất lại mô hình");
    const fitScale=12/maxDim;root.scale.setScalar(fitScale);
    root.position.y+=1.5;
    root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m&&"side" in m)m.side=THREE.DoubleSide;});}}});
  }
  async function importStageModel(file){
    const ext=file.name.split(".").pop().toLowerCase(),url=URL.createObjectURL(file);
    try{
      let root;
      if(ext==="glb"||ext==="gltf"){
        if(!THREE.GLTFLoader)throw new Error("GLTFLoader chưa tải");
        const data=await new Promise((resolve,reject)=>new THREE.GLTFLoader().parse(ext==="glb"?awaitFileBuffer(file):awaitFileText(file), "",g=>resolve(g.scene),reject));
        root=data;
      }else if(ext==="obj"){
        if(!THREE.OBJLoader)throw new Error("OBJLoader chưa tải");
        root=new THREE.OBJLoader().parse(await file.text());
      }else if(ext==="stl"){
        if(!THREE.STLLoader)throw new Error("STLLoader chưa tải");
        const geometry=new THREE.STLLoader().parse(await file.arrayBuffer());
        root=new THREE.Group();root.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0x91a9b8,metalness:.25,roughness:.7})));
      }else if(ext==="fbx"){
        if(!THREE.FBXLoader)throw new Error("FBXLoader chưa tải");
        root=new THREE.FBXLoader().parse(await file.arrayBuffer(), "");
      }else if(ext==="dae"){
        if(!THREE.ColladaLoader)throw new Error("ColladaLoader chưa tải");
        root=new THREE.ColladaLoader().parse(await file.text(),"").scene;
      }else throw new Error("Định dạng chưa hỗ trợ");
      fitImportedModel(root);
      if(importedStage)scene.remove(importedStage);
      importedStage=root;scene.add(importedStage);
      toast("Đã nhập mô hình 3D: "+file.name);
    }finally{URL.revokeObjectURL(url);}
  }
  async function awaitFileBuffer(file){return file.arrayBuffer();}
  async function awaitFileText(file){return file.text();}
  $("import3D").addEventListener("click",()=>$("import3DFile").click());
  $("import3DFile").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{await importStageModel(file);}catch(err){toast("Import 3D lỗi: "+err.message);}});

  $("saveShow").addEventListener("click",saveShow);
  $("loadShow").addEventListener("click",()=>$("showFile").click());
  $("showFile").addEventListener("change",async e=>{const file=e.target.files[0];e.target.value="";if(!file)return;try{loadShow(checkShow(JSON.parse(await file.text())));toast("Đã mở show");}catch(err){toast("Không mở được file: "+(err instanceof SyntaxError?"JSON bị lỗi":err.message));}});
  // Local Visualizer Input demo. It never opens a network socket or reads real console data.
  let demoInputConnected=false;
  const demoStatus=$("inputStatusText"),demoStatusRow=document.querySelector(".input-status"),demoConnect=$("demoConnectBtn");
  function applyDemoFrame(){
    if(!demoInputConnected){toast("Connect Demo Input trước");return;}
    const level=Number($("demoIntensity").value),pan=Number($("demoPan").value),tilt=Number($("demoTilt").value),hex=$("demoColor").value;
    $("demoIntensityOut").textContent=level+"%";$("demoPanOut").textContent=pan+"°";$("demoTiltOut").textContent=tilt+"°";
    const color=parseInt(hex.slice(1),16);
    state.objects.filter(o=>o.type==="moving"||o.type==="wash").forEach(o=>{
      o.intensity=level;o.ry=pan;o.rx=tilt;o.color=color;syncMesh(o);
      if(o.mesh)o.mesh.traverse(m=>{if(m.material&&m.material.emissive)m.material.emissive.setHex(color);});
    });
    drawTop();renderLists();
    if(state.selected!==null)selectObject(state.selected);
    toast("Đã áp dụng demo frame lên fixture ảo");
  }
  function setDemoInput(connected){
    demoInputConnected=connected;
    demoStatus.textContent=connected?"DEMO CONNECTED":"DISCONNECTED";
    demoStatusRow.classList.toggle("connected",connected);
    demoConnect.classList.toggle("connected",connected);
    demoConnect.textContent=connected?"■ DISCONNECT DEMO INPUT":"▶ CONNECT DEMO INPUT";
    $("inputStatusDot").style.background=connected?"var(--green)":"";
    if(connected)applyDemoFrame();
    else toast("Demo Input đã ngắt");
  }
  $("visualizerInputBtn").addEventListener("click",()=>{$("inputPanel").hidden=!$("inputPanel").hidden;});
  $("closeInputPanel").addEventListener("click",()=>$("inputPanel").hidden=true);
  demoConnect.addEventListener("click",()=>setDemoInput(!demoInputConnected));
  $("applyDemoFrame").addEventListener("click",applyDemoFrame);
  ["demoIntensity","demoPan","demoTilt"].forEach(id=>$(id).addEventListener("input",()=>{
    const v=$(id).value;
    $(id+"Out").textContent=id==="demoIntensity"?v+"%":v+"°";
    if(demoInputConnected)applyDemoFrame();
  }));
  $("demoColor").addEventListener("input",()=>{if(demoInputConnected)applyDemoFrame();});
  init3D();animate3D();makeObject("moving",-4,-1.5);makeObject("moving",0,-1.5);makeObject("spark",-3,2.4);makeObject("spark",3,2.4);makeObject("ledwall",0,-3.4);drawTop();window.addEventListener("resize",drawTop);requestAnimationFrame(tick);
})();