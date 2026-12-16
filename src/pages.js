(function(){
// Экраны «Артисты» (марафон) и «Чемпионы». Оформление общее с меню (класс .tvm).
var T=window.__tv;if(!T||T.p||!T.ui)return;
var U=T.ui,el=U.el,COLS=6,PAGE=48;
var P=T.p={act:false,ime:false,kind:null,root:null,zone:'top',ti:0,gi:0,all:null,list:[],ec:[],sel:[],q:String(),modal:null,oi:0,opts:[],tab:0,data:null};
var NL=String.fromCharCode(10);
var TABS=[['duels','Рейтинг'],['levels','Уровни'],['streaks','Серии'],['predictors','Прогнозы']];
var MODES=[['Классика','Ручной ввод названия трека',String()],['Лайт','Выбор из вариантов ответа','&light=1'],['Реверс','Трек играет задом наперёд','&reverse=1']];
function kindOf(){var p=location.pathname;if(p==='/artists')return 'art';if(p==='/leaderboard')return 'top';return null;}
function css(){U.css();if(document.getElementById('tvp-css'))return;var s=[
'.tvm .cd.on{background:#26331a}',
'.tvm .cd.on .cn{color:#d7f205}',
'.tvm .cv.r{border-radius:126px}',
'.tvm .sl{font-size:20px;font-weight:600;color:#8f96b8;margin:16px 0 0;height:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.tvm .sl b{color:#d7f205}',
'.tvm .lb{display:flex;flex-wrap:wrap;gap:14px 20px;padding-bottom:120px;margin-top:24px}',
'.tvm .lr{width:880px;height:92px;border-radius:24px;background:#171b2e;border:4px solid transparent;display:flex;align-items:center;padding:0 26px}',
'.tvm .lr .rk{width:86px;font-size:30px;font-weight:900;color:#8f96b8;flex:none}',
'.tvm .lr.t3 .rk{color:#d7f205}',
'.tvm .lr img,.tvm .lr .av{width:60px;height:60px;border-radius:30px;object-fit:cover;flex:none;background:#232842;margin-right:22px}',
'.tvm .lr .un{flex:1;min-width:0;font-size:26px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.tvm .lr .sv{font-size:28px;font-weight:900;color:#d7f205;flex:none;margin-left:20px}',
'.tvm .lr.f{transform:none}'
];var st=document.createElement('style');st.id='tvp-css';st.textContent=s.join(NL);document.documentElement.appendChild(st);}
function xhr(u,cb){var x=new XMLHttpRequest();x.open('GET',U.base()+u);x.onload=function(){var j=null;try{j=JSON.parse(x.responseText);}catch(e){}cb(j);};x.onerror=function(){cb(null);};x.send();}
function num(n){var s=String(Math.round(n)),o=String();while(s.length>3){o=' '+s.slice(-3)+o;s=s.slice(0,-3);}return s+o;}
function note(t){P.eg.appendChild(el('div','em',t));}
function build(){
 css();
 var r=el('div','tvm');r.id='tvp';
 var hd=el('div','hd');hd.appendChild(el('div','lg',P.kind==='art'?'АРТИСТЫ':'ЧЕМПИОНЫ'));
 hd.appendChild(el('div','hh',P.kind==='art'?'OK — выбрать исполнителя  ·  Play — играть подборку  ·  Назад — в меню':'Стрелки — листать  ·  Назад — в меню'));r.appendChild(hd);
 var vp=el('div','vp'),sc=el('div','sc');vp.appendChild(sc);r.appendChild(vp);P.sc=sc;
 var fr=el('div','row');fr.style.marginTop='18px';P.et=[];
 if(P.kind==='art'){
  var b1=el('div','ch','Играть подборку');fr.appendChild(b1);P.et.push(b1);
  var b2=el('div','ch','Очистить');fr.appendChild(b2);P.et.push(b2);
  var inp=el('input','ch');inp.type='text';inp.placeholder='Поиск исполнителя';inp.readOnly=true;fr.appendChild(inp);P.et.push(inp);P.inp=inp;
  inp.addEventListener('blur',function(){if(P.ime)endSearch();});
  sc.appendChild(fr);
  P.esl=el('div','sl');sc.appendChild(P.esl);
  P.eg=el('div','gr');sc.appendChild(P.eg);
 }else{
  TABS.forEach(function(t){var c=el('div','ch',t[1]);fr.appendChild(c);P.et.push(c);});
  sc.appendChild(fr);
  P.eg=el('div','lb');sc.appendChild(P.eg);
 }
 var md=el('div','md');r.appendChild(md);P.emd=md;
 document.body.appendChild(r);P.root=r;
}
function ids(){return P.sel.map(function(a){return a.yandexId;});}
function isSel(a){return ids().indexOf(a.yandexId)>=0;}
function addMore(){
 var from=P.ec.length,to=Math.min(P.list.length,from+PAGE);
 for(var i=from;i<to;i++){var a=P.list[i];var d=el('div',isSel(a)?'cd on':'cd');var c=el('div','cv r');
  if(a.avatarUrl){var im=el('img');im.loading='lazy';im.src=U.sz(a.avatarUrl,300);c.appendChild(im);}else c.textContent=String(a.name||'?').charAt(0).toUpperCase();
  d.appendChild(c);d.appendChild(el('div','cn',a.name));d.appendChild(el('div','cm',(a.trackCount||0)+' треков'));P.eg.appendChild(d);P.ec.push(d);}
}
function refill(){
 P.eg.textContent=String();P.ec=[];P.gi=0;
 var q=P.q.toLowerCase();
 P.list=!q?P.all:P.all.filter(function(a){return String(a.searchString||a.normalized||a.name||String()).toLowerCase().indexOf(q)>=0;});
 if(!P.list.length)note('Никого не найдено');else addMore();
 if(P.zone==='grid'&&!P.ec.length)P.zone='top';
 focus();
}
function selLine(){if(P.kind!=='art')return;P.esl.textContent=String();
 if(!P.sel.length){P.esl.textContent='Выберите одного или до 10 исполнителей — в игре будут только их треки';return;}
 P.esl.appendChild(el('b',null,'Подборка ('+P.sel.length+'/10): '));P.esl.appendChild(document.createTextNode(P.sel.map(function(a){return a.name;}).join(', ')));}
function marks(){for(var i=0;i<P.ec.length;i++){if(isSel(P.list[i]))P.ec[i].classList.add('on');else P.ec[i].classList.remove('on');}selLine();}
function fillTop(){
 P.eg.textContent=String();P.ec=[];
 var a=(P.data&&P.data[TABS[P.tab][0]])||[];
 if(!P.data){note('Загрузка…');return;}
 if(!a.length){note('Пока пусто');return;}
 a.forEach(function(u,i){var d=el('div',i<3?'lr t3':'lr');d.appendChild(el('div','rk','#'+(i+1)));
  var src=u.photoUrl?(String(u.photoUrl).indexOf('http')===0?u.photoUrl:U.base()+u.photoUrl):null;
  if(src){var im=el('img');im.loading='lazy';im.src=src;d.appendChild(im);}else d.appendChild(el('div','av'));
  d.appendChild(el('div','un',u.username));d.appendChild(el('div','sv',num(u.score||0)));P.eg.appendChild(d);P.ec.push(d);});
}
function load(){
 if(P.kind==='art'){note('Загрузка исполнителей…');xhr('/api/artists',function(j){P.eg.textContent=String();if(!j||!j.artists){note('Не удалось загрузить список');return;}P.all=j.artists;try{var s=JSON.parse(sessionStorage.getItem('tvp-sel')||'[]');P.sel=P.all.filter(function(a){return s.indexOf(a.yandexId)>=0;});}catch(e){}P.zone='grid';refill();selLine();});selLine();}
 else{fillTop();xhr('/api/leaderboard',function(j){if(!j){P.eg.textContent=String();note('Не удалось загрузить рейтинг');return;}P.data=j;fillTop();focus();});}
}
function cur(){if(P.zone==='top')return P.et[P.ti];return P.ec[P.gi]||null;}
function focus(){
 if(!P.root)return;
 var o=P.root.querySelectorAll('.f'),i;for(i=0;i<o.length;i++)o[i].classList.remove('f');
 if(P.kind==='top'){for(i=0;i<P.et.length;i++){if(i===P.tab)P.et[i].classList.add('on');else P.et[i].classList.remove('on');}}
 if(P.modal){P.eo[P.oi].classList.add('f');return;}
 var e=cur();if(!e&&P.zone==='grid'){P.zone='top';e=cur();}
 if(!e)return;e.classList.add('f');
 var y=P.zone==='grid'?e.offsetTop-(P.kind==='art'?300:420):0;
 var max=Math.max(0,P.sc.offsetHeight-984);if(y>max)y=max;if(y<0)y=0;
 P.sc.style.transform='translateY(-'+y+'px)';
}
function saveSel(){try{sessionStorage.setItem('tvp-sel',JSON.stringify(ids()));}catch(e){}}
function play(list,sfx){if(!list.length)return;saveSel();var lang=list[0].language==='en'?'en':'ru';T.nav(U.base()+'/play?mode=infinite&artists='+encodeURIComponent(list.map(function(a){return a.yandexId;}).join(','))+'&lang='+lang+sfx);}
function openM(a){
 // a — исполнитель под курсором или null (играть уже собранную подборку)
 var set=P.sel.slice();if(a&&!isSel(a))set.push(a);
 if(!set.length)return;
 P.modal={a:a,set:set};P.oi=0;P.opts=[];
 var md=P.emd;md.textContent=String();var b=el('div','mb');
 var c=el('div','cv r');var first=a||set[0];if(first.avatarUrl){var im=el('img');im.src=U.sz(first.avatarUrl,400);c.appendChild(im);}else c.textContent=String(first.name).charAt(0);b.appendChild(c);
 var r=el('div','mr');r.appendChild(el('div','mn',a?a.name:'Подборка'));
 r.appendChild(el('div','ma',set.length>1?'В игре: '+set.map(function(x){return x.name;}).join(', '):'Марафон по трекам исполнителя'));
 P.eo=[];
 MODES.forEach(function(m){var x=el('div','ob');x.appendChild(el('b',null,m[0]));x.appendChild(el('i',null,m[1]));r.appendChild(x);P.eo.push(x);P.opts.push(function(){play(set,m[2]);});});
 if(a){var inS=isSel(a);if(inS||P.sel.length<10){var x2=el('div','ob');x2.appendChild(el('b',null,inS?'Убрать из подборки':'Добавить в подборку'));x2.appendChild(el('i',null,inS?'Исполнитель больше не будет в игре':'Чтобы выбрать ещё исполнителей'));r.appendChild(x2);P.eo.push(x2);
  P.opts.push(function(){if(inS)P.sel=P.sel.filter(function(z){return z.yandexId!==a.yandexId;});else P.sel.push(a);saveSel();closeM();marks();});}}
 b.appendChild(r);md.appendChild(b);md.style.display='flex';focus();
}
function closeM(){P.modal=null;P.emd.style.display='none';focus();}
function endSearch(){P.ime=false;var v=P.inp.value.trim();P.inp.readOnly=true;try{P.inp.blur();}catch(e){}if(v!==P.q){P.q=v;if(P.all)refill();}focus();}
function pickTop(){
 if(P.kind==='top'){P.tab=P.ti;fillTop();focus();return;}
 if(P.ti===0){openM(null);}
 else if(P.ti===1){P.sel=[];saveSel();marks();}
 else{P.ime=true;P.inp.readOnly=false;P.inp.focus();try{P.inp.select();}catch(e){}}
}
function key(ev){
 var k=ev.keyCode;
 if(P.ime){if(k===65376||k===65385||k===10009||k===27||k===13){T.stop(ev);endSearch();}return;}
 if(k===10182){T.stop(ev);T.exit();return;}
 if((k===415||k===19||k===10252)&&P.kind==='art'&&!P.modal){T.stop(ev);openM(null);return;}
 if([37,38,39,40,13,10009,27].indexOf(k)<0)return;
 T.stop(ev);
 if(P.modal){if(k===38)P.oi=Math.max(0,P.oi-1);else if(k===40)P.oi=Math.min(P.eo.length-1,P.oi+1);else if(k===13){P.opts[P.oi]();return;}else if(k===10009||k===27){closeM();return;}focus();return;}
 if(k===10009||k===27){if(P.zone==='grid'&&P.gi>=COLS*2){P.zone='top';focus();}else T.back();return;}
 var cols=P.kind==='art'?COLS:2;
 if(P.zone==='top'){
  if(k===37)P.ti=Math.max(0,P.ti-1);else if(k===39)P.ti=Math.min(P.et.length-1,P.ti+1);
  else if(k===40){if(P.ec.length){P.zone='grid';P.gi=Math.min(P.gi%cols,P.ec.length-1);}}
  else if(k===13){pickTop();return;}
  if(P.kind==='top'&&(k===37||k===39)&&P.tab!==P.ti){P.tab=P.ti;P.gi=0;fillTop();}
 }else{
  var n=P.ec.length,g=P.gi;
  if(k===37){if(g%cols>0)g--;}else if(k===39){if(g%cols<cols-1&&g<n-1)g++;}
  else if(k===38){if(g<cols)P.zone='top';else g-=cols;}
  else if(k===40){if(g+cols<n)g+=cols;else if(Math.floor(g/cols)<Math.floor((n-1)/cols))g=n-1;}
  else if(k===13){if(P.kind==='art'&&P.list[g])openM(P.list[g]);return;}
  P.gi=g;
  if(P.kind==='art'&&g>=n-COLS*2&&n<P.list.length)addMore();
 }
 focus();
}
function tick(){
 var kd=kindOf();
 if(kd){if(!P.act&&document.body){P.act=true;if(!P.root){P.kind=kd;P.ti=0;build();load();}P.root.style.display='block';focus();}}
 else if(P.act){P.act=false;if(P.root)P.root.style.display='none';}
}
P.key=key;T.own.push(function(p){return p==='/artists'||p==='/leaderboard';});setInterval(tick,120);tick();
})();
