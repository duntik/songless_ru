(function(){
var T=window.__tv;if(!T||T.m)return;
var M=T.m={act:false,ime:false,zone:'modes',mi:0,fi:0,gi:0,list:[],ec:[],cursor:null,loading:false,sort:'trending',kind:null,q:String(),modal:null,oi:0,seq:0,want:null,root:null};
var NL=String.fromCharCode(10),COLS=6;
var MODES=[{t:'Ежедневный',s:'Пять новых треков каждый день',u:'/play?mode=daily'},{t:'Онлайн',s:'Битва с другими игроками',u:'/battle'},{t:'Артисты',s:'Марафон по любимому исполнителю',u:'/artists'},{t:'Чемпионы',s:'Таблица лидеров',u:'/leaderboard'},{t:'Профиль',s:'Вход и статистика',u:'/profile'}];
var SORTS=[['trending','Топ за сутки'],['top','Популярные'],['rating','По рейтингу'],['new','Новые']];
var KINDS=[[null,'Все'],['music','Музыка'],['picture','Картинки'],['emoji','Эмодзи']];
var OPTS=[['Классика','Ручной ввод названия трека',String()],['Лайт','Выбор из вариантов ответа','&light=1'],['Реверс','Трек играет задом наперёд','&reverse=1']];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined&&x!==null)e.textContent=x;return e;}
function fmt(n){if(n>=1000000)return (n/1000000).toFixed(1)+'M';if(n>=1000)return (n/1000).toFixed(1)+'K';return String(n);}
function plural(n){var a=n%10,b=n%100;if(a===1&&b!==11)return 'трек';if(a>=2&&a<=4&&(b<12||b>14))return 'трека';return 'треков';}
function base(){var o=String(location.origin);return o.indexOf('http')===0?o:'https://songless.ru';}
function css(){if(document.getElementById('tvm-css'))return;var s=[
'.tvm{position:fixed;left:0;top:0;width:1920px;height:1080px;z-index:2147483000;background:#0b0d17;color:#fff;font-family:inherit;overflow:hidden;text-align:left}',
'.tvm *{box-sizing:border-box}',
'.tvm .hd{position:absolute;left:0;top:0;width:1920px;height:96px;padding:0 70px;display:flex;align-items:center;justify-content:space-between;background:#0b0d17;z-index:3}',
'.tvm .lg{font-size:44px;font-weight:900;font-style:italic;color:#d7f205;letter-spacing:1px}',
'.tvm .hh{font-size:19px;color:#8f96b8;font-weight:600}',
'.tvm .vp{position:absolute;left:0;top:96px;width:1920px;height:984px;overflow:hidden}',
'.tvm .sc{position:absolute;left:70px;top:0;width:1780px;transition:transform .18s}',
'.tvm .st{font-size:21px;font-weight:800;letter-spacing:3px;color:#8f96b8;text-transform:uppercase;margin:18px 0 14px}',
'.tvm .row{display:flex;gap:20px;align-items:center}',
'.tvm .mt{width:340px;height:150px;border-radius:26px;background:#171b2e;border:4px solid transparent;padding:20px 24px;display:flex;flex-direction:column;justify-content:flex-end;transition:transform .12s}',
'.tvm .mt b{font-size:30px;font-weight:900;font-style:italic;text-transform:uppercase}',
'.tvm .mt i{font-size:17px;font-style:normal;color:#8f96b8;margin-top:6px;font-weight:600;line-height:21px}',
'.tvm .mt.a{background:linear-gradient(135deg,#34470f,#171b2e 72%)}',
'.tvm .mt.a b{color:#d7f205}',
'.tvm .ch{height:56px;padding:0 24px;border-radius:28px;background:#171b2e;border:4px solid transparent;font-size:19px;font-weight:800;text-transform:uppercase;display:flex;align-items:center;white-space:nowrap;color:#c9cee6;flex:none}',
'.tvm .ch.on{background:#d7f205;color:#000}',
'.tvm .sp{width:10px;flex:none}',
'.tvm input.ch{flex:1;min-width:0;outline:none;color:#fff;font-family:inherit;text-transform:none}',
'.tvm .gr{display:flex;flex-wrap:wrap;gap:24px 20px;padding-bottom:120px;margin-top:24px}',
'.tvm .cd{width:280px;border-radius:24px;background:#171b2e;border:4px solid transparent;padding:10px;transition:transform .12s}',
'.tvm .cv{width:252px;height:252px;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,#2a3060,#151936);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;font-size:90px;font-weight:900;color:#5660b4}',
'.tvm .cv img{display:block;object-fit:cover;width:100%;height:100%}',
'.tvm .cv.q img{width:50%;height:50%}',
'.tvm .cn{font-size:21px;font-weight:800;line-height:26px;height:52px;overflow:hidden;margin-top:12px;word-break:break-word}',
'.tvm .cm{font-size:16px;color:#8f96b8;font-weight:600;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.tvm .f{border-color:#d7f205!important;transform:scale(1.04)}',
'.tvm .ch.f{transform:none}',
'.tvm .em{font-size:26px;color:#8f96b8;padding:60px 0;width:100%;text-align:center}',
'.tvm .md{position:absolute;left:0;top:0;width:1920px;height:1080px;background:rgba(5,6,12,.88);z-index:5;display:none;align-items:center;justify-content:center}',
'.tvm .mb{width:1180px;border-radius:36px;background:#171b2e;padding:44px;display:flex;gap:44px}',
'.tvm .mb .cv{width:400px;height:400px;flex:none;border-radius:24px;font-size:150px}',
'.tvm .mr{flex:1;min-width:0;display:flex;flex-direction:column}',
'.tvm .mn{font-size:40px;font-weight:900;line-height:46px;max-height:92px;overflow:hidden}',
'.tvm .ma{font-size:20px;color:#8f96b8;font-weight:600;margin:10px 0 12px}',
'.tvm .ob{border-radius:22px;background:#232842;border:4px solid transparent;padding:16px 26px;margin-top:14px}',
'.tvm .ob b{display:block;font-size:26px;font-weight:900;text-transform:uppercase;font-style:italic}',
'.tvm .ob i{display:block;font-size:17px;font-style:normal;color:#8f96b8;font-weight:600;margin-top:4px}',
'.tvm .ob.f{background:#d7f205;transform:none}',
'.tvm .ob.f b{color:#000}',
'.tvm .ob.f i{color:#2c3300}'
];var st=document.createElement('style');st.id='tvm-css';st.textContent=s.join(NL);document.documentElement.appendChild(st);}
function sz(u,n){var k=u.lastIndexOf('/');if(u.indexOf('avatars.yandex')>0&&u.slice(k+1).indexOf('x')>0)return u.slice(0,k+1)+n+'x'+n;return u;}
function cover(p){var c=el('div','cv'),cs=p.covers||[],i,im;if(cs.length>=4){c.className='cv q';for(i=0;i<4;i++){im=el('img');im.loading='lazy';im.src=sz(cs[i],200);c.appendChild(im);}}else if(cs.length){im=el('img');im.loading='lazy';im.src=sz(cs[0],400);c.appendChild(im);}else{c.textContent=String(p.name||'?').trim().charAt(0).toUpperCase();}return c;}
function meta(p){return p.trackCount+' '+plural(p.trackCount)+' · '+fmt(p.uniquePlayers||0)+' игроков';}
function build(){
 css();
 var r=el('div','tvm');r.id='tvm';
 var hd=el('div','hd');hd.appendChild(el('div','lg','СОНГЛЕСС'));hd.appendChild(el('div','hh','Стрелки — выбор  ·  OK — открыть  ·  Назад — выход'));r.appendChild(hd);
 var vp=el('div','vp'),sc=el('div','sc');vp.appendChild(sc);r.appendChild(vp);
 sc.appendChild(el('div','st','Режимы'));
 var mr=el('div','row');M.em=[];
 MODES.forEach(function(m,i){var t=el('div',i===0?'mt a':'mt');t.appendChild(el('b',null,m.t));t.appendChild(el('i',null,m.s));mr.appendChild(t);M.em.push(t);});
 sc.appendChild(mr);
 sc.appendChild(el('div','st','Плейлисты'));
 var fr=el('div','row');M.ef=[];
 SORTS.forEach(function(s){var c=el('div','ch',s[1]);fr.appendChild(c);M.ef.push(c);});
 fr.appendChild(el('div','sp'));
 KINDS.forEach(function(s){var c=el('div','ch',s[1]);fr.appendChild(c);M.ef.push(c);});
 fr.appendChild(el('div','sp'));
 var inp=el('input','ch');inp.type='text';inp.placeholder='Поиск плейлиста';inp.readOnly=true;inp.value=M.q;fr.appendChild(inp);M.ef.push(inp);M.inp=inp;
 sc.appendChild(fr);
 var g=el('div','gr');sc.appendChild(g);M.eg=g;M.sc=sc;
 var md=el('div','md');r.appendChild(md);M.emd=md;
 document.body.appendChild(r);M.root=r;
 inp.addEventListener('blur',function(){if(M.ime)endSearch();});
}
function addCards(a){a.forEach(function(p){var d=el('div','cd');d.appendChild(cover(p));d.appendChild(el('div','cn',p.name));d.appendChild(el('div','cm',meta(p)));M.eg.appendChild(d);M.ec.push(d);M.list.push(p);});}
function note(t){M.eg.appendChild(el('div','em',t));}
function load(more){
 if(more&&(M.loading||!M.cursor))return;
 var seq=++M.seq;M.loading=true;
 var q=['sort='+M.sort];if(M.kind)q.push('kind='+M.kind);if(M.q)q.push('q='+encodeURIComponent(M.q));if(more)q.push('cursor='+encodeURIComponent(M.cursor));
 if(!more){M.list=[];M.ec=[];M.cursor=null;M.eg.textContent=String();note('Загрузка…');}
 var x=new XMLHttpRequest();x.open('GET',base()+'/api/playlists/catalog?'+q.join('&'));
 x.onload=function(){if(seq!==M.seq)return;M.loading=false;var j=null;try{j=JSON.parse(x.responseText);}catch(e){}
  if(!more)M.eg.textContent=String();
  if(!j||!j.playlists){if(!more)note('Не удалось загрузить плейлисты');focus();return;}
  M.cursor=j.nextCursor||null;addCards(j.playlists);
  if(!M.list.length)note('Ничего не найдено');
  if(M.want!==null){if(M.want<M.list.length){M.zone='grid';M.gi=M.want;}M.want=null;}
  focus();};
 x.onerror=function(){if(seq!==M.seq)return;M.loading=false;if(!more){M.eg.textContent=String();note('Нет связи с сайтом');}focus();};
 x.send();
}
function curEl(){if(M.zone==='modes')return M.em[M.mi];if(M.zone==='filt')return M.ef[M.fi];return M.ec[M.gi]||null;}
function focus(){
 if(!M.root)return;
 var o=M.root.querySelectorAll('.f'),i;for(i=0;i<o.length;i++)o[i].classList.remove('f');
 for(i=0;i<8;i++){var on=i<4?(SORTS[i][0]===M.sort):(KINDS[i-4][0]===M.kind);if(on)M.ef[i].classList.add('on');else M.ef[i].classList.remove('on');}
 if(M.modal){M.eo[M.oi].classList.add('f');return;}
 var e=curEl();if(!e&&M.zone==='grid'){M.zone='filt';e=curEl();}
 if(!e)return;e.classList.add('f');
 var y=M.zone==='grid'?e.offsetTop-300:0;
 var max=Math.max(0,M.sc.offsetHeight-984);if(y>max)y=max;if(y<0)y=0;
 M.sc.style.transform='translateY(-'+y+'px)';
}
function openM(p){M.modal=p;M.oi=0;var md=M.emd;md.textContent=String();var b=el('div','mb');b.appendChild(cover(p));var r=el('div','mr');r.appendChild(el('div','mn',p.name));r.appendChild(el('div','ma','от '+p.author+'  ·  '+meta(p)));M.eo=[];OPTS.forEach(function(o){var x=el('div','ob');x.appendChild(el('b',null,o[0]));x.appendChild(el('i',null,o[1]));r.appendChild(x);M.eo.push(x);});b.appendChild(r);md.appendChild(b);md.style.display='flex';focus();}
function closeM(){M.modal=null;M.emd.style.display='none';focus();}
function save(){try{sessionStorage.setItem('tvm',JSON.stringify({s:M.sort,k:M.kind,q:M.q,z:M.zone,mi:M.mi,gi:M.gi}));}catch(e){}}
function restore(){try{var j=JSON.parse(sessionStorage.getItem('tvm')||'null');if(j){M.sort=j.s||'trending';M.kind=j.k||null;M.q=j.q||String();M.mi=j.mi||0;M.want=(j.z==='grid')?(j.gi||0):null;}}catch(e){}}
function go(u){save();T.nav(base()+u);}
function pickF(){var i=M.fi;if(i<4){M.sort=SORTS[i][0];}else if(i<8){M.kind=KINDS[i-4][0];}else{M.ime=true;M.inp.readOnly=false;M.inp.focus();try{M.inp.select();}catch(e){}return;}M.gi=0;save();load(false);focus();}
function endSearch(){M.ime=false;var v=M.inp.value.trim();M.inp.readOnly=true;try{M.inp.blur();}catch(e){}if(v!==M.q){M.q=v;M.gi=0;save();load(false);}focus();}
function key(ev){
 var k=ev.keyCode;
 if(M.ime){if(k===65376||k===65385||k===10009||k===27||k===13){T.stop(ev);endSearch();}return;}
 if([37,38,39,40,13,10009,27].indexOf(k)<0){if(k===10182){T.stop(ev);T.exit();}return;}
 T.stop(ev);
 if(M.modal){if(k===38)M.oi=Math.max(0,M.oi-1);else if(k===40)M.oi=Math.min(OPTS.length-1,M.oi+1);else if(k===13){go('/play?mode=playlist&id='+M.modal.id+OPTS[M.oi][2]);return;}else if(k===10009||k===27){closeM();return;}focus();return;}
 if(k===10009||k===27){if(M.zone!=='modes'){M.zone='modes';focus();}else T.back();return;}
 if(M.zone==='modes'){if(k===37)M.mi=Math.max(0,M.mi-1);else if(k===39)M.mi=Math.min(MODES.length-1,M.mi+1);else if(k===40)M.zone='filt';else if(k===13){go(MODES[M.mi].u);return;}}
 else if(M.zone==='filt'){if(k===37)M.fi=Math.max(0,M.fi-1);else if(k===39)M.fi=Math.min(M.ef.length-1,M.fi+1);else if(k===38)M.zone='modes';else if(k===40){if(M.ec.length){M.zone='grid';M.gi=Math.min(M.gi%COLS,M.ec.length-1);}}else if(k===13){pickF();return;}}
 else{var n=M.ec.length,g=M.gi;if(k===37){if(g%COLS>0)g--;}else if(k===39){if(g%COLS<COLS-1&&g<n-1)g++;}else if(k===38){if(g<COLS)M.zone='filt';else g-=COLS;}else if(k===40){if(g+COLS<n)g+=COLS;else if(Math.floor(g/COLS)<Math.floor((n-1)/COLS))g=n-1;}else if(k===13){if(M.list[g])openM(M.list[g]);return;}M.gi=g;if(g>=n-COLS*2)load(true);}
 focus();
}
function on(){var p=location.pathname;return p==='/'||p==='/single'||p==='/playlists';}
function tick(){if(on()){if(!M.act&&document.body){M.act=true;if(!M.root){restore();build();load(false);}M.root.style.display='block';focus();}}else if(M.act){M.act=false;if(M.root)M.root.style.display='none';}}
M.key=key;T.own.push(on);T.ui={el:el,fmt:fmt,base:base,sz:sz,css:css};setInterval(tick,120);tick();
})();
