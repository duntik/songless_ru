(function(){
var T=window.__tv;if(!T||T.g)return;
var G=T.g={act:false,zone:'bar',bi:0,ti:0,panel:false,kz:'k',kr:0,kc:0,si:0,text:String(),lang:'ru',sug:[],sugB:[],S:null,bar:[],kind:null,last:null};
var RU=['йцукенгшщзхъ','фывапролджэё','ячсмитьбю'],EN=['qwertyuiop','asdfghjkl','zxcvbnm'],NUM=['1234567890','-.,!?&()+:'];
var SP=['lang','num','space','bs','clr'];
var NL=String.fromCharCode(10);
function vis(e){if(!e)return false;var r=e.getBoundingClientRect();return r.width>3&&r.height>3;}
function txt(e){return e?String(e.innerText||e.textContent||String()).split(NL).join(' ').split(String.fromCharCode(160)).join(' ').trim():String();}
function own(e){var s=String();for(var j=0;j<e.childNodes.length;j++){if(e.childNodes[j].nodeType===3)s+=e.childNodes[j].nodeValue;}return s.trim();}
function esc(s){return String(s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;');}
function nosp(s){return String(s).split(' ').join(String());}
function dig(t){for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);if(c<48||c>57)return false;}return t.length>0;}
function lenLike(o){return o.length>1&&o.length<7&&o.charAt(o.length-1)==='с'&&parseFloat(o)>=0;}
function after(a,b){return !!(a.compareDocumentPosition(b)&4);}
function find(){
 if(location.pathname.indexOf('/play')!==0)return null;
 if(location.search.indexOf('light=1')>=0)return null;
 var S={};
 var bs=[].slice.call(document.querySelectorAll('button')).filter(function(b){return !b.closest('#tvg')&&vis(b);});
 S.tabs=bs.filter(function(b){var t=txt(b);return t.length>0&&t.length<3&&dig(t)&&b.getBoundingClientRect().width>50;});
 var inp=document.querySelector('input[type=text]');S.inp=vis(inp)?inp:null;
 var last=S.tabs.length?S.tabs[S.tabs.length-1]:null;if(!last){var lk=bs.filter(function(b){return (b.getAttribute('aria-label')||String()).indexOf('плейлист')>=0;});last=lk[lk.length-1]||null;}if(!last){var sp0=document.querySelectorAll('span');for(var z0=0;z0<sp0.length;z0++){if(own(sp0[z0])==='Трек'&&!sp0[z0].closest('#tvg')){last=sp0[z0];break;}}}if(!last)return null;
 var aft=bs.filter(function(b){return S.tabs.indexOf(b)<0&&after(last,b)&&!(S.inp&&S.inp.parentElement.contains(b));});
 if(S.inp){
  var ir=S.inp.getBoundingClientRect(),icy=ir.top+ir.height/2;
  S.play=null;S.skip=null;
  for(var i=0;i<aft.length;i++){var r=aft[i].getBoundingClientRect();
   if(!S.skip&&Math.abs(r.top+r.height/2-icy)<ir.height/2&&txt(aft[i]))S.skip=aft[i];
   else if(!S.play&&Math.abs(r.width-r.height)<4&&r.width>=50&&!txt(aft[i]))S.play=aft[i];}
  if(!S.play)return null;
  S.kind='guess';
 }else{
  var lab=function(b){return (txt(b)||b.getAttribute('aria-label')||String()).toUpperCase();};
  var tb0=aft.filter(function(b){return txt(b)&&!b.getAttribute('aria-label');});
  S.btns=aft.filter(function(b,i){if(!lab(b))return false;if(tb0.length>1&&b===tb0[0])return false;for(var z=0;z<i;z++){var lz=lab(aft[z]);if(lz&&lz.indexOf(lab(b))===0)return false;}return true;});
  if(!S.btns.length)return null;
  S.kind='result';
  var tb=aft.filter(function(b){return txt(b)&&!b.getAttribute('aria-label');});
  S.title=tb.length>1?txt(tb[0]):String();
  S.art=[].slice.call(document.querySelectorAll('a[href*=artists]')).filter(vis).map(txt).join(' & ');
  var im=aft[0]&&aft[0].querySelector('img');S.cover=im?im.src:null;
 }
 var end=aft[0]||S.inp;S.rows=[];
 var ds=document.querySelectorAll('div');
 for(var j=0;j<ds.length;j++){var d=ds[j];if(d.closest('#tvg'))continue;var o=own(d);if(!o)continue;if(!after(last,d)||!end||!after(d,end))continue;if(!vis(d))continue;S.rows.push({t:o,c:nosp(getComputedStyle(d).color)});}
 S.len=String();S.time=String();
 var sp=document.querySelectorAll('span');
 for(var k=0;k<sp.length;k++){var s=sp[k];if(s.closest('#tvg'))continue;var t2=txt(s);
  if(!S.len&&lenLike(own(s))&&after(last,s))S.len=own(s);
  if(!S.time&&t2.indexOf(':')>0&&t2.indexOf('/')>0&&t2.length<24&&after(last,s))S.time=t2;}
 var h=document.querySelector('h1');var p=h&&h.parentElement&&h.parentElement.querySelector('p');S.mode=txt(p);
 S.score=String();var ps=document.querySelectorAll('p');
 for(var m=0;m<ps.length;m++){if(txt(ps[m]).toUpperCase()==='ОЧКИ'&&!ps[m].closest('#tvg')){S.score=txt(ps[m].parentElement).split(txt(ps[m])).join(String()).split(' ').join(String()).split('/').join(' / ');break;}}
 S.trk=String();for(k=0;k<sp.length;k++){if(own(sp[k])==='Трек'&&!sp[k].closest('#tvg')){S.trk=txt(sp[k].parentElement);break;}}
 S.tabV=S.tabs.map(function(b){var cs=getComputedStyle(b);return {t:txt(b),bg:nosp(cs.backgroundColor),c:nosp(cs.color),bd:nosp(cs.borderTopColor)};});
 return S;
}
var CSS='#tvg{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:2147483000;background:radial-gradient(1200px 700px at 50% -10%,#1b2a6b 0%,#0a0e22 55%,#070913 100%);color:#fff;font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;padding:44px 90px 34px;display:flex;flex-direction:column;overflow:hidden}'
+'#tvg *{box-sizing:border-box}'
+'#tvg .hd{display:flex;justify-content:space-between;align-items:flex-end;height:74px}'
+'#tvg .lg{font-size:50px;font-weight:900;font-style:italic;letter-spacing:1px;color:#d7ff3e}'
+'#tvg .md{font-size:26px;font-weight:700;font-style:normal;color:#8fb2ff;margin-left:26px;text-transform:uppercase;letter-spacing:3px}'
+'#tvg .sc{font-size:44px;font-weight:900;color:#d7ff3e}#tvg .sc small{font-size:22px;color:#8fb2ff;margin-left:12px;letter-spacing:2px}'
+'#tvg .tb{display:flex;gap:18px;margin-top:26px}'
+'#tvg .chip{flex:1;height:62px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;border:3px solid transparent}'
+'#tvg .mid{flex:1;display:flex;gap:50px;margin-top:30px;min-height:0}'
+'#tvg .rows{flex:1.25;display:flex;flex-direction:column;gap:14px}'
+'#tvg .row{flex:1;max-height:84px;border-radius:20px;background:rgba(120,160,255,.10);display:flex;align-items:center;padding:0 28px;font-size:32px;font-weight:700;overflow:hidden;white-space:nowrap}'
+'#tvg .row[x]{background:rgba(120,160,255,.22)}'
+'#tvg .row .n{width:46px;color:#6f86c9;font-weight:900}'
+'#tvg .side{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:30px;background:rgba(120,160,255,.08);padding:30px}'
+'#tvg .big{font-size:120px;font-weight:900;color:#d7ff3e;line-height:1}'
+'#tvg .cap{font-size:26px;color:#8fb2ff;letter-spacing:3px;text-transform:uppercase;margin-top:10px}'
+'#tvg .pbar{width:86%;height:22px;border-radius:11px;background:rgba(255,255,255,.12);margin-top:40px;overflow:hidden}'
+'#tvg .pbar i{display:block;height:100%;background:#d7ff3e;border-radius:11px}'
+'#tvg .tm{font-size:30px;font-weight:700;margin-top:16px;color:#cfe0ff}'
+'#tvg .cov{width:300px;height:300px;border-radius:26px;object-fit:cover;background:#111a3a}'
+'#tvg .rt{font-size:52px;font-weight:900;margin-top:26px;text-align:center}'
+'#tvg .ra{font-size:34px;color:#8fb2ff;margin-top:10px;text-align:center}'
+'#tvg .bar{display:flex;gap:26px;margin-top:30px}'
+'#tvg .btn{flex:1;height:104px;border-radius:26px;background:rgba(120,160,255,.16);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;border:4px solid transparent;text-transform:uppercase;letter-spacing:1px;text-align:center;padding:0 16px}'
+'#tvg .btn[f],#tvg .chip[f],#tvg .key[f],#tvg .sg[f]{background:#d7ff3e!important;color:#0a0e22!important;border-color:#fff!important;box-shadow:0 0 40px rgba(215,255,62,.6)}'
+'#tvg .btn[f]{transform:scale(1.04)}'
+'#tvg .ft{margin-top:18px;font-size:22px;color:#6f86c9;text-align:center;letter-spacing:1px}'
+'#tvg .pn{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(5,7,18,.97);padding:50px 80px;display:flex;gap:50px}'
+'#tvg .pL{width:1030px;display:flex;flex-direction:column}'
+'#tvg .pR{flex:1;display:flex;flex-direction:column;min-width:0}'
+'#tvg .ph{font-size:26px;color:#8fb2ff;letter-spacing:3px;text-transform:uppercase;margin-bottom:14px}'
+'#tvg .fld{height:96px;border-radius:22px;background:rgba(120,160,255,.16);border:3px solid #8fb2ff;font-size:44px;font-weight:700;display:flex;align-items:center;padding:0 28px;white-space:pre;overflow:hidden}'
+'#tvg .fld b{display:inline-block;width:4px;height:52px;background:#d7ff3e;margin-left:6px}'
+'#tvg .kb{margin-top:26px;display:flex;flex-direction:column;gap:12px}'
+'#tvg .kr{display:flex;gap:10px;justify-content:center}'
+'#tvg .key{width:74px;height:84px;border-radius:16px;background:rgba(120,160,255,.16);display:flex;align-items:center;justify-content:center;font-size:38px;font-weight:700;border:3px solid transparent;text-transform:uppercase}'
+'#tvg .key[w]{width:190px;font-size:26px}#tvg .key[s]{width:330px;font-size:26px}'
+'#tvg .sl{flex:1;display:flex;flex-direction:column;gap:10px;overflow:hidden}'
+'#tvg .sg{height:92px;flex:none;border-radius:18px;background:rgba(120,160,255,.12);border:3px solid transparent;padding:0 24px;display:flex;flex-direction:column;justify-content:center;overflow:hidden}'
+'#tvg .sg u{text-decoration:none;font-size:30px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#tvg .sg s{text-decoration:none;font-size:24px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+'#tvg .em{font-size:28px;color:#6f86c9;margin-top:30px;line-height:1.5}';
function root(){var r=document.getElementById('tvg');if(!r){var st=document.createElement('style');st.id='tvgcss';st.textContent=CSS;document.documentElement.appendChild(st);r=document.createElement('div');r.id='tvg';document.documentElement.appendChild(r);G.last=null;}return r;}
function kill(){var r=document.getElementById('tvg');if(r)r.parentNode.removeChild(r);G.last=null;}
function lay(){return G.lang==='ru'?RU:(G.lang==='en'?EN:NUM);}
function spLabel(k){return k==='lang'?(G.lang==='ru'?'ENG':'РУС'):k==='num'?(G.lang==='num'?'АБВ':'123'):k==='space'?'ПРОБЕЛ':k==='bs'?'⌫ СТЕРЕТЬ':'ОЧИСТИТЬ';}
function prog(t){try{var a=t.split('/');var f=function(x){var q=x.trim().split(':');return parseFloat(q[0])*60+parseFloat(q[1]);};var c=f(a[0]),d=f(a[1]);if(d>0)return Math.max(0,Math.min(100,Math.round(c/d*100)));}catch(e){}return 0;}
function html(){
 var S=G.S,h=String(),i;
 h+='<div class=hd><div class=lg>СОНГЛЕСС<span class=md>'+esc(S.mode)+'</span></div><div class=sc>'+esc(S.score)+'<small>ОЧКИ</small></div></div>';
 h+='<div class=tb>';
 for(i=0;i<S.tabV.length;i++){var tv=S.tabV[i];h+='<div class=chip'+(G.zone==='tabs'&&G.ti===i?' f':String())+' style=background:'+tv.bg+';color:'+tv.c+';border-color:'+tv.bd+'>'+esc(tv.t)+'</div>';}if(!S.tabV.length&&S.trk)h+='<div class=chip>'+esc(S.trk)+'</div>';
 h+='</div><div class=mid><div class=rows>';
 for(i=0;i<6;i++){var r=S.rows[i];h+='<div class=row'+(r?' x':String())+'><span class=n>'+(i+1)+'</span>'+(r?'<span style=color:'+r.c+'>'+esc(r.t)+'</span>':String())+'</div>';}
 h+='</div><div class=side>';
 if(S.kind==='guess'){h+='<div class=big>'+esc(S.len||'—')+'</div><div class=cap>длина отрывка</div><div class=pbar><i style=width:'+prog(S.time)+'%></i></div><div class=tm>'+esc(S.time)+'</div>';}
 else{h+=(S.cover?'<img class=cov>':String())+'<div class=rt>'+esc(S.title)+'</div><div class=ra>'+esc(S.art)+'</div>';}
 h+='</div></div><div class=bar>';
 for(i=0;i<G.bar.length;i++){h+='<div class=btn'+(G.zone==='bar'&&G.bi===i&&!G.panel?' f':String())+'>'+esc(G.bar[i].l)+'</div>';}
 h+='</div><div class=ft>◀ ▶ выбор · OK нажать · ▲ треки · Play слушать · Назад выход</div>';
 if(G.panel){
  h+='<div class=pn><div class=pL><div class=ph>Название трека или исполнитель</div><div class=fld>'+esc(G.text)+'<b></b></div><div class=kb>';
  var L=lay();
  for(var a=0;a<L.length;a++){h+='<div class=kr>';for(var b=0;b<L[a].length;b++){h+='<div class=key'+(G.kz==='k'&&G.kr===a&&G.kc===b?' f':String())+'>'+esc(L[a].charAt(b))+'</div>';}h+='</div>';}
  h+='<div class=kr>';
  for(var c=0;c<SP.length;c++){h+='<div class=key '+(SP[c]==='space'?'s':'w')+(G.kz==='k'&&G.kr===L.length&&G.kc===c?' f':String())+'>'+spLabel(SP[c])+'</div>';}
  h+='</div></div></div><div class=pR><div class=ph>Выберите трек ▶</div><div class=sl>';
  if(!G.sug.length){h+='<div class=em>'+(G.text.length<2?'Наберите 2–3 буквы — здесь появятся подсказки. Выберите трек стрелкой вправо и нажмите OK.':'Ищу…')+'</div>';}
  var st=Math.max(0,Math.min(G.si-3,G.sug.length-8));
  for(var e=st;e<G.sug.length&&e<st+8;e++){var parts=G.sug[e].split(' - ');var ar=parts[0],ti=parts.slice(1).join(' - ');h+='<div class=sg'+(G.kz==='s'&&G.si===e?' f':String())+'><u>'+esc(ti||ar)+'</u><s>'+esc(ti?ar:String())+'</s></div>';}
  h+='</div></div></div>';
 }
 return h;
}
function setReal(v){var S=G.S;if(!S||!S.inp)return;try{var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(S.inp,v);S.inp.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}
function openP(){var S=G.S;if(!S||!S.inp)return;G.panel=true;G.text=String();G.kz='k';G.kr=0;G.kc=0;G.si=0;G.sug=[];G.sugB=[];try{S.inp.readOnly=true;S.inp.setAttribute('inputmode','none');S.inp.focus();}catch(e){}setReal(String());}
function closeP(){var S=G.S;G.panel=false;G.text=String();G.sug=[];G.sugB=[];if(S&&S.inp){setReal(String());try{S.inp.blur();}catch(e){}}}
function type(ch){if(G.text.length<60){G.text+=ch;setReal(G.text);G.si=0;}}
function bsp(){G.text=G.text.slice(0,-1);setReal(G.text);G.si=0;}
function mkbar(){var S=G.S,b=[];
 if(S.kind==='guess'){b.push({l:'▶ Слушать',f:function(){T.fire(G.S.play);}});b.push({l:'⌨ Ответить',f:openP});if(S.skip)b.push({l:txt(S.skip),f:function(){setReal(String());setTimeout(function(){var k=G.S&&G.S.skip;if(k)T.fire(k);},120);}});}
 else{S.btns.slice(0,4).forEach(function(x,i){b.push({l:txt(x)||x.getAttribute('aria-label'),f:function(){var y=G.S&&G.S.btns[i];if(y)T.fire(y);}});});}
 G.bar=b;}
function tick(){
 var S=null;try{S=find();}catch(e){S=null;}
 if(!S){if(G.act){G.act=false;G.panel=false;kill();}return;}
 if(S.inp){try{S.inp.readOnly=true;S.inp.setAttribute('inputmode','none');if(!G.panel&&document.activeElement===S.inp)S.inp.blur();}catch(e){}}
 var was=G.kind;G.S=S;G.act=true;G.kind=S.kind;mkbar();
 if(was!==S.kind){G.zone='bar';G.bi=S.kind==='guess'?0:G.bar.length-1;if(S.kind!=='guess')G.panel=false;}
 if(G.bi>=G.bar.length)G.bi=G.bar.length-1;if(G.ti>=S.tabV.length)G.ti=0;
 if(G.panel){
  if(!S.inp){G.panel=false;}else{
   if(document.activeElement!==S.inp){try{S.inp.readOnly=true;S.inp.focus();}catch(e){}}
   var bl=[].slice.call(S.inp.parentElement.querySelectorAll('button[type=button]'));G.sugB=bl;G.sug=bl.map(txt);
   if(G.si>=G.sug.length)G.si=Math.max(0,G.sug.length-1);if(G.kz==='s'&&!G.sug.length)G.kz='k';}
 }
 var r=root(),h=html();
 if(h!==G.last){G.last=h;r.innerHTML=h;if(S.cover){var im=r.querySelector('img.cov');if(im)im.src=S.cover;}}
}
function pick(){var b=G.sugB[G.si];if(!b)return;T.fire(b);G.bi=0;setTimeout(function(){G.panel=false;G.text=String();var S=G.S;if(S&&S.inp){try{S.inp.blur();}catch(e){}}},350);}
function pkey(k,ev){
 var L=lay(),rows=L.length+1,len=function(r){return r<L.length?L[r].length:SP.length;};
 if(k===10009||k===27){closeP();return;}
 if(G.kz==='s'){
  if(k===38){if(G.si>0)G.si--;}else if(k===40){if(G.si<G.sug.length-1)G.si++;}else if(k===37){G.kz='k';}else if(k===13){pick();}
  return;}
 if(k===37){if(G.kc>0)G.kc--;}
 else if(k===39){if(G.kc<len(G.kr)-1)G.kc++;else if(G.sug.length){G.kz='s';}}
 else if(k===38){if(G.kr>0){var o1=len(G.kr);G.kr--;G.kc=Math.min(len(G.kr)-1,Math.round(G.kc*(len(G.kr)-1)/Math.max(1,o1-1)));}}
 else if(k===40){if(G.kr<rows-1){var o2=len(G.kr);G.kr++;G.kc=Math.min(len(G.kr)-1,Math.round(G.kc*(len(G.kr)-1)/Math.max(1,o2-1)));}}
 else if(k===13){
  if(G.kr<L.length){type(L[G.kr].charAt(G.kc));}
  else{var s=SP[G.kc];if(s==='lang'){G.lang=G.lang==='ru'?'en':'ru';G.kr=lay().length;}else if(s==='num'){G.lang=G.lang==='num'?'ru':'num';G.kr=lay().length;}else if(s==='space'){type(' ');}else if(s==='bs'){bsp();}else{G.text=String();setReal(G.text);}}
 }
 else if(k===8){bsp();}
 else if(k>=48&&k<=57&&!(ev.key&&ev.key.length===1)){type(String(k-48));}
 else if(ev.key&&ev.key.length===1){type(ev.key.toLowerCase());}
}
G.key=function(ev){
 var k=ev.keyCode;
 if(k===65376||k===65385)return;
 T.stop(ev);
 if(G.panel){pkey(k,ev);tick();return;}
 if(k===10009||k===27){T.back();return;}
 if(k===10182){T.exit();return;}
 if(k===415||k===19||k===10252){if(G.bar[0])G.bar[0].f();return;}
 if(G.zone==='bar'){
  if(k===37){if(G.bi>0)G.bi--;}else if(k===39){if(G.bi<G.bar.length-1)G.bi++;}else if(k===38){if(G.S&&G.S.tabV.length)G.zone='tabs';}else if(k===13){var b=G.bar[G.bi];if(b)b.f();}
 }else{
  var n=G.S?G.S.tabV.length:0;
  if(k===37){if(G.ti>0)G.ti--;}else if(k===39){if(G.ti<n-1)G.ti++;}else if(k===40){G.zone='bar';}else if(k===13){var tb=G.S&&G.S.tabs[G.ti];if(tb)T.fire(tb);G.zone='bar';}
 }
 tick();
};
setInterval(tick,180);
})();
