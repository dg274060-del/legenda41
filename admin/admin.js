/* Общие функции сайта и админки Legenda */
function el(id){return document.getElementById(id)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(n){return Number(n||0).toLocaleString("ru-RU")}
function toast(t,ms){var e=el("toast");if(!e){e=document.createElement("div");e.id="toast";document.body.appendChild(e)}e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(function(){e.style.display="none"},ms||3500)}
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h=Array.prototype.map.call(b,function(x){return("0"+x.toString(16)).slice(-2)}).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20)}
function configured(){var c=window.LEGENDA_CONFIG||{};return !!(window.supabase&&c.SUPABASE_URL&&c.SUPABASE_ANON_KEY&&c.SUPABASE_URL.indexOf("YOUR-PROJECT")<0&&c.SUPABASE_ANON_KEY.indexOf("YOUR_ANON")<0)}
/* уменьшение фото перед загрузкой (быстрее и экономит место) */
function shrink(file,maxd,q){return new Promise(function(res){var im=new Image(),u=URL.createObjectURL(file);im.onload=function(){var s=Math.min(1,(maxd||1600)/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext("2d").drawImage(im,0,0,c.width,c.height);c.toBlob(function(b){URL.revokeObjectURL(u);res(b||file)},"image/jpeg",q||.85)};im.onerror=function(){URL.revokeObjectURL(u);res(null)};im.src=u})}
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
var LOGO="<div class='logo'>"+SWOOSH+"<span><i>Legenda</i><b>Админка</b></span></div>";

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
READY=true;TAB="leads";CARS=null;shell();await load();subscribe()}

function shell(){
el("app").innerHTML=`<div class='adm-wrap'><div class='adm-top'>${LOGO}<div class='right'><span class='pill' id='newc' style='display:none'></span><button class='chip' id='refresh' title='Обновить'>⟳</button><button class='chip' id='logout'>Выйти</button></div></div>
<div class='tabs'><button class='chip on' data-tab='leads'>📥 Заявки</button><button class='chip' data-tab='cars'>🚗 Автомобили</button><button class='chip' data-tab='stats'>📊 Статистика</button></div>
<div id='tab-leads'><div class='filters' id='flt'></div><div id='list'><div class='empty'>Загрузка…</div></div></div><div id='tab-cars' style='display:none'></div><div id='tab-stats' style='display:none'></div></div>`}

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
if(b.id=="refresh"){load();if(TAB=="cars"){CARS=null;loadCars()}if(TAB=="stats")loadStats();toast("Обновлено");return}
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



/* ============ СТАТИСТИКА САЙТА ============ */
var STPERIOD="30d",STDATA=null;
function statDate(s){return s?new Date(s).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"—"}
async function loadStats(){
var box=el("tab-stats");if(!box||TAB!="stats")return;
box.innerHTML="<div class='empty'>Загрузка статистики…</div>";
var r=await sb.rpc("stats_dashboard",{p_period:STPERIOD});
if(r.error){box.innerHTML="<div class='empty'>Не удалось получить статистику. Выполните <b>supabase/stats-setup.sql</b> в Supabase SQL Editor. "+esc(r.error.message||"")+"</div>";console.error(r.error);return}
STDATA=r.data||{};drawStats()}
function drawStats(){
var box=el("tab-stats");if(!box||!STDATA)return;var d=STDATA;
var periods=[["today","Сегодня"],["7d","7 дней"],["30d","30 дней"],["all","Всё время"]];
var bars=(d.daily||[]),max=Math.max(1,...bars.map(function(x){return Number(x.views)||0}));
var chart="<div class='stats-chart'>"+bars.map(function(x){var h=Math.max(3,Math.round((Number(x.views)||0)/max*100));return "<div class='stats-barcol' title='"+esc(x.day)+" · "+fmt(x.views)+"'><div class='stats-bar' style='height:"+h+"%'></div><small>"+esc(String(x.day).slice(5))+"</small></div>"}).join("")+"</div>";
var cars=d.cars||[];
box.innerHTML="<div class='stats-head'><h2>📊 Статистика сайта</h2><div class='stats-period'>"+periods.map(function(p){return "<button class='chip"+(STPERIOD==p[0]?" on":"")+"' data-stperiod='"+p[0]+"'>"+p[1]+"</button>"}).join("")+"</div></div>"
+"<div class='stats-cards'><div class='stats-card'><span>Посещения за период</span><b>"+fmt(d.visits_period)+"</b></div><div class='stats-card'><span>Уникальные посетители</span><b>"+fmt(d.unique_period)+"</b></div><div class='stats-card'><span>Всего посещений</span><b>"+fmt(d.visits_all)+"</b></div><div class='stats-card'><span>Просмотры карточек авто</span><b>"+fmt(d.car_views_period)+"</b></div><div class='stats-card'><span>Сегодня</span><b>"+fmt(d.visits_today)+"</b></div><div class='stats-card'><span>Последние 7 дней</span><b>"+fmt(d.visits_7d)+"</b></div><div class='stats-card'><span>Последние 30 дней</span><b>"+fmt(d.visits_30d)+"</b></div></div>"
+"<section class='stats-panel'><h3>Посещаемость по дням</h3>"+chart+"</section><section class='stats-panel'><h3>Популярные автомобили</h3><div class='stats-tablewrap'><table class='stats-table'><thead><tr><th>Рейтинг</th><th>Автомобиль</th><th>Всего</th><th>Сегодня</th><th>7 дней</th><th>30 дней</th></tr></thead><tbody>"+(cars.length?cars.map(function(c,i){return "<tr><td>"+(i+1)+"</td><td>"+esc(c.car_name||c.car_slug||"Автомобиль")+"</td><td>"+fmt(c.total)+"</td><td>"+fmt(c.today)+"</td><td>"+fmt(c.days7)+"</td><td>"+fmt(c.days30)+"</td></tr>"}).join(""):"<tr><td colspan='6'>Пока нет просмотров карточек автомобилей</td></tr>")+"</tbody></table></div></section>"
+"<section class='stats-panel'><h3>Последние посещения</h3><div class='stats-tablewrap'><table class='stats-table'><thead><tr><th>Дата и время</th><th>Страница / авто</th><th>Источник</th><th>Тип</th></tr></thead><tbody>"+(d.recent||[]).map(function(v){return "<tr><td>"+esc(statDate(v.created_at))+"</td><td>"+esc(v.car_slug?"Авто: "+v.car_slug:v.page_path||"/")+"</td><td>"+esc(v.referrer_domain||"Прямой / неизвестен")+"</td><td>"+(v.event_type=="car_view"?"Просмотр авто":"Посещение")+"</td></tr>"}).join("")+"</tbody></table></div></section>"}

/* ============ УПРАВЛЕНИЕ АВТОМОБИЛЯМИ (таблица cars + хранилище car-photos) ============ */
var CBUCKET="car-photos",CARS=null,CE=null,TAB="leads";
function carName(c){return((c.brand||"")+" "+(c.model||"")).trim()}
function pathOf(u){var s=String(u),k="/"+CBUCKET+"/",i=s.indexOf(k);return i<0?null:decodeURIComponent(s.slice(i+k.length).split("?")[0])}
function numOf(v){var n=parseInt(String(v==null?"":v).replace(/\D/g,""),10);return isNaN(n)?null:n}
function setTab(t){TAB=t;el("tab-leads").style.display=t=="leads"?"":"none";el("tab-cars").style.display=t=="cars"?"":"none";el("tab-stats").style.display=t=="stats"?"":"none";document.querySelectorAll("[data-tab]").forEach(function(b){b.classList.toggle("on",b.dataset.tab==t)});if(t=="cars"&&CARS===null)loadCars();if(t=="stats")loadStats()}
async function loadCars(){
var box=el("tab-cars");if(!box)return;if(CARS===null)box.innerHTML="<div class='empty'>Загрузка…</div>";
var r=await sb.from("cars").select("*").order("sort_order",{ascending:true}).order("created_at",{ascending:false});
if(r.error){CARS=null;console.error(r.error);box.innerHTML="<div class='empty'>Не удалось загрузить автомобили: "+esc(r.error.message||r.error.code||"")+".<br><br>Если таблица <b>cars</b> ещё не создана — выполните файл <b>supabase/cars-setup.sql</b> в Supabase → SQL Editor (один раз), затем обновите страницу.</div>";return}
CARS=r.data||[];drawCars()}
function drawCars(){
var box=el("tab-cars");if(!box||!CARS)return;
var shown=CARS.filter(function(c){return c.published}).length;
box.innerHTML="<div class='cbar'><b>На сайте: "+shown+" из "+CARS.length+"</b><button class='cta' data-cadd='1' style='padding:12px 18px;font-size:15px'>＋ Добавить автомобиль</button></div>"+(CARS.length?CARS.map(function(c,i){
var ph=c.photos||[],cover=ph[0];
return "<article class='crow"+(c.published?"":" hid")+"' data-cedit='"+esc(c.id)+"'><div class='lth'>"+(cover?"<img src='"+esc(cover)+"' alt=''>":"🚗")+(ph.length>1?"<span class='cnt'>"+ph.length+" фото</span>":"")+"</div><div class='lbody'><div class='lt'><b>"+esc(carName(c))+"</b><span class='st "+(c.published?"st-ok":"")+"'>"+(c.published?"На сайте":"Скрыт")+"</span></div><div class='lsub'>"+[c.year?c.year+" г.":"",c.mileage!=null?fmt(c.mileage)+" км":"",c.engine||""].filter(Boolean).map(esc).join(" • ")+"</div><div class='lsub'><b style='color:var(--text)'>"+fmt(c.price)+" ₽</b></div><div class='carbtns'><button class='chip' data-cmove='up' data-cid='"+esc(c.id)+"'"+(i==0?" disabled":"")+">↑</button><button class='chip' data-cmove='down' data-cid='"+esc(c.id)+"'"+(i==CARS.length-1?" disabled":"")+">↓</button><button class='chip' data-ctog='"+esc(c.id)+"'>"+(c.published?"Скрыть с сайта":"Показать на сайте")+"</button></div></div></article>"}).join(""):"<div class='empty'>Автомобилей пока нет. Нажмите «Добавить автомобиль».</div>")}

async function moveCar(id,dir){
var l=CARS.slice(),i=l.findIndex(function(x){return x.id==id}),j=dir=="up"?i-1:i+1;
if(i<0||j<0||j>=l.length)return;var t=l[i];l[i]=l[j];l[j]=t;var ups=[];
l.forEach(function(c,k){var so=(k+1)*10;if(c.sort_order!==so){c.sort_order=so;ups.push(sb.from("cars").update({sort_order:so}).eq("id",c.id))}});
CARS=l;drawCars();var rs=await Promise.all(ups);
if(rs.some(function(r){return r.error})){toast("Не удалось сохранить порядок");CARS=null;loadCars()}}
async function toggleCar(id){
var c=CARS.find(function(x){return x.id==id});if(!c)return;var v=!c.published;
var r=await sb.from("cars").update({published:v}).eq("id",id);
if(r.error){toast("Не удалось изменить");return}c.published=v;drawCars();toast(v?"Автомобиль показывается на сайте":"Автомобиль скрыт с сайта")}

function openCarEditor(id){
var c=id?CARS.find(function(x){return x.id==id}):null;if(id&&!c)return;
CE={id:c?c.id:uuid(),isNew:!c,orig:c?(c.photos||[]).slice():[],added:[],f:{brand:c?c.brand:"",model:c?c.model:"",year:c&&c.year?c.year:"",mileage:c&&c.mileage!=null?c.mileage:"",engine:c?c.engine:"",price:c&&c.price?c.price:"",description:c?c.description:"",published:c?c.published:true,photos:c?(c.photos||[]).slice():[]}};
var m=document.createElement("div");m.id="carm";document.body.appendChild(m);fillCarEditor()}
function fillCarEditor(){
var m=el("carm");if(!m||!CE)return;var f=CE.f,old=m.querySelector(".mc"),top=old?old.scrollTop:0;
function inp(k,label,ph,attr){return "<label class='fld'>"+label+"<input data-ce='"+k+"' value='"+esc(f[k])+"' placeholder='"+esc(ph||"")+"' "+(attr||"")+"></label>"}
m.innerHTML="<div class='mc big'><button class='chip' id='ccx'>✕ Закрыть</button><h2 style='margin-top:10px'>"+(CE.isNew?"Новый автомобиль":"Редактирование автомобиля")+"</h2>"
+"<div class='two'>"+inp("brand","Марка","Toyota","maxlength='60'")+inp("model","Модель","Land Cruiser","maxlength='80'")+"</div>"
+"<div class='two'>"+inp("year","Год выпуска","2005","inputmode='numeric' maxlength='4'")+inp("mileage","Пробег, км","150000","inputmode='numeric'")+"</div>"
+inp("engine","Двигатель / КПП / характеристики","2.0 л · АКПП","maxlength='120'")
+inp("price","Цена, ₽","1500000","inputmode='numeric'")
+"<label class='fld'>Описание<textarea data-ce='description' maxlength='5000' placeholder='Состояние, комплектация, количество владельцев…'>"+esc(f.description)+"</textarea></label>"
+"<label class='chk'><input type='checkbox' data-ce='published'"+(f.published?" checked":"")+"> Показывать на главной странице сайта</label>"
+"<div class='hint'>Фото ("+f.photos.length+"). Первое фото — главное, оно показывается в каталоге.</div><div class='pgrid'>"
+f.photos.map(function(u,j){return "<div class='pth'><img src='"+esc(u)+"' alt=''>"+(j==0?"<span class='main'>★ Главное</span>":"<button class='chip' data-pmain='"+j+"'>Сделать главным</button>")+"<button class='chip' data-prm='"+j+"'>Убрать</button></div>"}).join("")+"</div>"
+"<label class='fld'>Добавить фото (можно сразу несколько)<input type='file' id='cphin' accept='image/*' multiple></label>"
+"<div class='dact'><button class='cta' id='csave'>Сохранить</button>"+(CE.isNew?"":"<button class='btn ghost danger' id='cdel'>🗑 Удалить автомобиль</button>")+"</div><div id='cdelbox'></div></div>";
var nm=m.querySelector(".mc");if(nm)nm.scrollTop=top}
async function closeCarEditor(){
if(!CE)return;
var m=el("carm");if(m)m.remove();var ce=CE;CE=null;
if(ce.added.length){var ps=ce.added.map(pathOf).filter(Boolean);if(ps.length)sb.storage.from(CBUCKET).remove(ps)}}
async function addCarPhotos(files){
if(!CE)return;var n=0;toast("Загружаю фото…",8000);
for(var i=0;i<files.length;i++){
var blob=await shrink(files[i],2000,.9);if(!blob){toast("Не удалось прочитать файл «"+files[i].name+"»");continue}
var p=CE.id+"/"+uuid()+".jpg",r=await sb.storage.from(CBUCKET).upload(p,blob,{contentType:"image/jpeg",upsert:false});
if(r.error){console.error(r.error);toast("Не удалось загрузить фото: "+(r.error.message||""));break}
var url=sb.storage.from(CBUCKET).getPublicUrl(p).data.publicUrl;CE.f.photos.push(url);CE.added.push(url);n++}
if(n)toast("Загружено фото: "+n);fillCarEditor()}
async function saveCar(){
if(!CE)return;var f=CE.f,brand=String(f.brand).trim(),model=String(f.model).trim(),year=numOf(f.year);
if(!brand||!model){toast("Укажите марку и модель");return}
if(year!==null&&(year<1900||year>2100)){toast("Проверьте год выпуска");return}
var row={brand:brand,model:model,year:year,mileage:numOf(f.mileage),engine:String(f.engine).trim(),price:numOf(f.price)||0,description:String(f.description),published:!!f.published,photos:f.photos};
var b=el("csave");if(b){b.disabled=true;b.textContent="Сохраняем…"}
var r;if(CE.isNew){row.id=CE.id;row.sort_order=(CARS.length?Math.min.apply(null,CARS.map(function(c){return c.sort_order||0})):10)-10;r=await sb.from("cars").insert(row)}else r=await sb.from("cars").update(row).eq("id",CE.id);
if(r.error){console.error(r.error);toast("Не удалось сохранить: "+(r.error.message||""));if(b){b.disabled=false;b.textContent="Сохранить"}return}
var del=CE.orig.filter(function(u){return f.photos.indexOf(u)<0}).concat(CE.added.filter(function(u){return f.photos.indexOf(u)<0})).map(pathOf).filter(Boolean);
if(del.length)await sb.storage.from(CBUCKET).remove(del);
var m=el("carm");if(m)m.remove();CE=null;toast("Сохранено");CARS=null;await loadCars()}
async function deleteCar(){
if(!CE)return;var r=await sb.from("cars").delete().eq("id",CE.id);
if(r.error){toast("Не удалось удалить");console.error(r.error);return}
var ps=CE.orig.concat(CE.added).map(pathOf).filter(Boolean);if(ps.length)await sb.storage.from(CBUCKET).remove(ps);
var m=el("carm");if(m)m.remove();CE=null;toast("Автомобиль удалён");CARS=null;await loadCars()}

document.addEventListener("click",function(e){
var m=el("carm");if(m&&e.target===m){closeCarEditor();return}
var b=e.target.closest("button");
if(b){
if(b.dataset.tab){setTab(b.dataset.tab);return}
if(b.dataset.stperiod){STPERIOD=b.dataset.stperiod;loadStats();return}
if(b.dataset.cadd){openCarEditor();return}
if(b.dataset.cmove){moveCar(b.dataset.cid,b.dataset.cmove);return}
if(b.dataset.ctog){toggleCar(b.dataset.ctog);return}
if(b.id=="ccx"){closeCarEditor();return}
if(b.id=="csave"){saveCar();return}
if(b.dataset.pmain!==undefined&&CE){var ph=CE.f.photos,k=+b.dataset.pmain,x=ph.splice(k,1)[0];ph.unshift(x);fillCarEditor();return}
if(b.dataset.prm!==undefined&&CE){CE.f.photos.splice(+b.dataset.prm,1);fillCarEditor();return}
if(b.id=="cdel"){el("cdelbox").innerHTML="<div class='hint' style='margin-top:10px'>Удалить автомобиль и все его загруженные фото навсегда?</div><div class='dact'><button class='btn' id='cdelyes' style='background:#c0392b;color:#fff'>Да, удалить</button><button class='btn ghost' id='cdelno'>Отмена</button></div>";return}
if(b.id=="cdelno"){el("cdelbox").innerHTML="";return}
if(b.id=="cdelyes"){b.disabled=true;deleteCar();return}
return}
var row=e.target.closest(".crow");if(row)openCarEditor(row.dataset.cedit)});
document.addEventListener("input",function(e){var t=e.target;if(!CE||!t.dataset||t.dataset.ce===undefined||t.type=="checkbox")return;CE.f[t.dataset.ce]=t.value});
document.addEventListener("change",function(e){var t=e.target;if(!CE||!t.dataset)return;if(t.dataset.ce!==undefined&&t.type=="checkbox"){CE.f[t.dataset.ce]=t.checked;return}if(t.id=="cphin"&&t.files.length){var fl=Array.prototype.slice.call(t.files);t.value="";addCarPhotos(fl)}});

(async function(){
if(!configured()){showSetup();return}
sb=window.supabase.createClient(window.LEGENDA_CONFIG.SUPABASE_URL,window.LEGENDA_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
var s=await sb.auth.getSession();
if(s.data&&s.data.session)await enter();else showLogin()
})();
