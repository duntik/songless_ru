(function(){
// Игровой экран режима «Лайт»: четыре варианта ответа и таймер.
var T=window.__tv;if(!T||T.l)return;
var L=T.l={act:false,zone:'bar',ri:0,S:null,sig:null,kind:null,root:null};
var NL=String.fromCharCode(10);
function vis(e){if(!e)return false;var r=e.getBoundingClientRect();return r.width>3&&r.height>3;}
function txt(e){return e?String(e.innerText||e.textContent||String()).split(NL).join(' ').split(String.fromCharCode(160)).join(' ').trim():String();}
function own(e){var s=String();for(var j=0;j<e.childNodes.length;j++){if(e.childNodes[j].nodeType===3)s+=e.childNodes[j].nodeValue;}return s.trim();}
function after(a,b){return !!(a.compareDocumentPosition(b)&4);}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined&&x!==null)e.textContent=x;return e;}
function rgb(s){var m=String(s).match(/[0-9.]+/g)||[];return m.length>=3&&(m.length<4||parseFloat(m[3])>0.3)?[+m[0],+m[1],+m[2]]:null;}
function find(){
 if(location.pathname.indexOf('/play')!==0||location.search.indexOf('light=1')<0)return null;
 var rows=[].slice.call(document.querySelectorAll('div[aria-disabled]')).filter(function(r){return !r.closest('#tvl')&&vis(r);});
 if(rows.length<2)return null;
 var S={rows:[],play:null,next:null};
 rows.forEach(function(r){
  var ls=String(r.innerText||String()).split(NL).map(function(x){return x.trim();}).filter(function(x){return x&&x!=='&'&&x.toUpperCase()!=='ПОСЛУШАТЬ';});
  var b=r.querySelector('button'),mark=0;
  if(b&&b.getAttribute('aria-label')){var c=rgb(getComputedStyle(b).borderTopColor);if(c){if(c[1]>180&&c[0]<230)mark=1;else if(c[0]>180&&c[1]<140)mark=-1;}}
  S.rows.push({e:r,t:ls[0]||String(),a:ls.slice(1).join(' & '),on:r.getAttribute('aria-disabled')==='false',mark:mark,dim:parseFloat(getComputedStyle(r).opacity)<0.9});
 });
 var last=rows[rows.length-1];
 var bs=[].slice.call(document.querySelectorAll('button')).filter(function(b){return !b.closest('#tvl')&&vis(b)&&after(last,b)&&!last.contains(b);});
 for(var i=0;i<bs.length;i++){var r=bs[i].getBoundingClientRect(),t=txt(bs[i]);
  if(!S.next&&r.width>300&&t)S.next=bs[i];
  else if(!S.play&&Math.abs(r.width-r.height)<4&&r.width>=50&&!t)S.play=bs[i];}
 S.kind=S.next?'result':(S.play?'guess':null);
 if(!S.kind)return null;
 S.nextT=S.next?txt(S.next):String();
 S.sec=String();S.pts=String();S.trk=String();
 var sp=document.querySelectorAll('span,p,div');
 for(var k=0;k<sp.length;k++){var s=sp[k];if(s.closest('#tvl'))continue;var o=own(s);if(!o||o.length>18)continue;
  if(!S.sec&&o==='сек'){var n=parseInt(txt(s.parentElement),10);if(n>=0)S.sec=String(n);}
  else if(!S.pts&&o.indexOf('очк')>=0)S.pts=o;
  else if(!S.trk&&o==='Трек')S.trk=txt(s.parentElement);}
 var h=document.querySelector('h1');var p=h&&h.parentElement&&h.parentElement.querySelector('p');S.mode=txt(p);
 S.score=String();var ps=document.querySelectorAll('p');
 for(var m=0;m<ps.length;m++){if(txt(ps[m]).toUpperCase()==='ОЧКИ'&&!ps[m].closest('#tvl')){S.score=txt(ps[m].parentElement).split(txt(ps[m])).join(String()).trim();break;}}
 return S;
}
var CSS=[
'#tvl{position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:2147483000;background:#0b0d17;color:#fff;font-family:inherit;overflow:hidden;text-align:left;padding:40px 70px}',
'#tvl *{box-sizing:border-box}',
'#tvl .hd{display:flex;align-items:center;justify-content:space-between;height:70px}',
'#tvl .lg{font-size:44px;font-weight:900;font-style:italic;color:#d7f205}',
'#tvl .lg i{font-size:22px;color:#8f96b8;font-style:normal;font-weight:800;letter-spacing:3px;text-transform:uppercase;margin-left:22px}',
'#tvl .sc{font-size:26px;font-weight:800;color:#8f96b8}',
'#tvl .sc b{color:#d7f205;font-size:40px;margin-left:14px}',
'#tvl .bd{display:flex;gap:30px;margin-top:26px}',
'#tvl .ls{width:1240px}',
'#tvl .rw{height:170px;border-radius:30px;background:#171b2e;border:5px solid transparent;margin-bottom:20px;display:flex;align-items:center;padding:0 34px}',
'#tvl .nm{width:76px;height:76px;border-radius:38px;background:#232842;font-size:36px;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none;margin-right:30px;color:#c9cee6}',
'#tvl .tx{min-width:0;flex:1}',
'#tvl .tt{font-size:38px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#tvl .ar{font-size:24px;font-weight:600;color:#8f96b8;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#tvl .rw.f{border-color:#d7f205;background:#20263f}',
'#tvl .rw.f .nm{background:#d7f205;color:#000}',
'#tvl .rw.off{opacity:.55}',
'#tvl .rw.ok{border-color:#7ddc1f;background:#1d3413}',
'#tvl .rw.ok .nm{background:#7ddc1f;color:#000}',
'#tvl .rw.no{border-color:#ff4444;background:#3a1620}',
'#tvl .rw.no .nm{background:#ff4444;color:#000}',
'#tvl .rw.dim{opacity:.4}',
'#tvl .pn{flex:1;border-radius:30px;background:#171b2e;height:740px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center}',
'#tvl .tm{font-size:200px;font-weight:900;color:#d7f205;line-height:200px}',
'#tvl .cp{font-size:24px;font-weight:800;letter-spacing:4px;color:#8f96b8;text-transform:uppercase;margin-top:6px}',
'#tvl .pt{font-size:40px;font-weight:900;margin-top:44px}',
'#tvl .tp{font-size:22px;font-weight:600;color:#8f96b8;margin-top:30px;line-height:30px}',
'#tvl .br{position:absolute;left:70px;right:70px;bottom:64px;display:flex;gap:20px}',
'#tvl .bt{flex:1;height:84px;border-radius:42px;background:#232842;border:5px solid transparent;font-size:30px;font-weight:900;text-transform:uppercase;display:flex;align-items:center;justify-content:center}',
'#tvl .bt.f{background:#d7f205;color:#000}',
'#tvl .ft{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:18px;color:#6f7699;font-weight:600}'
].join(NL);
function css(){if(document.getElementById('tvl-css'))return;var st=document.createElement('style');st.id='tvl-css';st.textContent=CSS;document.documentElement.appendChild(st);}
function render(){
 var S=L.S;if(!S)return;
 var sig=JSON.stringify([S.kind,S.sec,S.pts,S.trk,S.mode,S.score,S.nextT,L.zone,L.ri,S.rows.map(function(r){return [r.t,r.a,r.on,r.mark,r.dim];})]);
 if(sig===L.sig)return;L.sig=sig;
 var R=L.root;R.textContent=String();
 var hd=el('div','hd'),lg=el('div','lg','СОНГЛЕСС');lg.appendChild(el('i',null,(S.mode||String())+(S.trk?'  ·  '+S.trk:String())));hd.appendChild(lg);
 var sc=el('div','sc','ОЧКИ');sc.appendChild(el('b',null,S.score||'0'));hd.appendChild(sc);R.appendChild(hd);
 var bd=el('div','bd'),ls=el('div','ls');
 S.rows.forEach(function(r,i){var c='rw';
  if(S.kind==='result'){if(r.mark>0)c+=' ok';else if(r.mark<0)c+=' no';else c+=' dim';}
  else{if(!r.on)c+=' off';if(L.zone==='rows'&&L.ri===i)c+=' f';}
  var w=el('div',c);w.appendChild(el('div','nm',String(i+1)));var x=el('div','tx');x.appendChild(el('div','tt',r.t));x.appendChild(el('div','ar',r.a));w.appendChild(x);ls.appendChild(w);});
 bd.appendChild(ls);
 var pn=el('div','pn');
 if(S.kind==='guess'){pn.appendChild(el('div','tm',S.sec||'–'));pn.appendChild(el('div','cp','секунд'));if(S.pts)pn.appendChild(el('div','pt',S.pts));
  pn.appendChild(el('div','tp',S.rows[0]&&S.rows[0].on?'Выберите ответ стрелками или цифрами 1–4':'Нажмите «Слушать», потом выберите ответ'));}
 else{var ok=false,no=false;S.rows.forEach(function(r){if(r.mark<0)no=true;if(r.mark>0)ok=true;});
  pn.appendChild(el('div','pt',no?'Мимо':(ok?'Верно!':'Время вышло')));if(S.pts)pn.appendChild(el('div','tp',S.pts));}
 bd.appendChild(pn);R.appendChild(bd);
 var br=el('div','br');
 br.appendChild(el('div','bt'+(L.zone==='bar'?' f':String()),S.kind==='guess'?'▶  Слушать':(S.nextT||'Дальше')));
 R.appendChild(br);
 R.appendChild(el('div','ft','Стрелки — выбор  ·  OK — нажать  ·  1–4 — быстрый ответ  ·  Назад — выход'));
}
function listen(){var S=L.S;if(S&&S.play){T.fire(S.play);L.zone='rows';if(L.ri>=S.rows.length)L.ri=0;}}
function pick(i){var S=L.S;if(!S||S.kind!=='guess')return;var r=S.rows[i];if(!r)return;if(!r.on){listen();L.ri=i;return;}L.ri=i;T.fire(r.e);}
function key(ev){
 var k=ev.keyCode,S=L.S;
 if(k===10182){T.stop(ev);T.exit();return;}
 if(k===10009||k===27){T.stop(ev);T.back();return;}
 if(!S)return;
 var n=(k>=49&&k<=52)?k-49:((k>=97&&k<=100)?k-97:-1);
 if([37,38,39,40,13,415,19,10252].indexOf(k)<0&&n<0)return;
 T.stop(ev);
 if(S.kind==='result'){if(k===13&&S.next)T.fire(S.next);return;}
 if(n>=0){pick(n);}
 else if(k===415||k===19||k===10252){listen();}
 else if(L.zone==='bar'){if(k===13)listen();else if(k===38){L.zone='rows';L.ri=S.rows.length-1;}}
 else{if(k===38){if(L.ri>0)L.ri--;}else if(k===40){if(L.ri<S.rows.length-1)L.ri++;else L.zone='bar';}else if(k===13)pick(L.ri);}
 render();
}
function tick(){
 var S=null;try{S=find();}catch(e){S=null;}
 if(!S){if(L.act){L.act=false;L.S=null;L.sig=null;if(L.root)L.root.style.display='none';}return;}
 if(!L.root){css();L.root=el('div');L.root.id='tvl';document.body.appendChild(L.root);}
 if(!L.act){L.act=true;L.root.style.display='block';L.zone='bar';L.ri=0;}
 if(S.kind!==L.kind){L.kind=S.kind;L.zone='bar';L.ri=0;}
 L.S=S;render();
}
L.key=key;setInterval(tick,200);
})();
