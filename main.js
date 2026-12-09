
/* Privacy-conscious analytics: anonymous random IDs only, no form data or IP storage */
function trackStat(type,path,slug){
if(!sb||!window.LEGENDA_CONFIG)return;
try{
var visitor=localStorage.getItem("legendaStatsVisitor");if(!visitor){visitor=uuid();localStorage.setItem("legendaStatsVisitor",visitor)}
var session=sessionStorage.getItem("legendaStatsSession");if(!session){session=uuid();sessionStorage.setItem("legendaStatsSession",session)}
var ref="";try{if(document.referrer){var u=new URL(document.referrer);if(u.host!==location.host)ref=u.hostname.slice(0,120)}}catch(x){}
sb.rpc("record_site_stat",{p_visitor_id:visitor,p_session_id:session,p_event_type:type,p_page_path:String(path||"/").slice(0,300),p_car_slug:slug?String(slug).slice(0,120):null,p_referrer_domain:ref||null}).then(function(r){if(r.error)console.warn("stats",r.error.message)})
}catch(e){console.warn("stats unavailable",e)}
}
var D=JSON.parse(el("data").textContent),cur="Все",sb=null;
var PLANE="<svg viewBox='0 0 24 24' width='16' height='16' fill='currentColor'><path d='M21.5 3.5 2.8 10.7c-.9.4-.9 1.1-.2 1.3l4.7 1.5 1.8 5.5c.2.6.4.7.9.7.4 0 .6-.2.9-.4l2.2-2.1 4.6 3.4c.8.5 1.5.2 1.7-.8L22.9 5c.3-1.2-.4-1.7-1.4-1.5z'/></svg>";
var SWOOSH="<svg viewBox='0 0 70 22' width='70' height='22'><path d='M2 20C12 6 38 -2 68 8 42 6 22 12 8 21Z' fill='#2a8cff'/></svg>";
function tel(){return D.phone.replace(/[^+\d]/g,"")}
function tg(){return D.tg.replace(/^@/,"")}
function carPh(c){var a=(c.photos||[]).slice();if(c.img&&a.indexOf(c.img)<0)a.unshift(c.img);return a}

function view(){
trackStat("page_view",location.pathname,null);
document.title=D.b1+" "+D.b2+" — выкуп автомобилей";
el("app").innerHTML=`
<header><div class='wrap hd'><a class='logo' href='#top'>${SWOOSH}<span><i>${esc(D.b1)}</i><b>${esc(D.b2)}</b></span></a>
<nav><a href='#top'>Главная</a><a href='#cars'>Наши авто</a><a href='#how'>Как это работает</a><a href='#why'>Преимущества</a><a href='#contacts'>Контакты</a></nav>
<a class='tgb' target='_blank' rel='noopener' href='https://t.me/${esc(tg())}'>${PLANE} Написать в Telegram</a></div></header>
<main>
<section class='hero' id='top'><div class='hbg' style="background-image:url('${esc(D.hero||'')}')"></div><div class='wrap hc'>
<h1><span>${esc(D.b1)}</span><em>${esc(D.b2)}</em></h1>
<p class='sl'>${esc(D.title)}</p><p class='sb'>${esc(D.sub)}</p>
<a class='cta' href='#offer'>📞 Продать автомобиль →</a></div></section>
<div class='wrap feats rv'><div><span>⚡</span>Оценка<br>за 15 минут</div><div><span>🛡️</span>Честная<br>цена</div><div><span>🤝</span>Мгновенный<br>выкуп</div><div><span>🚗</span>Работаем<br>без посредников</div></div>
<section class='wrap rv' id='cars'><div class='sh'><div><small class='lb'>Наши автомобили</small><h2>Актуальные <b>предложения</b></h2></div><button class='ghb' data-b='Все'>Смотреть весь каталог →</button></div>
<div class='filters' id='filters'></div>
<div class='pbar'><select id='srt'><option value=''>Сортировка: по умолчанию</option><option value='asc'>Сначала дешёвые</option><option value='desc'>Сначала дорогие</option></select><input id='pmin' inputmode='numeric' placeholder='Цена от, ₽'><input id='pmax' inputmode='numeric' placeholder='Цена до, ₽'></div>
<div class='grid' id='grid'></div></section>
<section class='wrap rv'><div class='offer' id='offer'><div><h3>Предложите свой автомобиль</h3><h2>Заполните форму — и мы свяжемся с вами в ближайшее время!</h2><ul><li>Бесплатная оценка</li><li>Выезд на осмотр</li><li>Мгновенный расчёт</li></ul></div>
<form id='f' novalidate><input type='text' name='website' style='display:none' tabindex='-1' autocomplete='off'>
<div class='two'><input name='brand' placeholder='Марка автомобиля' maxlength='60' required><input name='model' placeholder='Модель' maxlength='60' required></div>
<div class='two'><input name='year' placeholder='Год выпуска' inputmode='numeric' maxlength='4'><input name='km' placeholder='Пробег (км)' inputmode='numeric' maxlength='9'></div>
<input name='price' placeholder='Желаемая цена, ₽' inputmode='numeric' maxlength='12'>
<input name='phone' type='tel' placeholder='Ваш телефон' maxlength='30' required>
<label class='fl'>📷 Фото автомобиля (необязательно, до 6 шт.)<input type='file' id='pimg' accept='image/*' multiple></label>
<button class='cta' type='submit'>Предложить автомобиль</button>
<div class='ok' id='ok' role='status'></div></form></div></section>
<section class='wrap how rv' id='how'><div><small class='lb'>Как это работает?</small><h2>Всего <b>3</b> простых шага</h2>
<div class='steps'><div><span class='n'>1</span><p>Оставьте заявку<br><span>на сайте или по телефону</span></p></div><div><span class='n'>2</span><p>Мы оцениваем ваш автомобиль<br><span>и назовём цену</span></p></div><div><span class='n'>3</span><p>Получите деньги<br><span>сразу на месте</span></p></div></div></div>
${D.side?`<img class='side' src='${esc(D.side)}' alt='' loading='lazy'>`:''}</section>
<section class='wrap why rv' id='why'><div><small class='lb'>Наши преимущества</small><h2>Почему выбирают нас?</h2></div>
<div class='adv'><div><span>💎</span>Выкуп<br>в день обращения</div><div><span>🛡️</span>Безопасная<br>сделка</div><div><span>👍</span>Лучшая цена<br>на рынке</div><div><span>⏱️</span>${esc(D.hours)}</div></div></section>
</main>
<footer id='contacts'><div class='wrap ft'><a class='logo' href='#top'>${SWOOSH}<span><i>${esc(D.b1)}</i><b>${esc(D.b2)}</b></span></a>
<div><h4>Свяжитесь с нами:</h4><div class='soc'><a class='wa' target='_blank' rel='noopener' href='https://wa.me/${esc(tel().replace(/\D/g,''))}'>💬</a><a target='_blank' rel='noopener' href='https://t.me/${esc(tg())}'>${PLANE}</a><a href='tel:${esc(tel())}'>📞</a></div><a class='pn' href='tel:${esc(tel())}'>${esc(D.phone)}</a></div>
<div><h4>Мы всегда на связи!</h4><p>Продайте свой автомобиль быстро и выгодно вместе с нами!</p><a class='lg' href='/admin/'>Вход для администратора</a></div></div></footer>`;
grid();reveal();
}

function gv(id){var e=el(id);return e?e.value:""}
function grid(){
var brands=["Все"];D.cars.forEach(function(c){if(c.c&&brands.indexOf(c.c)<0)brands.push(c.c)});
if(brands.indexOf(cur)<0)cur="Все";
el("filters").innerHTML=brands.map(function(b){return '<button class="chip'+(b==cur?' on':'')+'" data-b="'+esc(b)+'">'+esc(b)+'</button>'}).join("");
var mn=Number(gv("pmin").replace(/\D/g,""))||0,mx=Number(gv("pmax").replace(/\D/g,""))||Infinity,so=gv("srt");
var list=D.cars.filter(function(c){return(cur=="Все"||c.c==cur)&&c.p>=mn&&c.p<=mx});
if(so=="asc")list.sort(function(a,b){return a.p-b.p});else if(so=="desc")list.sort(function(a,b){return b.p-a.p});
el("grid").innerHTML=list.length?list.map(function(c){
return `<article class='car' data-open='${D.cars.indexOf(c)}'><div class='pic'>${c.img?`<img src='${esc(c.img)}' alt='${esc(c.n)}' loading='lazy'>`:'🚗'}</div><div class='info'><h3>${esc(c.n)}</h3><div class='specs'>${esc(c.y)} • ${esc(c.e)} • ${fmt(c.km)} км</div><div class='row2'><div class='price'>${fmt(c.p)} ₽</div><span class='go'>→</span></div></div></article>`}).join(""):'<div class="empty">Сейчас по таким условиям машин нет — измените фильтры или предложите свою машину.</div>';
}

function openCar(i){var c=D.cars[i];if(!c)return;trackStat("car_view",location.pathname,c.slug||c.id||String(c.n||"").toLowerCase().replace(/[^a-z0-9а-я]+/g,"-"));var msg="Здравствуйте! Интересует "+c.n+" "+c.y+" ("+fmt(c.p)+" ₽)";var m=document.createElement("div");m.id="cm";
m.innerHTML=`<div class='mc'><button class='chip' id='cx'>✕ Закрыть</button>${carousel(carPh(c))}<h2>${esc(c.n)}</h2><div class='price'>${fmt(c.p)} ₽</div><div class='specs'>${esc(c.y)} г. · ${fmt(c.km)} км · ${esc(c.e)}</div>${c.d?`<p class='desc'>${esc(c.d)}</p>`:''}<div class='row'><a class='btn' href='tel:${esc(tel())}'>📞 ${esc(D.phone)}</a><a class='btn ghost' target='_blank' rel='noopener' href='https://t.me/${esc(tg())}?text=${encodeURIComponent(msg)}'>✈️ Написать в Telegram</a></div></div>`;
document.body.appendChild(m)}

document.addEventListener("click",function(e){
var m=el("cm");if(m&&e.target===m){m.remove();return}
var t=e.target.closest("button,[data-open]");if(!t)return;
if(t.id=="cx"){el("cm").remove();return}
if(t.dataset.open!==undefined){openCar(+t.dataset.open);return}
if(t.dataset.b){cur=t.dataset.b;grid()}
});
document.addEventListener("input",function(e){if(e.target.id=="pmin"||e.target.id=="pmax")grid()});
document.addEventListener("change",function(e){if(e.target.id=="srt")grid()});

/* ---------- отправка предложения автомобиля в Supabase ---------- */
function num(v){var n=parseInt(String(v).replace(/\D/g,""),10);return isNaN(n)?null:n}
document.addEventListener("submit",async function(e){
if(e.target.id!="f")return;e.preventDefault();
var f=e.target,btn=f.querySelector("button[type=submit]"),ok=el("ok");
function msg(t,good){ok.textContent=t;ok.className="ok show "+(good?"good":"bad")}
if(f.elements.website.value)return;
if(!sb){msg("Приём заявок на сайте ещё не подключён. Позвоните нам: "+D.phone);return}
var brand=f.elements.brand.value.trim(),model=f.elements.model.value.trim(),phone=f.elements.phone.value.trim();
var year=num(f.elements.year.value),km=num(f.elements.km.value),price=num(f.elements.price.value);
if(!brand||!model){msg("Укажите марку и модель автомобиля");return}
if(phone.replace(/\D/g,"").length<6){msg("Укажите телефон, по которому с вами можно связаться");return}
if(year!==null&&(year<1950||year>new Date().getFullYear()+1)){msg("Проверьте год выпуска");return}
var files=Array.prototype.slice.call(el("pimg").files);
if(files.length>6){msg("Можно прикрепить не больше 6 фото");return}
var last=0;try{last=+localStorage.getItem("lastLead")||0}catch(x){}
if(Date.now()-last<20000){msg("Предложение уже отправлено. Подождите немного перед повторной отправкой");return}
btn.disabled=true;ok.className="ok";
try{
var id=uuid(),paths=[];
for(var i=0;i<files.length;i++){
btn.textContent="Загружаем фото "+(i+1)+" из "+files.length+"…";
var blob=await shrink(files[i]);if(!blob)continue;
var p=id+"/"+(i+1)+".jpg",r=await sb.storage.from("lead-photos").upload(p,blob,{contentType:"image/jpeg",upsert:false});
if(r.error)throw r.error;paths.push(p)}
btn.textContent="Отправляем…";
var r2=await sb.from("leads").insert({id:id,brand:brand,model:model,year:year,mileage:km,price:price,phone:phone,photos:paths});
if(r2.error)throw r2.error;
try{localStorage.setItem("lastLead",String(Date.now()))}catch(x){}
f.reset();msg("Спасибо! Ваше предложение получено. Мы свяжемся с вами в ближайшее время.",true)
}catch(err){console.error(err);msg("Не удалось отправить предложение. Попробуйте ещё раз или позвоните нам: "+D.phone)}
btn.disabled=false;btn.textContent="Предложить автомобиль"
});

try{if(configured())sb=window.supabase.createClient(window.LEGENDA_CONFIG.SUPABASE_URL,window.LEGENDA_CONFIG.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}})}catch(e){console.error(e)}

/* Каталог автомобилей берётся из Supabase (таблица cars — ею управляет админка).
   Если таблицы нет или база недоступна — показываются автомобили, зашитые в index.html. */
function mapCar(r){var ph=(r.photos||[]).slice();return{id:r.id,slug:r.slug||r.id,n:((r.brand||"")+" "+(r.model||"")).trim(),c:r.brand||"",y:r.year||"",km:r.mileage||0,e:r.engine||"",p:Number(r.price)||0,d:r.description||"",photos:ph,img:ph[0]||""}}
async function loadCars(){
if(!sb)return null;
try{var r=await sb.from("cars").select("*").eq("published",true).order("sort_order",{ascending:true}).order("created_at",{ascending:false});
if(r.error||!r.data)return null;return r.data.map(mapCar)}catch(e){return null}}
(async function(){
var cars=await Promise.race([loadCars(),new Promise(function(res){setTimeout(function(){res(null)},3000)})]);
if(cars)D.cars=cars;
view()
})();
