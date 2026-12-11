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
/* 由圖集裁出單張 */
function sheetDir(lang,sheet){ return (lang==="en"&&LB.enSet.has(sheet))?"images_en/":"images/"; }
function getSheet(cache,lang,sheet){
  var k=sheetDir(lang,sheet)+sheet;
  if(!cache[k]) cache[k]=rawFetch(k).then(function(r){return r.blob();}).then(function(b){return createImageBitmap(b,{premultiplyAlpha:"none"});});
  return cache[k];
}
function mkCanvas(w,h){ if(typeof OffscreenCanvas!=="undefined") return new OffscreenCanvas(w,h); var c=document.createElement("canvas"); c.width=w; c.height=h; return c; }
function frameBlob(cache,lang,e){
  return getSheet(cache,lang,e[2]).then(function(bmp){
    var x=e[3],y=e[4],w=e[5],h=e[6],rot=e[7];
    var c=mkCanvas(w,h),g=c.getContext("2d");
    if(rot){ g.translate(0,h); g.rotate(-Math.PI/2); g.drawImage(bmp,x,y,h,w,0,0,h,w); }
    else g.drawImage(bmp,x,y,w,h,0,0,w,h);
    if(c.convertToBlob) return c.convertToBlob({type:"image/png"});
    return new Promise(function(res){ c.toBlob(res,"image/png"); });
  });
}
function applyType(rt,cache,n,lang){
  var ents=LB.man.types[n]; var O=rt._$objects$_; var oc=O[n]||O["_$"+n+"$_"];
  if(!ents||!oc) return Promise.resolve();
  var insts=oc._$getAllInstances$_(); if(!insts.length) return Promise.resolve(false);
  var inst=insts[0];
  if(ents.length===1){
    return frameBlob(cache,lang,ents[0]).then(function(b){return inst._$replaceCurrentAnimationFrame$_(b);}).then(function(){LB.applied[n]=lang;});
  }
  // 多影格（開場卷軸、載入娃娃）
  var cur=inst._$animationFrame$_; inst._$stopAnimation$_();
  var p=Promise.resolve();
  ents.forEach(function(e){ p=p.then(function(){return frameBlob(cache,lang,e);}).then(function(b){ inst._$animationFrame$_=e[1]; return inst._$replaceCurrentAnimationFrame$_(b); }); });
  return p.then(function(){ inst._$animationFrame$_=cur; LB.applied[n]=lang; if(n==="doll_") inst._$startAnimation$_("current-frame"); });
}
function closeCache(cache){ Object.keys(cache).forEach(function(k){ cache[k].then(function(b){try{b.close();}catch(e){}}); }); }
function applyNames(rt,names,lang){
  var todo=names.filter(function(n){ return (LB.applied[n]||LB.pageLang)!==lang; });
  if(!todo.length) return Promise.resolve();
  var cache={}; var p=Promise.resolve();
  todo.forEach(function(n){ p=p.then(function(){return applyType(rt,cache,n,lang);}).catch(function(err){console.warn("[LB]",n,err);}); });
  return p.then(function(){closeCache(cache);});
}
function enqueue(fn){ LB.q=LB.q.then(fn,fn); return LB.q; }
LB.setLang=function(lang){
  LB.lang=lang;
  enqueue(function(){ return manP.then(function(){ var rt=LB.rt; if(!rt) return;
      return applyNames(rt,LB.man.layouts[layoutName(rt)]||[],LB.lang); }); })
  .then(function(){ if(LB.rt) post({type:"applied",lang:LB.lang}); });
};
LB.onStartup=function(rt){
  LB.rt=rt;
  rt.addEventListener("beforeanylayoutstart",function(){
    var name=layoutName(rt); post({type:"layout",name:name});
    return enqueue(function(){ return manP.then(function(){ return applyNames(rt,LB.man.layouts[name]||[],LB.lang); }); });
  });
  rt.addEventListener("afteranylayoutstart",function(){ post({type:"layout",name:layoutName(rt)}); });
};
})();

let hasInitialised=!1,runtime=null;function HandleInitRuntimeMessage(t){const e=t.data;e&&"init-runtime"===e["type"]&&(InitRuntime(e),self.removeEventListener("message",HandleInitRuntimeMessage))}function IsAbsoluteURL(t){return/^(?:[a-z\-]+:)?\/\//.test(t)||"data:"===t.substr(0,5)||"blob:"===t.substr(0,5)}function IsRelativeURL(t){return!IsAbsoluteURL(t)}async function InitRuntime(t){if(hasInitialised)throw new Error("already initialised");hasInitialised=!0;const e=t["messagePort"],r=t["exportType"];self.devicePixelRatio=t["devicePixelRatio"];const n=[];self.runOnStartup=function(t){if("function"!=typeof t)throw new Error("runOnStartup called without a function");n.push(t)};self.LB&&self.LB.onStartup&&n.push(self.LB.onStartup);const i=new URL(t["runtimeMainScript"],location.href).toString();let o,a;try{globalThis["C3_SetInitFunctions"]=(t,e)=>{o=t,a=e,globalThis["C3_SetInitFunctions"]=null},await(import(i))}catch(t){return void console.error("[C3 runtime] Failed to load all engine scripts in worker: ",t)}const s=t["projectMainScriptPath"],c=t["javaScriptInEventsPath"],l=t["typeScriptInEventsPath"],p=new URL(s,location.href).toString(),d=new URL(c,location.href).toString(),h=new URL(l,location.href).toString();if(s)try{if(await(import(p)),"preview"===r&&!globalThis.C3_ProjectMainScriptOK)throw new Error("main script did not run to completion")}catch(t){console.error("Error loading project main script: ",t);const r=`Failed to load the project main script (${s}). Check all your JavaScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the script. Press F12 and check the console for error details.`;e.postMessage({"type":"alert-error","message":r})}if(c)try{if(await(import(d)),"preview"===r&&!globalThis.C3.JavaScriptInEvents)throw new Error("JavaScript in events did not run to completion")}catch(t){console.error("Error loading JavaScript in events: ",t);const r="Failed to load JavaScript in events. Check all your JavaScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the 'Imports for events' script. Press F12 and check the console for error details.";e.postMessage({"type":"alert-error","message":r})}if(l)try{if(await(import(h)),"preview"===r&&!globalThis.C3.TypeScriptInEvents)throw new Error("TypeScript in events did not run to completion")}catch(t){console.error("Error loading TypeScript in events: ",t);const r="Failed to load TypeScript in events. Check all your TypeScript code has valid syntax, all imports are written correctly, and that an exception was not thrown running the 'Imports for events' script. Press F12 and check the console for error details.";e.postMessage({"type":"alert-error","message":r})}t["runOnStartupFunctions"]=n,e.postMessage({"type":"creating-runtime"}),runtime=o(t),await a(runtime,t)}self.addEventListener("message",HandleInitRuntimeMessage);