/* Общие функции сайта и админки Legenda */
function el(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(n){return Number(n||0).toLocaleString("ru-RU")}
function toast(t,ms){var e=el("toast");if(!e){e=document.createElement("div");e.id="toast";document.body.appendChild(e)}e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display="none"},ms||3500)}
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h=Array.prototype.map.call(b,function(x){return("0"+x.toString(16)).slice(-2)}).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20)}
function configured(){var c=window.LEGENDA_CONFIG||{};return !!(window.supabase&&c.SUPABASE_URL&&c.SUPABASE_ANON_KEY&&c.SUPABASE_URL.indexOf("YOUR-PROJECT")<0&&c.SUPABASE_ANON_KEY.indexOf("YOUR_ANON")<0)}
/* уменьшение фото перед загрузкой (быстрее и экономит место) */
function shrink(file){return new Promise(function(res){var im=new Image(),u=URL.createObjectURL(file);im.onload=function(){var s=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);res(b||file)},"image/jpeg",.85)};im.onerror=function(){URL.revokeObjectURL(u);res(null)};im.src=u})}
/* карусель фото + просмотр на весь экран */
function carousel(urls){window.CAR_PH=urls;if(!urls.length)return "<div class='mp'>🚗</div>";return "<div class='slw'><div class='sl2' id='sl2'>"+urls.map(function(u,j){return "<img data-lb='"+j+"' src='"+esc(u)+"' alt='' loading='lazy'>"}).join("")+"</div>"+(urls.length>1?"<span class='cnt' id='cnt'>1 / "+urls.length+"</span>":"")+"</div>"}
function openLb(i){var ph=window.CAR_PH||[];if(!ph.length)return;var o=document.createElement("div");o.id="lb";o.innerHTML="<div class='lbt'><span id='lbc'>"+(i+1)+" / "+ph.length+"</span><button class='chip' id='lbx'>✕ Закрыть</button></div><div class='lbs' id='lbs'>"+ph.map(function(u){return "<img src='"+esc(u)+"' alt=''>"}).join("")+"</div>"+(ph.length>1?"<button class='lbn' id='lbp' style='left:10px'>‹</button><button class='lbn' id='lbq' style='right:10px'>›</button>":"");document.body.appendChild(o);var s=el("lbs");s.scrollLeft=i*s.clientWidth;s.addEventListener("scroll",function(){var k=Math.round(s.scrollLeft/s.clientWidth);el("lbc").textContent=(k+1)+" / "+ph.length})}
document.addEventListener("click",function(e){var im=e.target.closest("[data-lb]");if(im){openLb(+im.dataset.lb);return}var b=e.target.closest("button");if(!b)return;var s=el("lbs");if(b.id=="lbx"){el("lb").remove()}else if(s&&b.id=="lbp"){s.scrollBy({left:-s.clientWidth,behavior:"smooth"})}else if(s&&b.id=="lbq"){s.scrollBy({left:s.clientWidth,behavior:"smooth"})}});
document.addEventListener("scroll",function(e){var s=e.target;if(s&&s.id=="sl2"){var k=Math.round(s.scrollLeft/s.clientWidth),c=el("cnt");if(c)c.textContent=(k+1)+" / "+(window.CAR_PH||[]).length}},true);
document.addEventListener("keydown",function(e){if(e.key=="Escape"){var l=el("lb");if(l){l.remove();return}var m=el("cm");if(m)m.remove()}});
/* плавное появление блоков при прокрутке */
function reveal(){var n=document.querySelectorAll(".rv:not(.in)");if(!("IntersectionObserver" in window)){n.forEach(function(x){x.classList.add("in")});return}var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}})},{threshold:.12});n.forEach(function(x){io.observe(x)})}

/* Админ-панель Legenda: заявки на выкуп автомобилей (Supabase) */
var BUCKET="lead-photos",STATUSES=["Новая","На рассмотрении","Договорились","Отказ"];
var sb=null,LEADS=[],FILTER="Все",CH=null,TIMER=null,SIGN={},FRESH={},OPEN=null,READY=false;
function stCls(s){return s=="На рассмотрении"?"st-rev":s=="Договорились"?"st-ok":s=="Отказ"?"st-no":""}
function fdate(s){return s?new Date(s).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):""}
function telOf(p){return String(p||"").replace(/[^+\d]/g,"")}
var SWOOSH="<svg viewBox='0 0 70 22' width='70' height='22'><path d='M2 20C12 6 38 -2 68 8 42 6 22 12 8 21Z' fill='#2a8cff'/></svg>";
var LOGO="<div class='logo'>"+SWOOSH+"<span><i>Legenda</i><b>Заявки</b></span></div>";

function beep(){try{var a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime);g.gain.exponentialRampToValueAtTime(.25,a.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.5);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.55)}catch(e){}}

function showLogin(msg){
unsubscribe();READY=false;document.title="Вход — Legenda";
el("app").innerHTML=`<div class='login'>${LOGO}<h1 style='margin-top:16px'>Админ-панель</h1><p>Вход только для сотрудников</p>
<form id='lf'><input type='email' id='em' placeholder='Логин (email)' autocomplete='username' required><input type='password' id='pw' placeholder='Пароль' autocomplete='current-password' required>
<button class='cta' type='submit' style='width:100%'>Войти</button><div class='ok ${msg?"show bad":""}' id='lmsg'>${esc(msg||"")}</div></form></div>`;
}
function showSetup(){el("app").innerHTML=`<div class='login'>${LOGO}<h1 style='margin-top:16px'>Нужна настройка</h1><p>Supabase ещё не подключён. Откройте файл <b>config.js</b> и вставьте адрес проекта (Project URL) и публичный ключ (anon public key). Подробности — в инструкции.</p></div>`}

async function enter(){
var a=await sb.rpc("is_admin");
if(a.error||!a.data){await sb.auth.signOut();showLogin("Этот пользователь не имеет доступа к админ-панели");return}
READY=true;shell();await load();subscribe()}

function shell(){
el("app").innerHTML=`<div class='adm-wrap'><div class='adm-top'>${LOGO}<div class='right'><span class='pill' id='newc' style='display:none'></span><button class='chip' id='refresh' title='Обновить'>⟳</button><button class='chip' id='logout'>Выйти</button></div></div>
<div class='filters' id='flt'></div><div id='list'><div class='empty'>Загрузка…</div></div></div>`}

async function signFirst(){
var need=[];LEADS.forEach(function(l){var p=(l.photos||[])[0];if(p&&!SIGN[p]&&need.indexOf(p)<0)need.push(p)});
if(!need.length)return;
var r=await sb.storage.from(BUCKET).createSignedUrls(need,3600);
if(!r.error&&r.data)r.data.forEach(function(x){if(x.signedUrl)SIGN[x.path]=x.signedUrl})}

async function load(){
var r=await sb.from("leads").select("*").order("created_at",{ascending:false}).limit(1000);
if(r.error){if(r.error.code=="PGRST301"||r.error.status==401){showLogin("Сессия истекла, войдите снова");return}toast("Не удалось загрузить заявки");console.error(r.error);return}
LEADS=r.data||[];await signFirst();draw()}

function counts(){var c={"Все":LEADS.length};STATUSES.forEach(function(s){c[s]=0});LEADS.forEach(function(l){c[l.status]=(c[l.status]||0)+1});return c}
function draw(){
if(!READY||!el("list"))return;
var c=counts(),n=c["Новая"]||0,pill=el("newc");
pill.style.display=n?"inline-block":"none";pill.textContent="Новых: "+n;
document.title=(n?"("+n+") ":"")+"Заявки — Legenda";
el("flt").innerHTML=["Все"].concat(STATUSES).map(function(s){return '<button class="chip'+(s==FILTER?' on':'')+'" data-f="'+esc(s)+'">'+esc(s)+' · '+(c[s]||0)+'</button>'}).join("");
var list=LEADS.filter(function(l){return FILTER=="Все"||l.status==FILTER});
el("list").innerHTML=list.length?list.map(function(l){
var isNew=l.status=="Новая",th=(l.photos||[])[0],u=th&&SIGN[th];
return `<article class='lead ${isNew?"isnew":""} ${FRESH[l.id]?"fresh":""}' data-id='${esc(l.id)}'><div class='lth'>${u?`<img src='${esc(u)}' alt=''>`:'🚗'}${(l.photos||[]).length>1?`<span class='cnt'>${(l.photos||[]).length} фото</span>`:''}</div><div class='lbody'><div class='lt'><b>${esc(l.brand)} ${esc(l.model)}</b>${isNew?"<span class='bdg'>НОВАЯ</span>":`<span class='st ${stCls(l.status)}'>${esc(l.status)}</span>`}</div><div class='lsub'>${[l.year?l.year+" г.":"",l.mileage!=null?fmt(l.mileage)+" км":"",l.price!=null?fmt(l.price)+" ₽":""].filter(Boolean).map(esc).join(" • ")||"Подробности не указаны"}</div><div class='lsub'>📞 ${esc(l.phone)} · ${esc(fdate(l.created_at))}</div></div></article>`}).join(""):'<div class="empty">Заявок нет.</div>';
if(OPEN&&el("cm"))refreshDetail()}

async function openDetail(id){
var l=LEADS.find(function(x){return x.id==id});if(!l)return;
OPEN=id;delete FRESH[id];
var old=el("cm");if(old)old.remove();
var m=document.createElement("div");m.id="cm";m.innerHTML="<div class='mc big' id='mcb'><div class='empty'>Загрузка…</div></div>";document.body.appendChild(m);
var urls=[];
if((l.photos||[]).length){var r=await sb.storage.from(BUCKET).createSignedUrls(l.photos,3600);if(!r.error&&r.data)urls=r.data.map(function(x){return x.signedUrl}).filter(Boolean)}
l._urls=urls;if(OPEN==id&&el("mcb"))fillDetail(l)}
function refreshDetail(){var l=LEADS.find(function(x){return x.id==OPEN});if(!l){var m=el("cm");if(m)m.remove();OPEN=null;return}if(l._urls)fillDetail(l)}

function fillDetail(l){
var box=el("mcb");if(!box)return;
var keep=el("note");var noteVal=keep&&document.activeElement===keep?keep.value:null;
var rows=[["Марка",l.brand],["Модель",l.model],["Год выпуска",l.year?l.year+" г.":"—"],["Пробег",l.mileage!=null?fmt(l.mileage)+" км":"—"],["Желаемая цена",l.price!=null?fmt(l.price)+" ₽":"—"],["Телефон",l.phone]];
box.innerHTML=`<button class='chip' id='cx'>✕ Закрыть</button><h2 style='margin-top:10px'>${esc(l.brand)} ${esc(l.model)}</h2><div class='hint'>Поступила ${esc(fdate(l.created_at))}</div>
${(l._urls||[]).length?carousel(l._urls):`<div class='mp'>🚗</div><div class='hint'>Фото не прикреплены</div>`}
<div class='dgrid'>${rows.map(function(r){return `<div><span>${r[0]}</span><b>${esc(r[1])}</b></div>`}).join("")}</div>
<div class='hint'>Статус заявки</div><div class='stbtns'>${STATUSES.map(function(s){return `<button class='chip${s==l.status?" on":""}' data-st='${esc(s)}'>${esc(s)}</button>`}).join("")}</div>
<div class='hint' style='margin-top:10px'>Заметка (видна только вам)</div><textarea id='note' maxlength='2000' placeholder='Например: перезвонить в 18:00'>${esc(noteVal!==null?noteVal:l.note)}</textarea>
<div class='dact'><a class='cta' href='tel:${esc(telOf(l.phone))}'>📞 Позвонить</a><a class='btn ghost' target='_blank' rel='noopener' href='https://wa.me/${esc(telOf(l.phone).replace(/\D/g,""))}'>💬 WhatsApp</a><button class='btn ghost danger' id='del'>🗑 Удалить</button></div><div id='delbox'></div>`}

async function setStatus(id,s){
var l=LEADS.find(function(x){return x.id==id});if(!l||l.status==s)return;
var r=await sb.from("leads").update({status:s}).eq("id",id);
if(r.error){toast("Не удалось изменить статус");console.error(r.error);return}
l.status=s;draw();toast("Статус: "+s)}
async function saveNote(id,v){var l=LEADS.find(function(x){return x.id==id});if(!l||l.note==v)return;var r=await sb.from("leads").update({note:v}).eq("id",id);if(r.error){toast("Не удалось сохранить заметку");return}l.note=v;toast("Заметка сохранена")}
async function removeLead(id){
var l=LEADS.find(function(x){return x.id==id});if(!l)return;
if((l.photos||[]).length){var rp=await sb.storage.from(BUCKET).remove(l.photos);if(rp.error)console.error(rp.error)}
var r=await sb.from("leads").delete().eq("id",id);
if(r.error){toast("Не удалось удалить заявку");console.error(r.error);return}
LEADS=LEADS.filter(function(x){return x.id!=id});OPEN=null;var m=el("cm");if(m)m.remove();draw();toast("Заявка удалена")}

function subscribe(){
unsubscribe();
try{CH=sb.channel("leads-live").on("postgres_changes",{event:"*",schema:"public",table:"leads"},function(p){
if(p.eventType=="INSERT"&&p.new){if(LEADS.some(function(x){return x.id==p.new.id}))return;LEADS.unshift(p.new);FRESH[p.new.id]=1;signFirst().then(draw);draw();beep();toast("🚗 Новая заявка: "+p.new.brand+" "+p.new.model,6000)}
else if(p.eventType=="UPDATE"&&p.new){var i=LEADS.findIndex(function(x){return x.id==p.new.id});if(i>=0){p.new._urls=LEADS[i]._urls;LEADS[i]=p.new}draw()}
else if(p.eventType=="DELETE"&&p.old){LEADS=LEADS.filter(function(x){return x.id!=p.old.id});draw()}
}).subscribe()}catch(e){console.error(e)}
TIMER=setInterval(load,60000)}
function unsubscribe(){try{if(CH)sb.removeChannel(CH)}catch(e){}CH=null;clearInterval(TIMER)}

document.addEventListener("click",function(e){
var m=el("cm");if(m&&e.target===m){m.remove();OPEN=null;return}
var card=e.target.closest(".lead");if(card){openDetail(card.dataset.id);return}
var b=e.target.closest("button");if(!b)return;
if(b.id=="cx"){var mm=el("cm");if(mm)mm.remove();OPEN=null;return}
if(b.id=="logout"){sb.auth.signOut().then(function(){LEADS=[];showLogin()});return}
if(b.id=="refresh"){load();toast("Обновлено");return}
if(b.dataset.f){FILTER=b.dataset.f;draw();return}
if(b.dataset.st){setStatus(OPEN,b.dataset.st);return}
if(b.id=="del"){el("delbox").innerHTML="<div class='hint' style='margin-top:10px'>Удалить заявку и все её фото навсегда?</div><div class='dact'><button class='btn danger' id='delyes' style='background:#c0392b;color:#fff'>Да, удалить</button><button class='btn ghost' id='delno'>Отмена</button></div>";return}
if(b.id=="delno"){el("delbox").innerHTML="";return}
if(b.id=="delyes"){b.disabled=true;removeLead(OPEN)}
});
document.addEventListener("focusout",function(e){if(e.target.id=="note"&&OPEN)saveNote(OPEN,e.target.value)});
document.addEventListener("submit",async function(e){
if(e.target.id!="lf")return;e.preventDefault();
var b=e.target.querySelector("button"),msg=el("lmsg");b.disabled=true;b.textContent="Входим…";
var r=await sb.auth.signInWithPassword({email:el("em").value.trim(),password:el("pw").value});
if(r.error){msg.className="ok show bad";msg.textContent="Неверный логин или пароль";b.disabled=false;b.textContent="Войти";return}
await enter()});
document.addEventListener("visibilitychange",function(){if(!document.hidden&&READY)load()});

(async function(){
if(!configured()){showSetup();return}
sb=window.supabase.createClient(window.LEGENDA_CONFIG.SUPABASE_URL,window.LEGENDA_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
var s=await sb.auth.getSession();
if(s.data&&s.data.session)await enter();else showLogin()
})();
