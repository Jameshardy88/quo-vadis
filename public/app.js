import { plus, gap, clock, costFor, ticketWords, suitsWho, atSchool, schoolDay, openOn, couldGo, driveMins, ageOn, lastWent, justDone, TYPES, typesOf } from './logic.js';
import { SIMPLE, simpleIdea } from './simple.js';

const $=i=>document.getElementById(i);
const h=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p){if(p[a]==null||p[a]===false)continue;if(a.startsWith('on'))e.addEventListener(a.slice(2),p[a]);else if(a==='class')e.className=p[a];else e.setAttribute(a,p[a]===true?'':p[a])}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const S={ideas:new Map(),ch:new Map(),fam:null,zone:'Europe/London',ready:false,tab:'deck',df:'all',lf:'yes',lt:'any',undo:null,day:{when:null,date:'',wx:'any',mood:[],drive:999,cost:999,who:null}};
const uk=()=>{const c=clock(S.zone);return{d:c.day,t:c.time}};
const FAM={adults:2,children:[],holidays:[],postcode:''};
const fam=()=>S.fam||FAM;
const drive=i=>driveMins(i,fam());
const driveT=i=>{const d=drive(i);return d==null?'':d===0?'':`About ${d} mins`};
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const nice=s=>new Date(s+'T12:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const money=n=>n===0?'Free':'£'+(Number.isInteger(n)?n:n.toFixed(2));
const total=(i,kids)=>costFor(i,fam(),i.start>uk().d?i.start:uk().d,kids);
const cost=(i,kids)=>{const n=total(i,kids);return n==null?'Check price':n===0?(i.url?'Free entry':'Free'):'About '+money(n)+(kids?'':' for us all')};
const suitT=i=>{const c=fam().children;if(!c.length)return'';const w=suitsWho(i,c,uk().d);return w.length===c.length?(c.length===2?'Good for both':'Good for everyone'):w.length?'Best for '+list(w.map(x=>x.name)):'May not suit their ages yet'};
const setting={indoor:'Indoors',outdoor:'Outdoors',both:'Indoors and out'};
const kinds=(id,i)=>typesOf(i,id?.startsWith('simple-')?simpleIdea(id.slice(7))?.types:null);
const typeT=t=>TYPES.find(([v])=>v===t)?.[1]||'';
const over=i=>i.end&&i.end<uk().d;
const flag=i=>{const t=uk().d;if(i.start&&i.start>t)return'Starts '+nice(i.start);if(i.end){const n=gap(t,i.end);return n===0?'Last day today':n<=14?`Ends in ${n} day${n===1?'':'s'}`:'Until '+nice(i.end)}return''};
const say=(m)=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(say.x);say.x=setTimeout(()=>t.hidden=true,3500)};
const safe=u=>typeof u==='string'&&/^https?:\/\//.test(u)?u:null;
const okImg=u=>typeof u==='string'&&/^[\w-]+\.(jpg|png|webp)$/.test(u);

// little drawn scenes for ideas with no photo (fixed artwork, no outside text)
const M={
swim:'<path d="M0 150h400v150H0z" fill="#2c8fc4"/><path d="M0 176q25-16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0M0 238q25-16 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" fill="none" stroke="#fff" stroke-width="6" opacity=".6"/><ellipse cx="200" cy="164" rx="70" ry="38" fill="#ffc929"/><circle cx="246" cy="112" r="32" fill="#ffc929"/><circle cx="256" cy="104" r="6" fill="#11303f"/><path d="M274 110l30 8-28 10z" fill="#e07a1f"/><path d="M160 150q30 30 66 4-10 36-40 32-22-4-26-36z" fill="#e7b93b"/>',
swing:'<path d="M90 222l44-150M178 222L134 72M222 222l44-150M310 222L266 72" stroke="#d43a2f" stroke-width="12" stroke-linecap="round"/><path d="M128 72h144" stroke="#d43a2f" stroke-width="14" stroke-linecap="round"/><path d="M178 74l-8 98M226 74l-8 98" stroke="#11303f" stroke-width="5"/><path d="M158 170h72v12h-72z" fill="#0b6a96"/>',
tree:'<path d="M86 222v-50M200 222v-60M314 222v-50" stroke="#6b4524" stroke-width="16"/><path d="M200 48l64 122H136z" fill="#2f8a44"/><path d="M86 88l50 92H36zM314 88l50 92H264z" fill="#3a9c50"/>',
bike:'<circle cx="132" cy="176" r="44" fill="none" stroke="#11303f" stroke-width="10"/><circle cx="268" cy="176" r="44" fill="none" stroke="#11303f" stroke-width="10"/><path d="M132 176l40-66h72l-46 66zM172 110l26 66M268 176l-32-90h24M156 96h34" fill="none" stroke="#d43a2f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>',
ball:'<circle cx="200" cy="146" r="72" fill="#fff"/><path d="M200 74a72 72 0 0 1 62 36l-62 36zM262 182a72 72 0 0 1-62 36v-72zM138 182a72 72 0 0 1 0-72l62 36z" fill="#d43a2f"/><path d="M262 110a72 72 0 0 1 0 72l-62-36z" fill="#ffc929"/><circle cx="200" cy="146" r="13" fill="#0b6a96"/>',
book:'<path d="M200 96q-50-30-116-14v124q66-14 116 14 50-28 116-14V82q-66-16-116 14z" fill="#fff" stroke="#0b6a96" stroke-width="10" stroke-linejoin="round"/><path d="M200 98v120" stroke="#0b6a96" stroke-width="6"/><path d="M108 112q34-6 68 8M108 138q34-6 68 8M108 164q34-6 68 8M292 112q-34-6-68 8M292 138q-34-6-68 8M292 164q-34-6-68 8" fill="none" stroke="#a9c5d3" stroke-width="6"/>',
cake:'<path d="M144 146h112l-16 76h-80z" fill="#0b6a96"/><path d="M168 148l6 72M200 148v72M232 148l-6 72" stroke="#7fd0f5" stroke-width="5"/><path d="M130 148q-8-34 26-40 8-40 46-38 36 0 42 38 34 6 26 40z" fill="#fff"/><circle cx="200" cy="64" r="13" fill="#d43a2f"/><path d="M164 122l10 6M200 104l10-6M226 128l10-6M192 132l8 4" stroke="#d43a2f" stroke-width="6" stroke-linecap="round"/>',
croc:'<path d="M60 205q30-32 80-30l90-4q20-34 44-12l66 18q22 8 4 20l-92 14H120q-34 4-60-6z" fill="#3f8f4a"/><path d="M262 206h88l-8 8-9-6-9 8-9-7-9 8-9-7-9 8-9-7-9 5z" fill="#fff"/><circle cx="268" cy="166" r="9" fill="#ffc929"/><circle cx="270" cy="166" r="4" fill="#11303f"/><path d="M110 176l10-14 10 13 12-14 10 13 12-14 10 12 12-13 8 12" fill="#2f7239"/>',
owl:'<path d="M145 130q0-62 55-62t55 62v44q0 44-55 44t-55-44z" fill="#9a5f2c"/><path d="M148 84l12-30 24 20zM252 84l-12-30-24 20z" fill="#7d4a1f"/><circle cx="178" cy="116" r="24" fill="#fff"/><circle cx="222" cy="116" r="24" fill="#fff"/><circle cx="180" cy="117" r="11" fill="#11303f"/><circle cx="220" cy="117" r="11" fill="#11303f"/><path d="M192 132h16l-8 17z" fill="#ffc929"/><path d="M90 216h220v12H90z" fill="#5b3a1d"/><path d="M176 164q24 20 48 0v32q-24 18-48 0z" fill="#e2b987"/>',
tiger:'<circle cx="152" cy="84" r="22" fill="#e07a1f"/><circle cx="248" cy="84" r="22" fill="#e07a1f"/><circle cx="200" cy="140" r="74" fill="#f49329"/><ellipse cx="200" cy="172" rx="38" ry="28" fill="#fff"/><circle cx="174" cy="130" r="9" fill="#11303f"/><circle cx="226" cy="130" r="9" fill="#11303f"/><path d="M190 158h20l-10 12z" fill="#d43a2f"/><path d="M200 66v30M182 70l4 24M218 70l-4 24M128 136l26 4M128 156l26-2M272 136l-26 4M272 156l-26-2" stroke="#11303f" stroke-width="8" stroke-linecap="round"/>',
barn:'<path d="M110 216v-84l30-46h120l30 46v84z" fill="#c4342a"/><path d="M102 136l34-56h128l34 56" fill="none" stroke="#fff" stroke-width="10"/><path d="M168 216v-62h64v62zM168 154l64 62M232 154l-64 62" fill="#a1261e" stroke="#fff" stroke-width="7"/><path d="M184 102h32v28h-32z" fill="#11303f"/>',
signpost:'<path d="M192 60h16v160h-16z" fill="#6b4524"/><path d="M130 78h118l24 20-24 20H130z" fill="#ffc929"/><path d="M276 132H164l-24 19 24 19h112z" fill="#d43a2f"/>',
snowdrop:'<path d="M200 226q-6-90 24-130" fill="none" stroke="#2f8a44" stroke-width="8"/><path d="M224 96q-32 30-22 72 24-12 24-70zM226 96q34 26 28 70-26-10-30-68z" fill="#fff"/><path d="M196 226q-40-40-46-100 40 30 52 98z" fill="#3a9c50"/>',
arcade:'<path d="M145 222V84q0-24 24-24h62q24 0 24 24v138z" fill="#d43a2f"/><path d="M162 82h76v58h-76z" fill="#11303f"/><path d="M176 98h10v10h-10zM196 110h10v10h-10zM216 98h10v10h-10z" fill="#ffc929"/><path d="M152 156h96l8 24H144z" fill="#ffc929"/><circle cx="176" cy="166" r="7" fill="#11303f"/><circle cx="222" cy="168" r="6" fill="#d43a2f"/>',
hut:'<path d="M200 66l116 116H84z" fill="#a97b3d"/><path d="M112 182h176v40H112z" fill="#e3c997"/><path d="M182 172h36v50h-36z" fill="#4a3017"/><path d="M200 66l-60 112M200 66v106M200 66l60 112" stroke="#8a6230" stroke-width="5"/>',
curtain:'<path d="M60 40h280v180H60z" fill="#ffe58a"/><path d="M60 40h110q0 120-70 180H60zM340 40H230q0 120 70 180h40z" fill="#c4342a"/><path d="M60 34h280v26q-23 22-46 0-24 22-47 0-23 22-47 0-23 22-47 0-23 22-47 0-23 22-46 0z" fill="#a1261e"/><path d="M196 220q-8-60 10-120M206 140q28-8 30-28-26 0-30 28M200 176q-28-4-34-26 28-2 34 26" fill="#2f8a44" stroke="#2f8a44" stroke-width="6"/>',
night:'<path d="M0 0h400v300H0z" fill="#142a5c"/><circle cx="310" cy="62" r="28" fill="#ffe58a"/><path d="M110 220V132l90-46 90 46v88z" fill="#e7ddc4"/><path d="M130 142h22v78h-22zM170 142h22v78h-22zM210 142h22v78h-22zM250 142h22v78h-22z" fill="#ffc929"/><path d="M96 218h208v14H96z" fill="#cfc2a2"/>',
hills:'<circle cx="300" cy="74" r="32" fill="#ffc929"/><path d="M140 216v-60M260 216v-70" stroke="#6b4524" stroke-width="12"/><circle cx="140" cy="130" r="42" fill="#2f8a44"/><circle cx="260" cy="118" r="50" fill="#3a9c50"/>'};
const scene=a=>{const d=document.createElement('div');d.innerHTML='<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h400v300H0z" fill="#79c3e6"/><path d="M40 60q20-26 44-8 26-14 36 12H34zM280 40q16-20 34-6 22-10 28 10h-66z" fill="#fff" opacity=".8"/>'+(M[a]||M.hills)+'<path d="M0 214q100-14 200 2t200-6v90H0z" fill="#8fbf4d"/><path d="M0 252q120-16 400 6v42H0z" fill="#e7b93b"/></svg>';return d.firstChild};
const pic=(i,c='pic')=>{const p=h('div',{class:c});if(okImg(i.photo)){const m=h('img',{src:'/photos/'+i.photo,alt:i.name||'',draggable:'false'});m.onerror=()=>m.replaceWith(scene(i.art));p.append(m)}else p.append(scene(i.art));return p};

// ---------- saving
const call=async(m,path,data)=>{const raw=data instanceof Blob;let r;try{r=await fetch('/api/'+path,{method:m,headers:{'x-quo-vadis':'1',...(data&&!raw?{'content-type':'application/json'}:{})},body:data?(raw?data:JSON.stringify(data)):undefined})}catch{throw new Error("Can't reach the NAS. Check you're on the home Wi-Fi or Tailscale.")}
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'That did not save. Please try again.');return j};
const save=async fn=>{try{await fn();return true}catch(e){say(e.message);return false}};
let sync=0;
const load=async()=>{const n=++sync,j=await call('GET','state');if(n!==sync||busy.size)return;S.zone=j.zone;S.cork=j.corkboard;S.fam=j.family;S.ideas=new Map(Object.entries(j.ideas));S.ch=new Map(Object.entries(j.choices));S.ready=true};
const busy=new Set();
const choose=async(id,v,extra={})=>{if(busy.has(id))return;busy.add(id);sync++;const old=S.ch.get(id)||null;
 const doc={v,at:uk().d,...(old?.last?{last:old.last}:{}),...(v==='later'?{until:plus(uk().d,56)}:{}),...extra};
 if(v)S.ch.set(id,doc);else S.ch.delete(id);draw();
 const ok=await save(()=>v?call('PUT','choices/'+id,doc):call('DELETE','choices/'+id));
 busy.delete(id);if(!ok){old?S.ch.set(id,old):S.ch.delete(id);draw()}return ok};
const state=id=>{const c=S.ch.get(id);if(!c)return'new';if(c.v==='later'&&c.until<=uk().d)return'new';return c.v};

// ---------- swipe deck
const DF=[['all','Everything'],['limited','Limited time'],['free','Free'],['in','Indoors'],['near','Within 20 mins'],['all4','Suits all the kids']];
const LF=[['yes','Shortlist'],['fav','Favourites'],['later','Not now'],['been','Been there'],['no','Said no']];
const deck=()=>{const f=S.df;return[...S.ideas].filter(([id,i])=>state(id)==='new'&&!over(i)&&couldGo(i,fam().children,fam().holidays,uk().d)&&(f==='all'||f==='limited'&&i.end||f==='free'&&total(i)===0||f==='in'&&i.setting!=='outdoor'||f==='near'&&drive(i)!=null&&drive(i)<=20||f==='all4'&&suitsWho(i,fam().children,uk().d).length===fam().children.length))
 .sort(([,a],[,b])=>{const k=i=>i.end&&!(i.start>uk().d)?Math.min(gap(uk().d,i.end),60):60+(drive(i)??60);return k(a)-k(b)})};
const chips=(el,opts,cur,cb)=>el.replaceChildren(...opts.map(([v,t])=>h('button',{class:'pill','aria-pressed':String(v===cur),onclick:()=>cb(v)},t)));
const facts=i=>h('div',{class:'facts'},h('span',{},cost(i)),drive(i)==null?null:h('span',{},driveT(i)),h('span',{},setting[i.setting]||''));
const card=(id,i,under)=>{const f=flag(i),c=h('article',{class:'card'+(under?' under':''),'aria-label':i.name},pic(i),h('div',{class:'txt'},h('h2',{},i.name),h('div',{class:'where'},i.place),h('p',{},i.blurb),facts(i),under?null:h('button',{class:'link',onclick:()=>detail(id)},'See all details')));
 if(f)c.querySelector('.pic').append(h('span',{class:'flag'},f));if(under){c.inert=true;return c}
 const y=h('span',{class:'stamp y'},'Yes'),n=h('span',{class:'stamp n'},'No');c.append(y,n);let sx=null,sy=0,dx=0,lock=false;
 c.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;sx=e.clientX;sy=e.clientY;dx=0;lock=false;c.classList.remove('back')});
 c.addEventListener('pointermove',e=>{if(sx==null)return;const x=e.clientX-sx;if(!lock){if(Math.abs(x)<8||Math.abs(x)<Math.abs(e.clientY-sy))return;lock=true;c.setPointerCapture(e.pointerId)}dx=x;c.style.transform=`translateX(${dx}px) rotate(${dx/22}deg)`;y.style.opacity=Math.max(0,Math.min(1,dx/90));n.style.opacity=Math.max(0,Math.min(1,-dx/90))});
 const end=e=>{if(sx==null)return;sx=null;if(e.type==='pointerup'&&Math.abs(dx)>95)fly(dx>0?'yes':'no');else{c.classList.add('back');c.style.transform='';y.style.opacity=n.style.opacity=0}};
 c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);return c};
let flying=false,topKey='';
const fly=v=>{const t=deck()[0];if(!t||flying)return;flying=true;const c=$('deck').querySelector('.card:not(.under)');c.classList.add('go');c.style.transform=v==='yes'?'translateX(130%) rotate(16deg)':v==='no'?'translateX(-130%) rotate(-16deg)':'translateY(120%)';
 setTimeout(async()=>{flying=false;topKey='';S.undo=t[0];const ok=await choose(t[0],v);if(ok&&v==='later')say('We\'ll show you this again in 8 weeks.')},matchMedia('(prefers-reduced-motion:reduce)').matches?0:260)};
const drawDeck=()=>{chips($('deckF'),DF.filter(([v])=>v!=='all4'||fam().children.length>1),S.df,v=>{S.df=v;draw()});if(flying)return;const d=deck();$('act').hidden=!d.length;$('undo').disabled=!S.undo;drawFind();$('left').textContent=d.length?`${d.length} left`:'';
 hello();const key=d.slice(0,2).map(([id,i])=>id+JSON.stringify(i)).join()+S.ready+S.df+JSON.stringify(S.fam);if(key===topKey)return;topKey=key;
 if(!d.length){$('deck').replaceChildren(h('div',{class:'empty'},h('h2',{},!S.ready?'Getting your ideas':S.ideas.size?'That\'s all of them':'No ideas yet'),h('p',{},!S.ready?'One moment.':S.df!=='all'?'Nothing left under this filter. Try Everything.':'Tap Find more ideas to search, or Add an idea to type one in.'),S.ready&&S.df==='all'?h('button',{class:'big',style:'margin-top:14px',onclick:findMore},'Find more ideas'):null));return}
 $('deck').replaceChildren(...(d[1]?[card(...d[1],true)]:[]),card(...d[0]))};

// ---------- lists
const went=id=>lastWent(S.ch.get(id)?.last,uk().d);
const item=(id,i,note,kids)=>h('button',{class:'item',onclick:()=>detail(id)},pic(i),h('span',{class:'b'},h('h3',{},i.name),h('small',{},[i.place,driveT(i).replace('About','about')].filter(Boolean).join(', ')),h('span',{class:'k'},cost(i,kids)),(note||flag(i))?h('small',{},note||flag(i)):null));
const drawList=()=>{chips($('listF'),LF.map(([v,t])=>[v,`${t} (${[...S.ideas].filter(([id])=>state(id)===v).length})`]),S.lf,v=>{S.lf=v;draw()});
 const inList=[...S.ideas].filter(([id])=>state(id)===S.lf),got=TYPES.filter(([t])=>inList.some(([id,i])=>kinds(id,i).includes(t))),lt=got.some(([t])=>t===S.lt)?S.lt:'any';
 $('listT').hidden=got.length<2;chips($('listT'),[['any','Any type'],...got],lt,v=>{S.lt=v;draw()});
 const l=inList.filter(([id,i])=>lt==='any'||kinds(id,i).includes(lt)).sort(([m,a],[n,b])=>(over(a)?1:0)-(over(b)?1:0)||(S.lf==='fav'?(S.ch.get(m).last||'').localeCompare(S.ch.get(n).last||''):0)||(a.end||'9').localeCompare(b.end||'9')||(drive(a)??999)-(drive(b)??999));
 const R={love:'Loved it',ok:'It was OK',never:'Not again'};
 $('list').replaceChildren(...(l.length?l.map(([id,i])=>item(id,i,over(i)?'This has finished':S.lf==='fav'?went(id)||'Not done since you added it':S.lf==='been'?[R[S.ch.get(id).rate],went(id)].filter(Boolean).join('. '):'')):[h('div',{class:'empty'},h('h2',{},'Nothing here yet'),h('p',{},S.lf==='yes'?'Swipe yes on something and it will wait for you here.':S.lf==='fav'?'Tap Simple ideas for everyday things to do, or open any idea and tap Do again.':'Ideas will show up here as you sort them.'))]))};

// ---------- day picker
const dayPicked=()=>{const D=S.day,t=uk().d;return D.when==='today'?t:D.when==='tom'?plus(t,1):D.date||t};
const drawDay=()=>{const D=S.day,t=uk(),F=fam();if(!D.when)D.when=t.t>='15:00'?'tom':'today';
 const upd=k=>v=>{D[k]=v;if(k==='when'){D.who=null;if(v==='pick'&&!D.date)D.date=plus(t.d,((6-new Date(t.d+'T12:00Z').getUTCDay()+7)%7)||7)}draw()};
 const d=dayPicked(),school=schoolDay(d,F.holidays),pupils=F.children.filter(c=>atSchool(c,d));
 // On a school day we start with only the children who aren't at school.
 const def=F.children.map((_,n)=>n).filter(n=>!school||!pupils.includes(F.children[n])),who=D.who??def,kids=who.map(n=>F.children[n]).filter(Boolean);
 chips($('fWhen'),[['today','Today'],['tom','Tomorrow'],['pick','Pick a date']],D.when,upd('when'));$('fDate').hidden=D.when!=='pick';$('fDate').min=t.d;if($('fDate').value!==D.date)$('fDate').value=D.date;
 $('fMood').replaceChildren(...[['','Anything'],...TYPES].map(([t,w])=>h('button',{class:'pill','aria-pressed':String(t?D.mood.includes(t):!D.mood.length),onclick:()=>{D.mood=!t?[]:D.mood.includes(t)?D.mood.filter(x=>x!==t):[...D.mood,t];draw()}},w)));
 chips($('fWx'),[['any','Either'],['in','Indoors'],['out','Outdoors']],D.wx,upd('wx'));chips($('fDrive'),[[20,'20 mins'],[35,'35 mins'],[60,'1 hour'],[999,'Any']],D.drive,upd('drive'));
 chips($('fCost'),[[0,'Free'],[25,'£25'],[50,'£50'],[999,'Any']],D.cost,upd('cost'));
 $('fWho').parentElement.hidden=!F.children.length;
 $('fWho').replaceChildren(...F.children.map((c,n)=>h('button',{class:'pill','aria-pressed':String(who.includes(n)),onclick:()=>{D.who=who.includes(n)?who.filter(x=>x!==n):[...who,n].sort();draw()}},c.name)),
  ...(school&&pupils.length?[h('p',{class:'small',style:'flex-basis:100%;margin:0'},`It's a school day for ${list(pupils.map(c=>c.name))}.`)]:[]));
 const l=[...S.ideas].map(([id,i])=>({id,i,s:state(id),o:openOn(i,d,{day:t.d,time:t.t},drive(i)),k:suitsWho(i,kids,d).length,c:total(i,kids)}))
 .filter(({id,i,s,o,k,c})=>o!=='no'&&s!=='no'&&S.ch.get(id)?.rate!=='never'&&(!D.mood.length||kinds(id,i).some(x=>D.mood.includes(x)))&&(D.wx==='any'||i.setting==='both'||i.setting===(D.wx==='in'?'indoor':'outdoor'))&&(D.drive===999||(drive(i)==null?s==='fav':drive(i)<=D.drive))&&(D.cost===999||c!=null&&c<=D.cost)&&(!kids.length||k))
 .sort((a,b)=>{const k=x=>(['yes','fav'].includes(x.s)?0:4)+(justDone(S.ch.get(x.id)?.last,d)?8:0)+(x.k<kids.length?2:0)+(x.o==='check'?1:0);return k(a)-k(b)||(drive(a.i)??999)-(drive(b.i)??999)});
 $('dayN').textContent=S.ready?`${l.length} idea${l.length===1?'':'s'} for ${nice(d)}`:'Getting your ideas';
 $('dayL').replaceChildren(...l.map(({id,i,s,o})=>item(id,i,[s==='yes'?'On your shortlist':s==='fav'?'A favourite':'',went(id),o==='check'?'Check it\'s open that day':'',i.end&&gap(t.d,i.end)<=14?flag(i):''].filter(Boolean).join('. ')||suitT(i),kids.length===F.children.length?undefined:kids)),
 ...(l.length||!S.ready?[]:[h('div',{class:'empty'},h('h2',{},'Nothing fits'),h('p',{},d===t.d&&!D.mood.length?'It may be too late in the day. Try tomorrow, or a longer drive.':D.mood.length?'Nothing of that type fits. Try Anything, a longer drive or a bigger budget.':'Try a longer drive or a bigger budget.'))]))};

// ---------- details, edit, add
const dlg=$('dlg');dlg.addEventListener('close',()=>dlg.replaceChildren());
const show=(...k)=>{dlg.replaceChildren(...k);if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const shut=()=>dlg.close();
const detail=id=>{const i=S.ideas.get(id);if(!i)return;const s=state(id),f=flag(i);
 const rows=[['Price for us',[cost(i),i.priceUs==null?ticketWords(i):'',i.priceNote].filter(Boolean).join('. ')],['Times',i.hours],['When',i.end?(i.start?nice(i.start)+' to ':'Until ')+nice(i.end):''],['Type',kinds(id,i).map(typeT).join(', ')],['Who for',[suitT(i),i.ageMin!=null&&i.ageMax!=null&&(i.ageMin>0||i.ageMax<17)?`ages ${i.ageMin} to ${i.ageMax}`:''].filter(Boolean).join(', ')],['Drive',driveT(i)],['Booking',i.book],['Parking',i.parking],['Pushchair',i.buggy],['Toilets',i.toilets],['Baby changing',i.change],['Food',i.food],['Good to know',i.tip],['Our notes',i.notes]];
 const opt=['Booking','Pushchair','Toilets','Baby changing','Food'];
 const set=(v,x)=>async()=>{if(await choose(id,v,x))detail(id)};const c=S.ch.get(id);
 const fav=s==='fav',keep={...(c?.rate&&c.rate!=='never'?{rate:c.rate}:{})},day=h('input',{type:'date',max:uk().d,'aria-label':'Last done',style:'width:auto'});day.value=c?.last||'';
 const visit=async last=>{if(await choose(id,fav?'fav':'been',{...(fav?keep:c?.rate?{rate:c.rate}:{}),last})){detail(id);say(last?'Saved':'Date removed')}};
 day.onchange=()=>{if(day.value<=uk().d)visit(day.value||undefined);else day.value=c?.last||''};
 const p=pic(i,'pic dpic');p.append(h('button',{class:'x',onclick:shut},'Close'));if(f)p.append(h('span',{class:'flag'},over(i)?'Finished':f));
 show(p,h('div',{class:'wrap'},h('h2',{style:'font-size:32px'},i.name),h('div',{class:'where'},i.place),h('p',{},i.blurb),
 h('div',{class:'go'},safe(i.url)?h('a',{class:'big',href:i.url,target:'_blank',rel:'noopener'},'Open the website'):null,i.postcode?h('a',{class:'big alt',href:'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(i.name+' '+i.postcode),target:'_blank',rel:'noopener'},'Get directions'):null,
  safe(S.cork)&&!over(i)?h('a',{class:'big alt',href:`${S.cork}/days-out/${id}`+(S.tab==='day'?'?date='+dayPicked():''),target:'_blank',rel:'noopener'},'Put it on the calendar'):null),
 h('dl',{class:'dl'},rows.filter(([k,v])=>v||(i.url||i.source!=='us')&&opt.includes(k)).map(([k,v])=>h('div',{},h('dt',{},k),h('dd',{class:v?'':'q'},v||'Not found yet, check the website')))),
 h('div',{class:'row'},h('button',{class:'pill','aria-pressed':String(s==='yes'),onclick:set(s==='yes'?null:'yes')},s==='yes'?'On the shortlist':'Add to shortlist'),h('button',{class:'pill','aria-pressed':String(s==='later'),onclick:set(s==='later'?null:'later')},'Not now'),h('button',{class:'pill','aria-pressed':String(s==='no'),onclick:set(s==='no'?null:'no')},'No')),
 h('div',{class:'fld',style:'margin-top:16px'},h('span',{},'Our favourites'),h('div',{class:'row'},h('button',{class:'pill','aria-pressed':String(fav),onclick:set(fav?(c.last||c.rate?'been':'yes'):'fav',keep)},fav?'A favourite':'Do again'),c?.last===uk().d?null:h('button',{class:'pill',onclick:()=>visit(uk().d)},'We did it today')),
  c?.last?h('label',{class:'went'},went(id)+'. Change the date:',day):null),
 h('div',{class:'fld',style:'margin-top:16px'},h('span',{},'Been there?'),h('div',{class:'row'},[['love','Loved it'],['ok','It was OK'],['never','Not again']].map(([r,t])=>{const on=(s==='been'||fav)&&c.rate===r;return h('button',{class:'pill','aria-pressed':String(on),onclick:set(fav&&r!=='never'?'fav':on?'yes':'been',on?{}:{rate:r})},t)}))),
 h('div',{class:'go'},h('button',{class:'big alt',onclick:()=>edit(id)},'Edit these details'),i.source==='us'?h('button',{class:'big alt',style:'color:var(--red)',onclick:e=>{const b=e.currentTarget;if(b.dataset.sure)save(async()=>{await call('DELETE','ideas/'+id);await load();shut();draw();say('Deleted')});else{b.dataset.sure=1;b.textContent='Tap again to delete for good'}}},'Delete this idea'):null),
 h('p',{class:'small'},i.source==='us'?'Added by you. ':`Last checked ${nice(i.checked)}. Prices and times can change, so look at the website before you set off. `,i.credit?'Photo: ':'',i.credit?(safe(i.creditUrl)?h('a',{href:i.creditUrl,target:'_blank',rel:'noopener'},i.credit):i.credit):null,i.credit?' (cropped)':'')))};
const F=[['name','Name','text'],['place','Where','text'],['blurb','What it is','area'],['url','Website link (starts https://)','url'],['priceUs','Total price for us, in £ (blank to work it out from the ticket prices)','number'],['priceNote','Price notes','text'],['hours','Times','text'],['start','Starts on (if limited)','date'],['end','Ends on (if limited)','date'],['postcode','Postcode (for the drive time)','text'],['driveUs','Drive in minutes (blank to estimate it)','number'],['setting','Indoors or out','sel',setting],['ageMin','Good from age','number'],['ageMax','Good up to age','number'],['book','Booking','text'],['parking','Parking','text'],['buggy','Pushchair','text'],['toilets','Toilets','text'],['change','Baby changing','text'],['food','Food','text'],['notes','Our notes','area']];
const edit=id=>{const i=id?S.ideas.get(id):{setting:'both'};if(!i)return;const v=i;
 const inp=([k,l,t,o])=>{const e=t==='area'?h('textarea',{id:'f-'+k,rows:3}):t==='sel'?h('select',{id:'f-'+k},Object.entries(o).map(([a,b])=>h('option',{value:a},b))):h('input',{id:'f-'+k,type:t,...(t==='number'?{min:0,step:k==='priceUs'?'0.01':'1',inputmode:'decimal'}:{}),...(k==='name'?{required:true}:{})});e.value=v[k]??'';return h('div',{class:'fld'},h('label',{for:'f-'+k},l),e)};
 let types=id?kinds(id,i):[],typed=false;
 const typeBox=h('div',{class:'fld'},h('span',{},'Type of day out (up to 3)'),h('div',{class:'row'},TYPES.map(([t,w])=>{const b=h('button',{type:'button',class:'pill','aria-pressed':String(types.includes(t)),onclick:()=>{const on=types.includes(t);if(!on&&types.length>2){say('You can choose up to 3.');return}types=on?types.filter(x=>x!==t):[...types,t];typed=true;b.setAttribute('aria-pressed',String(!on))}},w);return b})),id?null:h('p',{class:'small',style:'margin:6px 0 0'},'Leave this blank and we\'ll work it out from the name.'));
 const file=h('input',{type:'file',accept:'image/*',id:'f-photo'});
 const read=()=>Object.fromEntries(F.map(([k])=>[k,$('f-'+k).value]));
 const form=h('form',{novalidate:true,class:'wrap'},h('div',{class:'head'},h('h2',{style:'font-size:28px'},id?'Edit details':'Add an idea'),h('button',{type:'button',class:'pill',onclick:()=>id?detail(id):shut()},'Cancel')),
 id?h('p',{class:'small'},'Anything you change here is kept. The weekly search won\'t overwrite it.'):null,F.flatMap(f=>f[0]==='ageMin'?[typeBox,inp(f)]:[inp(f)]),h('div',{class:'fld'},h('label',{for:'f-photo'},'Photo'),file),h('button',{class:'big',type:'submit'},'Save'));
 form.addEventListener('submit',async e=>{e.preventDefault();const r=read(),b=form.querySelector('.big');if(!r.name.trim()){say('It needs a name.');$('f-name').focus();return}if(r.url&&!safe(r.url)){say('The link needs to start with https:// or http://');$('f-url').focus();return}if(r.start&&r.end&&r.end<r.start){say('The end date is before the start date.');return}
 const out={};for(const[k,,t]of F)out[k]=t==='number'?(r[k]===''?null:Number(r[k])):r[k].trim();b.disabled=true;b.textContent='Saving';
 const ok=await save(async()=>{if(file.files[0])out.photo=(await call('POST','photos',await shrink(file.files[0]))).photo;
 if(id){const p=Object.fromEntries(Object.entries(out).filter(([k,x])=>(x??'')!==(i[k]??'')));if(typed)p.types=types;if(Object.keys(p).length)await call('PATCH','ideas/'+id,p)}
 else await call('POST','ideas',{...Object.fromEntries(Object.entries(out).filter(([,x])=>x!==''&&x!=null)),...(types.length?{types}:{})});await load()});
 b.disabled=false;b.textContent='Save';if(ok){topKey='';draw();say(id?'Saved':'Added to your shortlist');id?detail(id):shut()}});
 show(form)};
const shrink=async f=>{try{const b=await createImageBitmap(f),s=Math.min(1,1200/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*s;c.height=b.height*s;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(x=>r(x||f),'image/jpeg',.85))}catch{return f}};

// ---------- simple ideas: everyday things to do again
const simple=()=>{const name=h('input',{type:'text',maxlength:120,placeholder:'Such as our favourite park','aria-label':'Name'}),where=h('select',{'aria-label':'Indoors or out'},Object.entries(setting).map(([a,b])=>h('option',{value:a},b)));where.value='outdoor';
 const add=async(b,data,done)=>{b.disabled=true;const ok=await save(async()=>{await call('POST','ideas',data);await load()});b.disabled=false;if(ok){draw();done()}};
 const own=h('form',{class:'box',onsubmit:e=>{e.preventDefault();const n=name.value.trim();if(!n){say('It needs a name.');name.focus();return}add(e.submitter||own.querySelector('.big'),{name:n,setting:where.value,fav:true},()=>{name.value='';say('Added to Favourites')})}},h('h3',{},'Add your own'),h('div',{style:'display:grid;gap:10px'},name,where),h('button',{class:'big',type:'submit',style:'margin-top:10px'},'Add to Favourites'));
 const line=s=>{const id='simple-'+s.key,b=h('button',{class:'pill',type:'button'}),paint=()=>{const on=S.ideas.has(id);b.textContent=on?'Added':'Add';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'Remove ':'Add ')+s.name)};
  b.onclick=()=>{if(!S.ideas.has(id))return add(b,{simple:s.key},paint);if(S.ch.get(id)?.last){say('You\'ve used this one. Open it in Our list to delete it.');return}b.disabled=true;save(async()=>{await call('DELETE','ideas/'+id);await load()}).then(()=>{b.disabled=false;draw();paint()})};paint();
  return h('div',{class:'simple'},h('div',{},h('b',{},s.name),h('small',{},s.blurb+(s.ageMin?` From age ${s.ageMin}.`:''))),b)};
 show(h('div',{class:'wrap'},h('div',{class:'head'},h('h2',{style:'font-size:28px'},'Simple ideas'),h('button',{class:'pill',onclick:shut},'Done')),
  h('p',{},'Everyday things you can do again and again. Tap Add and they go in your Favourites. You can add your usual place or price later.'),own,
  SIMPLE.map(([t,l])=>h('div',{class:'box'},h('h3',{},t),l.map(line)))))};

// ---------- family page
const hello=()=>{const need=S.ready&&(!fam().children.length||!fam().postcode);$('hello').replaceChildren(...(need?[h('div',{class:'tip'},'Add the children and your postcode to see your real prices and drive times. ',h('button',{onclick:()=>go('family')},'Set up the family'))]:[]))};
let draft=null;
const drawFam=()=>{if(!S.ready){$('fam').replaceChildren(h('p',{},'One moment.'));return}if(draft)return;draft=structuredClone({...FAM,...S.fam});paintFam()};
const inp=(label,type,val,set,more={})=>{const e=h('input',{type,oninput:()=>set(e.value),...more});e.value=val??'';return h('label',{},label,e)};
const paintFam=()=>{const f=draft,t=uk().d;
 const rm=(arr,n,what)=>h('button',{class:'rm',type:'button','aria-label':'Remove '+what,onclick:()=>{arr.splice(n,1);paintFam()}},'Remove');
 $('fam').replaceChildren(h('form',{onsubmit:async e=>{e.preventDefault();if(f.children.some(c=>!c.name.trim()||!c.dob)){say('Each child needs a name and date of birth.');return}if(f.children.some(c=>c.dob>t)){say('A date of birth is in the future.');return}if(f.holidays.some(x=>!x.from||!x.to||x.to<x.from)){say('Check the holiday dates.');return}
  const b=e.submitter;b.disabled=true;let note='';const ok=await save(async()=>{note=(await call('PUT','family',{...f,adults:Number(f.adults)||2})).note;await load()});b.disabled=false;if(ok){draft=null;S.day.who=null;topKey='';draw();say(note||'Saved')}}},
 h('div',{class:'box'},h('h2',{},'Children'),h('p',{class:'small'},'Used for ticket prices and what suits their age. Kept on your NAS only.'),
  f.children.map((c,n)=>h('div',{class:'rowf'},inp('Name','text',c.name,v=>c.name=v,{maxlength:40}),inp('Date of birth','date',c.dob,v=>c.dob=v,{max:t}),rm(f.children,n,c.name||'child'))),
  h('button',{type:'button',class:'link',onclick:()=>{f.children.push({name:'',dob:''});paintFam()}},'Add a child')),
 h('div',{class:'box'},h('h2',{},'Home'),h('div',{class:'two'},inp('Adults','number',f.adults,v=>f.adults=v,{min:1,max:10}),inp('Postcode','text',f.postcode,v=>f.postcode=v,{autocomplete:'postal-code',maxlength:10})),
  h('p',{class:'small',style:'margin:10px 0 0'},(f.area?`Drive times start from ${f.area}. `:'')+'Your postcode is checked once with postcodes.io, a free UK service, to work out rough drive times.')),
 h('div',{class:'box'},h('h2',{},'School holidays'),h('p',{class:'small'},'Weekdays outside these dates count as school days. Copy them from your council\'s term dates page.'),
  f.holidays.map((x,n)=>h('div',{class:'rowf hol'},inp('Holiday','text',x.name,v=>x.name=v,{maxlength:60}),rm(f.holidays,n,x.name||'holiday'),inp('First day off','date',x.from,v=>x.from=v),inp('Last day off','date',x.to,v=>x.to=v))),
  h('button',{type:'button',class:'link',onclick:()=>{f.holidays.push({name:'',from:'',to:''});paintFam()}},'Add a holiday')),
 h('button',{class:'big',type:'submit'},'Save')),
 h('div',{class:'box',style:'margin-top:24px'},h('h2',{},'Saved files'),h('p',{class:'small'},'Save everything to one file, or load ideas from one. Loading never replaces what you already have. A saved file has your family details in it, so keep it private.'),
  h('div',{class:'go',style:'margin:0'},h('a',{class:'big alt',style:'background:var(--bg)',href:'/api/export',download:''},'Save a copy'),h('label',{class:'big alt',style:'background:var(--bg);cursor:pointer'},'Load a file',h('input',{id:'imp',type:'file',accept:'.json,application/json',style:'position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0',onchange:async e=>{const x=e.target.files[0];if(!x)return;say('Loading');let n;const ok=await save(async()=>{n=await call('POST','import',new Blob([x]));await load()});if(ok){draft=null;topKey='';draw();say(`Loaded ${n.ideas} idea${n.ideas===1?'':'s'}`+(n.skipped?`. ${n.skipped} were already here.`:''))}e.target.value=''}})))))};

// ---------- weekly search
const Q={s:null,d:null,models:null,x:0,typed:false};
const loadSearch=async()=>{const was=Q.s?.running;Q.s=await call('GET','search');if(was&&!Q.s.running){await load();draw();const n=Q.s.last?.ids.length;say(n?`Found ${n} new idea${n===1?'':'s'}`:Q.s.last?.ok?'No new ideas this time':'The search didn\'t finish')}if(!Q.typed)Q.d=null;if(S.tab==='family')paintSearch();else if(S.tab==='deck')drawFind()};
// While a search is running, look again every few seconds.
const watch=()=>{clearTimeout(Q.x);if(!['family','deck'].includes(S.tab))return;Q.x=setTimeout(async()=>{try{await loadSearch()}catch{/* try again next time */}if(Q.s?.running)watch()},3000)};
const drawSearch=async()=>{if(Q.s)paintSearch();try{await loadSearch();if(Q.s.running)watch();if(!Q.models){Q.models=await call('GET','search/models').catch(()=>null);if(Q.models&&S.tab==='family')paintSearch()}}catch{if(!Q.s)$('srch').replaceChildren()}};
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return u}};
const saveSearch=async()=>{const d=Q.d,pages=d.pages.map(p=>p.trim()).filter(Boolean).map(p=>/^https?:\/\//i.test(p)?p:'https://'+p);
 if(pages.some(p=>!/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(p))){say('One of the page links doesn\'t look right.');return false}
 return save(async()=>{Q.s=await call('PUT','search',{pages,model:d.model,...(d.forget?{key:null}:d.key.trim()?{key:d.key}:{})});Q.d=null;Q.typed=false})};
// The button on the Swipe page also shows how far a search has got.
const drawFind=()=>{$('findBtn').textContent=Q.s?.running?Q.s.step||'Starting':'Find more ideas'};
const checkFind=async()=>{try{await loadSearch();if(Q.s.running)watch()}catch{/* the page still works without it */}};
const canNotify=()=>isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const raw=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const phone=async()=>{await navigator.serviceWorker.register('/sw.js');const r=await navigator.serviceWorker.ready,k=raw(Q.s.pushKey);let s=await r.pushManager.getSubscription();
 // Left over from an older copy of the app, so it needs a fresh one.
 if(s){const old=new Uint8Array(s.options.applicationServerKey||[]);if(old.length!==k.length||old.some((b,n)=>b!==k[n])){await s.unsubscribe();s=null}}
 return s||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k})};
const runSearch=async()=>{const ok=await save(async()=>{Q.s=await call('POST','search/run',{})});if(ok){if(S.tab==='family')paintSearch(true);else drawFind();watch();started()}};
const toPages=()=>{shut();go('family');setTimeout(()=>$('srch').scrollIntoView(),400)};
const sheet=(title,...k)=>show(h('div',{class:'wrap'},h('div',{class:'head'},h('h2',{style:'font-size:28px'},title),h('button',{class:'pill',onclick:shut},'Close')),...k));
const started=()=>{const box=h('div',{role:'status'}),words=t=>box.replaceChildren(h('p',{},t));
 const tell=async()=>{try{const p=await phone();await call('POST','search/run',{phone:p.toJSON()});words('We\'ll send a notification to this phone when it\'s ready.')}catch{words('Notifications didn\'t work on this phone, so just check back later.')}};
 const ask=h('button',{class:'big',onclick:async()=>{ask.disabled=true;if(await Notification.requestPermission()==='granted')await tell();else words('Notifications are off for this app. You can turn them on in your phone\'s settings. For now, just check back later.')}},'Tell me when it\'s ready');
 if(!canNotify())words(isSecureContext?'This browser can\'t show notifications, so just check back later.':'To get a notification, open the app from its secure https address.');
 else if(Notification.permission==='granted'){words('One moment.');tell()}
 else if(Notification.permission==='denied')words('Notifications are off for this app. You can turn them on in your phone\'s settings.');
 else box.append(ask);
 sheet('Looking for ideas',h('p',{},'This can take 15 minutes or more, so come back later. You can close the app and it will carry on.'),box,h('button',{class:'big alt',style:'margin-top:10px',onclick:shut},'Keep swiping'))};
const findMore=async()=>{if(!await save(loadSearch))return;const s=Q.s;
 if(s.running){watch();return started()}
 if(!s.hasKey||!s.pages.length)return sheet('Set up the search first',h('p',{},'It needs some pages to read and your free OpenRouter key. You only do this once.'),h('button',{class:'big',onclick:toPages},'Set it up'));
 const add=h('button',{class:'big',onclick:toPages},'Add a page to read');
 if(s.left<3)return sheet('That\'s all for today',h('p',{},'Today\'s free searches are used up. There will be more tomorrow.'),add);
 if(s.last?.ok&&gap(s.last.day,uk().d)<2)return sheet('You searched '+(s.last.day===uk().d?'today':'yesterday'),h('p',{},'The same pages probably won\'t have much new yet. Adding another page is the best way to find more.'),add,h('button',{class:'big alt',style:'margin-top:10px',onclick:runSearch},'Search anyway'));
 return runSearch()};
const report=()=>{const l=Q.s.last;if(Q.s.running)return h('div',{class:'tip',role:'status'},(Q.s.step||'Starting')+'. This can take a while. You can close the app and come back.');if(!l)return h('p',{class:'small'},'It hasn\'t run yet.');
 const got=l.ids.filter(id=>S.ideas.has(id)),bad=l.pages.filter(p=>p.note);
 return h('div',{},h('p',{},h('b',{},`Last ran ${nice(l.day)} at ${l.time}. `),l.ids.length?`Found ${l.ids.length} new idea${l.ids.length===1?'':'s'}.`:l.ok?'Nothing new this time.':'',l.msg?` ${l.msg}`+(l.ok?'':l.tries<3?' It will try again tomorrow night.':' It will try again next week.'):''),
  got.length?h('details',{},h('summary',{},'See what it found'),got.map(id=>h('button',{type:'button',class:'link found',onclick:()=>detail(id)},S.ideas.get(id).name))):null,
  bad.length?h('details',{},h('summary',{},'Notes on your pages'),bad.map(p=>h('p',{class:'small note'},h('b',{},host(p.url)+': '),p.note))):null)};
const paintSearch=force=>{const s=Q.s;Q.d??={pages:s.pages.length?[...s.pages]:[''],model:s.model,key:'',forget:false};const d=Q.d,ed=k=>v=>{d[k]=v;Q.typed=true};
 // Don't redraw under someone's fingers.
 const a=document.activeElement;if(!force&&$('srch').contains(a)&&/INPUT|SELECT/.test(a.tagName)){const r=$('srchR');if(r){r.replaceChildren(report());$('srchGo').disabled=s.running}return}
 const redo=()=>{Q.typed=true;paintSearch(true)};
 const model=h('select',{onchange:e=>ed('model')(e.target.value)},h('option',{value:''},'Automatic (best choice)'),(Q.models||[]).map(m=>h('option',{value:m.id},m.name)),d.model&&!(Q.models||[]).some(m=>m.id===d.model)?h('option',{value:d.model},d.model):null);model.value=d.model;
 $('srch').replaceChildren(h('form',{class:'box',novalidate:true,style:'margin-top:24px',onsubmit:async e=>{e.preventDefault();const b=e.submitter,run=b?.id==='srchGo';b.disabled=true;document.activeElement?.blur();
   const ok=await saveSearch();b.disabled=false;if(!Q.d)paintSearch(true);if(ok){if(run)await runSearch();else say('Saved')}}},
  h('h2',{},'Weekly search'),h('p',{class:'small'},'Once a week, overnight, this reads the pages below and adds new ideas to Swipe. It\'s free, and it never changes ideas you already have.'),
  h('div',{id:'srchR'},report()),
  h('button',{class:'big',type:'submit',id:'srchGo',disabled:s.running},'Search now'),
  h('h3',{},'Pages to read'),h('p',{class:'small'},'Paste links to "what\'s on" pages near you: councils, tourist boards, museums, farms, zoos, theatres, local news.'),
  d.pages.map((p,n)=>h('div',{class:'rowp'},h('input',{type:'url',value:p,'aria-label':`Page ${n+1}`,placeholder:'https://',autocapitalize:'none',oninput:e=>{d.pages[n]=e.target.value;Q.typed=true}}),h('button',{class:'rm',type:'button','aria-label':`Remove page ${n+1}`,onclick:()=>{d.pages.splice(n,1);redo()}},'Remove'))),
  d.pages.length<20?h('button',{type:'button',class:'link',onclick:()=>{d.pages.push('');redo();$('srch').querySelector('.rowp:last-of-type input')?.focus()}},'Add a page'):null,
  h('h3',{},'OpenRouter key'),h('p',{class:'small'},'A free account at ',h('a',{href:'https://openrouter.ai/settings/keys',target:'_blank',rel:'noopener'},'openrouter.ai'),' gives you a key. It stays on your NAS. Only words from the web pages are sent, never your family\'s details.'),
  h('input',{type:'password',autocomplete:'off','aria-label':'OpenRouter key',placeholder:s.hasKey&&!d.forget?'Key saved. Paste a new one to change it':'sk-or-...',value:d.key,oninput:e=>{ed('key')(e.target.value);d.forget=false}}),
  s.hasKey&&!d.forget?h('button',{type:'button',class:'link',style:'color:var(--red)',onclick:()=>{d.forget=true;d.key='';redo()}},'Remove the key'):d.forget?h('p',{class:'small'},'The key will be removed when you save.'):null,
  h('h3',{},'Free model'),h('p',{class:'small'},'If the one you choose is busy, it tries another free one.'),model,
  h('button',{class:'big alt',type:'submit',style:'background:var(--bg);margin-top:16px'},'Save search settings')))};

// ---------- wiring
const go=t=>{if(S.tab==='family'&&t!=='family'){draft=null;Q.d=null;Q.typed=false}S.tab=t;scrollTo(0,0);draw();if(t==='family')drawSearch();if(t==='deck')checkFind()};
const draw=()=>{for(const t of['deck','list','day','family'])$('t-'+t).hidden=t!==S.tab;document.querySelectorAll('nav button').forEach(b=>b.dataset.t===S.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));({deck:drawDeck,list:drawList,day:drawDay,family:drawFam})[S.tab]()};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.t));
$('bNo').onclick=()=>fly('no');$('bYes').onclick=()=>fly('yes');$('bLater').onclick=()=>fly('later');$('addBtn').onclick=()=>edit(null);$('findBtn').onclick=findMore;$('simpleBtn').onclick=()=>{S.lf='fav';draw();simple()};
$('undo').onclick=()=>{const u=S.undo;S.undo=null;topKey='';if(u)choose(u,null)};
$('fDate').onchange=e=>{if(e.target.value){S.day.date=e.target.value;S.day.who=null;draw()}};
addEventListener('keydown',e=>{if(S.tab!=='deck'||dlg.open||e.target.closest('input,textarea,select'))return;if(e.key==='ArrowRight')fly('yes');if(e.key==='ArrowLeft')fly('no')});
const refresh=async()=>{try{await load();draw()}catch(e){if(!S.ready){$('deck').replaceChildren(h('div',{class:'empty'},h('h2',{},'Can\'t load the ideas'),h('p',{},e.message),h('button',{class:'big',onclick:refresh},'Try again')));$('act').hidden=true}}};
// Picks up changes made on another phone when you come back to the app.
addEventListener('visibilitychange',()=>{if(!document.hidden&&!flying&&!dlg.open){refresh();if(S.tab==='family')drawSearch();if(S.tab==='deck')checkFind()}});
draw();checkFind();
// Corkboard links straight to an idea.
refresh().then(()=>{const id=new URLSearchParams(location.search).get('idea');if(!id)return;history.replaceState(null,'','/');if(S.ideas.has(id))detail(id);else if(S.ready)say('That idea has gone.')});
