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
function posFor(n){ if(!n) return null; if(n in POS) return POS[n]; if(/^第.關-(考試|檔案)$/.test(n)) return [1420,110]; return [1755,85]; }
var BW=230;   /* 按鈕寬（遊戲座標）*/
var el=document.createElement("div"); el.id="lbLangBtn"; el.setAttribute("role","button"); el.setAttribute("tabindex","0");
var img=document.createElement("img"); img.draggable=false; img.alt="中文 / EN"; el.appendChild(img);
var st=document.createElement("style");
st.textContent="#lbLangBtn{position:fixed;z-index:1000;display:none;cursor:pointer;transform-origin:50% 50%;transition:transform .12s,filter .12s;-webkit-tap-highlight-color:transparent;user-select:none}"+
"#lbLangBtn img{display:block;width:100%;height:auto;pointer-events:none;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45))}"+
"#lbLangBtn:hover{transform:scale(1.06)}#lbLangBtn:active{transform:scale(.95)}#lbLangBtn.busy{filter:brightness(.8);cursor:progress}";
var pre={zh:new Image(),en:new Image()}; pre.zh.src="lang/btn_zh.webp"; pre.en.src="lang/btn_en.webp";
function render(){ img.src="lang/btn_"+lang+".webp"; }
function place(){
  if(gotPos) return;
  var p=posFor(layout), cv=document.querySelector("canvas");
  if(!p||!cv){ el.style.display="none"; return; }
  var r=cv.getBoundingClientRect(); if(!r.width){ el.style.display="none"; return; }
  var s=Math.min(r.width/1920,r.height/1080), ox=r.left+(r.width-1920*s)/2, oy=r.top+(r.height-1080*s)/2;
  var w=BW*s, h=w*237/477;
  el.style.width=w+"px"; el.style.left=(ox+p[0]*s-w/2)+"px"; el.style.top=(oy+p[1]*s-h/2)+"px"; el.style.display="block";
}
function stop(e){ e.stopPropagation(); }
["pointerdown","pointerup","pointermove","mousedown","mouseup","touchstart","touchend","click","dblclick"].forEach(function(t){ el.addEventListener(t,stop,{passive:true}); });
function toggle(){
  if(busy) return; busy=true; el.classList.add("busy");
  lang=lang==="en"?"zh":"en"; try{localStorage.setItem(KEY,lang);}catch(e){}
  document.title=TITLE[lang]; render();
  bc.postMessage({type:"set-lang",lang:lang});
  setTimeout(function(){ busy=false; el.classList.remove("busy"); },15000);
}
el.addEventListener("click",toggle);
el.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); toggle(); } });
bc.onmessage=function(e){ var d=e.data||{};
  if(d.type==="hello") bc.postMessage({type:"lang-init",lang:lang});
  else if(d.type==="layout"){ layout=d.name; place(); }
  else if(d.type==="pos"){ gotPos=true;
    if(d.hide){ el.style.display="none"; return; }
    el.style.width=d.width+"px"; el.style.left=d.left+"px"; el.style.top=d.top+"px"; el.style.display="block"; }
  else if(d.type==="applied"){ busy=false; el.classList.remove("busy"); }
};
window.addEventListener("resize",function(){ place(); setTimeout(function(){ place(); bc.postMessage({type:"need-pos"}); },300); });
document.addEventListener("fullscreenchange",function(){ setTimeout(place,300); });
function init(){ document.head.appendChild(st); document.body.appendChild(el); render(); }
if(document.body) init(); else document.addEventListener("DOMContentLoaded",init);
setInterval(place,1000);
self.LB_UI={get lang(){return lang;},get layout(){return layout;}};
})();
