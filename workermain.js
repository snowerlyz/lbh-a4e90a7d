/* 土銀檔案尋寶趣 中英切換（worker 端）*/
(function(){
"use strict";
var CH="lb-lang-v1";
if(self.LB) return;
var LB=self.LB={pageLang:null,lang:null,applied:{},man:null,enSet:null,rt:null,q:Promise.resolve()};
var bc=null; try{bc=new BroadcastChannel(CH);}catch(e){}
var resolveLang; var langReady=new Promise(function(r){resolveLang=r;});
function setInit(l){ if(LB.pageLang===null){ LB.pageLang=LB.lang=(l==="en"?"en":"zh"); } resolveLang(LB.pageLang); }
setTimeout(function(){setInit("zh");},2000);
function post(m){ try{bc&&bc.postMessage(m);}catch(e){} }
var rawFetch=self.fetch.bind(self);
var manP=langReady.then(function(){return rawFetch("lang/manifest.json");}).then(function(r){return r.json();}).then(function(m){LB.man=m;LB.enSet=new Set(m.enSheets);return m;});
manP.catch(function(e){console.warn("[LB] manifest",e);});
if(bc){ bc.onmessage=function(e){ var d=e.data||{};
  if(d.type==="lang-init") setInit(d.lang);
  else if(d.type==="need-pos"&&LB.rt){ LB.place(true); }
  else if(d.type==="set-lang") LB.setLang(d.lang==="en"?"en":"zh");
}; post({type:"hello"}); }
self.fetch=function(input,init){
  var url=typeof input==="string"?input:(input&&input.url)||"";
  var m=/(^|\/)images\/([^\/?#]+\.webp)/.exec(url);
  if(!m||/images_en\//.test(url)) return rawFetch(input,init);
  return manP.then(function(){
    if(LB.pageLang==="en"&&LB.enSet.has(m[2])) return rawFetch(url.replace(/images\/([^\/?#]+\.webp)/,"images_en/$1"),init);
    return rawFetch(input,init);
  },function(){return rawFetch(input,init);});
};
function nm(o){ if(!o)return ""; return o.name||o._$name$_||""; }
function layoutName(rt){ try{ var L=rt.layout||rt._$layout$_; return nm(L);}catch(e){return "";} }
/* 單張素材：lang/zh、lang/en 各一份，先全部下載好再一次替換 */
var blobCache={};
function spriteUrl(lang,e){ return "lang/"+lang+"/"+e[8]+".webp"; }
function getBlob(lang,e){ var u=spriteUrl(lang,e); if(!blobCache[u]) blobCache[u]=rawFetch(u).then(function(r){ if(!r.ok) throw new Error(r.status+" "+u); return r.blob(); }).catch(function(err){ delete blobCache[u]; throw err; }); return blobCache[u]; }
function pool(items,n,fn){ var i=0; function next(){ if(i>=items.length) return Promise.resolve(); var it=items[i++]; return Promise.resolve(fn(it)).catch(function(){}).then(next); } var ws=[]; for(var k=0;k<Math.min(n,items.length);k++) ws.push(next()); return Promise.all(ws); }
function typeOf(rt,n){ var O=rt._$objects$_; return O[n]||O["_$"+n+"$_"]; }
function applyNames(rt,names,lang){
  var todo=names.filter(function(n){ return (LB.applied[n]||LB.pageLang)!==lang && LB.man.types[n]; });
  if(!todo.length) return Promise.resolve();
  var jobs=[]; todo.forEach(function(n){ LB.man.types[n].forEach(function(e){ jobs.push(e); }); });
  var blobs={};
  return pool(jobs,8,function(e){ return getBlob(lang,e).then(function(b){ blobs[e[8]]=b; }); }).then(function(){
    var ps=[];
    todo.forEach(function(n){
      var ents=LB.man.types[n], oc=typeOf(rt,n); if(!oc) return;
      var insts=oc._$getAllInstances$_(); if(!insts.length) return; var inst=insts[0];
      if(ents.length===1){ var b=blobs[ents[0][8]]; if(!b) return;
        ps.push(Promise.resolve(inst._$replaceCurrentAnimationFrame$_(b)).then(function(){ LB.applied[n]=lang; }).catch(function(err){ console.warn("[LB]",n,err); })); return; }
      ps.push((function(){ var cur=inst._$animationFrame$_; inst._$stopAnimation$_(); var p=Promise.resolve();
        ents.forEach(function(e){ p=p.then(function(){ var b=blobs[e[8]]; if(!b) return; inst._$animationFrame$_=e[1]; return inst._$replaceCurrentAnimationFrame$_(b); }); });
        return p.then(function(){ inst._$animationFrame$_=cur; LB.applied[n]=lang; if(n==="doll_") inst._$startAnimation$_("current-frame"); }).catch(function(err){ console.warn("[LB]",n,err); }); })());
    });
    return Promise.all(ps);
  });
}
/* 進入每一頁後，背景預先下載另一種語言的素材，切換時就不用等 */
function prefetchOther(rt,name){
  var other=LB.lang==="en"?"zh":"en", names=(LB.man.layouts[name]||[]), jobs=[];
  names.forEach(function(n){ var es=LB.man.types[n]||[]; if(es.length===1) jobs.push(es[0]); }); /* 多影格動畫（開場卷軸）不預載，省流量 */
  pool(jobs,3,function(e){ return getBlob(other,e); });
}
/* 按鈕自動找空位：不擋到任何畫面上的物件 */
var BW=250, BH=BW*176/560, MG=16, PREF={"開始":["tr","tl"],"地圖":["tl","tr"],"遊玩次數":["tr","tl"]};
var cur=null, curName=null, lastVp="";
function boxesOf(rt,vp){
  var out=[], O=rt._$objects$_, area=vp.width*vp.height;
  Object.keys(O).forEach(function(k){ var oc=O[k], arr; if(!oc||!oc._$getAllInstances$_) return;
    try{ arr=oc._$getAllInstances$_(); }catch(e){ return; }
    for(var i=0;i<arr.length;i++){ var n=arr[i]; try{
      if(!n._$getBoundingBox$_||n.isVisible===false||n.opacity===0) continue;
      var ly=n._$layer$_; if(ly&&(ly.isVisible===false||ly.opacity===0)) continue;
      var b=n._$getBoundingBox$_(), w=b.right-b.left, h=b.bottom-b.top;
      if(w*h>area*0.6) continue;
      if(b.right<=vp.left||b.left>=vp.right||b.bottom<=vp.top||b.top>=vp.bottom) continue;
      out.push(b);
    }catch(e){} } });
  return out;
}
function overlap(r,bs){ var a=0; for(var i=0;i<bs.length;i++){ var b=bs[i];
  var w=Math.min(r.x+BW,b.right)-Math.max(r.x,b.left), h=Math.min(r.y+BH,b.bottom)-Math.max(r.y,b.top);
  if(w>0&&h>0) a+=w*h; } return a; }
function candidates(name,vp){ /* 以左上角為優先；被擋住就找離左上角最近、不擋任何物件的位置 */
  var c=[], x0=vp.left+MG, y0=vp.top+MG, ymax=vp.top+vp.height*0.45;
  for(var y=y0;y<=ymax;y+=20) for(var x=x0;x<=vp.right-MG-BW;x+=20) c.push({x:x,y:y,d:Math.hypot(x-x0,(y-y0)*1.3)});
  c.sort(function(p,q){return p.d-q.d;}); return c;
}
function sendPos(rt,ref,r){
  var p1=ref._$layerToCssPx$_(r.x,r.y), p2=ref._$layerToCssPx$_(r.x+BW,r.y+BH);
  post({type:"pos",left:p1[0],top:p1[1],width:p2[0]-p1[0]});
}
LB.place=function(force){
  var rt=LB.rt; if(!rt) return; var name=layoutName(rt);
  if(!name||name==="載入頁"){ if(curName!==name){ curName=name; cur=null; post({type:"pos",hide:true}); } return; }
  try{
    var ls=rt.layout._$getAllLayers$_(), ref=ls[ls.length-1], vp=ref.getViewport();
    var vk=[vp.left,vp.top,vp.right,vp.bottom].map(Math.round).join(",");
    var bs=boxesOf(rt,vp);
    if(!force&&cur&&curName===name&&vk===lastVp&&overlap(cur,bs)===0) return;
    var best=null,bo=Infinity, cs=candidates(name,vp);
    for(var i=0;i<cs.length;i++){ var o=overlap(cs[i],bs); if(o<bo){bo=o;best=cs[i]; if(o===0) break;} }
    cur=best; curName=name; lastVp=vk; sendPos(rt,ref,best);
  }catch(e){ console.warn("[LB] place",e); }
};

function enqueue(fn){ LB.q=LB.q.then(fn,fn); return LB.q; }
LB.setLang=function(lang){
  LB.lang=lang;
  enqueue(function(){ return manP.then(function(){ var rt=LB.rt; if(!rt) return;
      return applyNames(rt,LB.man.layouts[layoutName(rt)]||[],LB.lang); }); })
  .then(function(){ if(LB.rt) post({type:"applied",lang:LB.lang}); });
};
LB.onStartup=function(rt){
  LB.rt=rt;
  rt.addEventListener("beforeanylayoutstart",function(){ blobCache={};
    var name=layoutName(rt); post({type:"layout",name:name});
    return enqueue(function(){ return manP.then(function(){ return applyNames(rt,LB.man.layouts[name]||[],LB.lang); }); });
  });
  rt.addEventListener("afteranylayoutstart",function(){ post({type:"layout",name:layoutName(rt)}); LB.place(true); setTimeout(function(){LB.place(true);},1200);
    var nm_=layoutName(rt); setTimeout(function(){ manP.then(function(){ prefetchOther(rt,nm_); }); },2500); });
  setInterval(function(){ LB.place(false); },700);
};
})();

let hasInitialised=!1,runtime=null;function HandleInitRuntimeMessage(t){const e=t.data;e&&"init-runtime"===e["type"]&&(InitRuntime(e),self.removeEventListener("message",HandleInitRuntimeMessage))}function IsAbsoluteURL(t){return/^(?:[a-z\-]+:)?\/\//.test(t)||"data:"===t.substr(0,5)||"blob:"===t.substr(0,5)}function IsRelativeURL(t){return!IsAbsoluteURL(t)}async function InitRuntime(t){if(hasInitialised)throw new Error("already initialised");hasInitialised=!0;const e=t["messagePort"],r=t["exportType"];self.devicePixelRatio=t["devicePixelRatio"];const n=[];self.runOnStartup=function(t){if("function"!=typeof t)throw new Error("runOnStartup called without a function");n.push(t)};self.LB&&self.LB.onStartup&&n.push(self.LB.onStartup);const i=new URL(t["runtimeMainScript"],location.href).toString();let o,a;try{globalThis["C3_SetInitFunctions"]=(t,e)=>{o=t,a=e,globalThis["C3_SetInitFunctions"]=null},await(import(i))}catch(t){return void console.error("[C3 runtime] Failed to load all engine scripts in worker: ",t)}const s=t["projectMainScriptPath"],c=t["javaScriptInEventsPath"],l=t["typeScriptInEventsPath"],p=new URL(s,location.href).toString(),d=new URL(c,location.href).toString(),h=new URL(l,location.href).toString();if(s)try{if(await(import(p)),"preview"===r&&!globalThis.C3_ProjectMainScriptOK)throw new Error("main script did not run to completion")}catch(t){console.error("Error loading project main script: ",t);const r=`Failed to load the project main script (${s}). Check all your JavaScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the script. Press F12 and check the console for error details.`;e.postMessage({"type":"alert-error","message":r})}if(c)try{if(await(import(d)),"preview"===r&&!globalThis.C3.JavaScriptInEvents)throw new Error("JavaScript in events did not run to completion")}catch(t){console.error("Error loading JavaScript in events: ",t);const r="Failed to load JavaScript in events. Check all your JavaScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the 'Imports for events' script. Press F12 and check the console for error details.";e.postMessage({"type":"alert-error","message":r})}if(l)try{if(await(import(h)),"preview"===r&&!globalThis.C3.TypeScriptInEvents)throw new Error("TypeScript in events did not run to completion")}catch(t){console.error("Error loading TypeScript in events: ",t);const r="Failed to load TypeScript in events. Check all your TypeScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the 'Imports for events' script. Press F12 and check the console for error details.";e.postMessage({"type":"alert-error","message":r})}t["runOnStartupFunctions"]=n,e.postMessage({"type":"creating-runtime"}),runtime=o(t),await a(runtime,t)}self.addEventListener("message",HandleInitRuntimeMessage);