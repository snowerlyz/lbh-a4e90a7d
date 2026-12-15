/* 土銀檔案尋寶趣 中英切換按鈕（頁面端）*/
(function(){
"use strict";
var CH="lb-lang-v1", KEY="lb_lang";
var lang="zh"; try{ lang=localStorage.getItem(KEY)==="en"?"en":"zh"; }catch(e){}
var TITLE={zh:"土銀檔案尋寶趣",en:"Land Bank Archive Treasure Hunt"};
document.title=TITLE[lang]; document.documentElement.lang=lang==="en"?"en":"zh-Hant";
var bc=new BroadcastChannel(CH);
var layout=null, busy=false, gotPos=false;
/* 各頁按鈕中心位置（以 1920×1080 遊戲畫面座標）；null＝不顯示 */
var POS={"載入頁":null,"開始":[1755,85],"地圖":[205,85],"遊玩次數":[1755,85]};
function posFor(n){ if(!n||n==="載入頁") return null; return [136,76]; }
var BW=250;   /* 按鈕寬（遊戲座標）*/
var el=document.createElement("div"); el.id="lbLangBtn"; el.setAttribute("role","button"); el.setAttribute("tabindex","0");
var img=document.createElement("img"); img.draggable=false; img.alt="中文 / EN"; el.appendChild(img);
var st=document.createElement("style");
st.textContent="#lbLangBtn{position:fixed;z-index:1000;display:none;cursor:pointer;transform-origin:50% 50%;transition:transform .12s,filter .12s;-webkit-tap-highlight-color:transparent;user-select:none}"+
"#lbLangBtn img{display:block;width:100%;height:auto;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}"+
"#lbLangBtn:hover{transform:scale(1.06)}#lbLangBtn:active{transform:scale(.95)}#lbLangBtn.busy{filter:brightness(.8);cursor:progress}";
var veil=document.createElement("div"); veil.id="lbLangVeil";
veil.innerHTML='<div class="lbv-box"><span class="lbv-dot"></span><span class="lbv-t"></span></div>';
st.textContent+="#lbLangVeil{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:rgba(18,30,22,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .18s}"+
"#lbLangVeil.on{opacity:1;pointer-events:auto}"+
"#lbLangVeil .lbv-box{display:flex;align-items:center;gap:12px;padding:12px 22px;border-radius:999px;background:linear-gradient(#1c5c3c,#0f3a26);border:3px solid #d9ae55;color:#f6e6b4;font:bold 20px 'Noto Serif TC','Songti TC',serif;box-shadow:0 6px 18px rgba(0,0,0,.4)}"+
"#lbLangVeil .lbv-dot{width:16px;height:16px;border-radius:50%;border:3px solid #f6e6b4;border-top-color:transparent;animation:lbspin .8s linear infinite}"+
"@keyframes lbspin{to{transform:rotate(360deg)}}";
function veilOn(){ veil.querySelector(".lbv-t").textContent=lang==="en"?"Switching to English…":"切換為中文…"; veil.classList.add("on"); }
function veilOff(){ veil.classList.remove("on"); }
var pre={zh:new Image(),en:new Image()}; pre.zh.src="lang/btn_zh.webp"; pre.en.src="lang/btn_en.webp";
function render(){ img.src="lang/btn_"+lang+".webp"; }
function place(){
  /* 固定在畫面右上角，不隨遊戲物件移動，也不會超出螢幕 */
  if(!layout||layout==="載入頁"){ el.style.display="none"; return; }
  var cv=document.querySelector("canvas"); if(!cv){ el.style.display="none"; return; }
  var r=cv.getBoundingClientRect(), vw=document.documentElement.clientWidth||innerWidth, vh=document.documentElement.clientHeight||innerHeight;
  var L=Math.max(r.left,0), T=Math.max(r.top,0), R=Math.min(r.right,vw), B=Math.min(r.bottom,vh);
  if(R-L<10||B-T<10){ el.style.display="none"; return; }
  var s=Math.min(r.width/1920,r.height/1080), m=Math.max(6,14*s), w=Math.min(BW*s,(R-L)*0.4), h=w*176/560;
  el.style.width=w+"px"; el.style.left=(R-m-w)+"px"; el.style.top=(T+m)+"px"; el.style.display="block";
}
function stop(e){ e.stopPropagation(); }
["pointerdown","pointerup","pointermove","mousedown","mouseup","touchstart","touchend","click","dblclick"].forEach(function(t){ el.addEventListener(t,stop,{passive:true}); });
function toggle(){
  if(busy) return; busy=true; el.classList.add("busy");
  lang=lang==="en"?"zh":"en"; try{localStorage.setItem(KEY,lang);}catch(e){}
  document.title=TITLE[lang]; render();
  veilOn();
  setTimeout(function(){ bc.postMessage({type:"set-lang",lang:lang}); },200);
  setTimeout(function(){ busy=false; el.classList.remove("busy"); veilOff(); },20000);
}
el.addEventListener("click",toggle);
el.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); toggle(); } });
bc.onmessage=function(e){ var d=e.data||{};
  if(d.type==="hello") bc.postMessage({type:"lang-init",lang:lang});
  else if(d.type==="layout"){ layout=d.name; place(); }
  else if(d.type==="pos"){ return;
    if(d.hide){ el.style.display="none"; return; }
    el.style.width=d.width+"px"; el.style.left=d.left+"px"; el.style.top=d.top+"px"; el.style.display="block"; }
  else if(d.type==="applied"){ busy=false; el.classList.remove("busy"); setTimeout(veilOff,120); }
};
window.addEventListener("resize",function(){ place(); setTimeout(function(){ place(); bc.postMessage({type:"need-pos"}); },300); });
document.addEventListener("fullscreenchange",function(){ setTimeout(place,300); });
function init(){ document.head.appendChild(st); document.body.appendChild(veil); document.body.appendChild(el); render(); }
if(document.body) init(); else document.addEventListener("DOMContentLoaded",init);
setInterval(place,1000);
self.LB_UI={get lang(){return lang;},get layout(){return layout;}};
})();
