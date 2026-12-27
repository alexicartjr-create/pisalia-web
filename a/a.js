// La página de un anuncio compartido: https://pisalia.app/a/#CÓDIGO. La lee quien no tiene cuenta. El código va detrás de «#», así que no llega al
// servidor de la web; se manda solo a la función anuncio-publico, que devuelve los datos y las fotos (supabase/functions/anuncio-publico).
// Sin cookies, sin guardar nada en el móvil y sin contar a nadie. Todo lo que ha escrito una persona se pone como texto (textContent), nunca como HTML.
(()=>{
'use strict';
const $=id=>document.getElementById(id),m=$('m'),pie=$('pie'),UA=navigator.userAgent,ANDROID=/Android/i.test(UA),IOS=/iPhone|iPad|iPod/.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1;
const LANGS=['es','ca','en'];
let lang=(navigator.languages||[navigator.language]).map(x=>String(x||'').slice(0,2).toLowerCase()).find(x=>LANGS.includes(x))||'es',est='carga',L=null,fotos=[],cual=0,turno=0;
const tx=(...t)=>t[LANGS.indexOf(lang)],LC=()=>({es:'es-ES',ca:'ca-ES',en:'en-GB'})[lang];
const codigo=()=>{const c=location.hash.slice(1).toLowerCase();return /^[0-9a-f]{32}$/.test(c)?c:''};
// Un trozo de página: el('p','clase',hijos…); un texto entra siempre como texto
const el=(t,c,...h)=>{const e=document.createElement(t);if(c)e.className=c;h.flat().forEach(x=>{if(x!=null&&x!==false&&x!=='')e.append(x)});return e};
const eur=n=>new Intl.NumberFormat(LC(),{style:'currency',currency:'EUR',maximumFractionDigits:Number.isInteger(n)?0:2,useGrouping:'always'}).format(n);
const dia=d=>new Date(d+'T12:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'});
const meses=n=>n===12?tx('1 año','1 any','1 year'):n%12===0?tx(`${n/12} años`,`${n/12} anys`,`${n/12} years`):n===1?tx('1 mes','1 mes','1 month'):tx(`${n} meses`,`${n} mesos`,`${n} months`);

async function pide(x){const r=await fetch(SERVER.url+'/functions/v1/anuncio-publico',{method:'POST',body:JSON.stringify({code:codigo(),...x}),credentials:'omit',cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error(r.status);return r}
async function carga(){
  const t=++turno;fotos.forEach(f=>['g','p'].forEach(k=>{if(typeof f[k]==='string')URL.revokeObjectURL(f[k])}));fotos=[];cual=0;L=null;
  if(!SERVER.url){est='pronto';pinta();return}
  if(!codigo()){est='nada';pinta();return}
  if(est!=='carga'){est='carga';m.setAttribute('aria-busy','true')}
  try{const r=await pide({}),d=r&&await r.json();if(t!==turno)return;if(!d){est='nada';pinta();return}
    L=d;est='ok';fotos=Array.from({length:Math.min(6,+d.photos||0)},()=>({}));pinta();
    // La primera, grande; las demás, pequeñas (pesan unas 20 veces menos). La grande de cada una, al tocarla
    if(fotos.length){await foto(0,'g');if(t!==turno)return;for(let i=0;i<fotos.length;i++)foto(i,'p')}}
  catch(e){if(t!==turno)return;est='error';pinta()}
}
// Una foto que no llega (sin conexión, o ya se han dado las del día) no rompe nada: se queda la pequeña o el hueco
async function foto(i,k){const f=fotos[i];if(!f||f[k])return;f[k]=1;const t=turno;
  try{const r=await pide({photo:i,big:k==='g'}),b=r&&await r.blob();if(t!==turno)return;if(!b){f[k]=0;return}f[k]=URL.createObjectURL(b)}catch(e){f[k]=0;return}
  ponFotos()}
function ponFotos(){const c=$('grande');if(!c)return;const f=fotos[cual],u=[f.g,f.p].find(x=>typeof x==='string');
  let i=c.querySelector('img');if(u){if(!i){i=el('img');c.prepend(i)}if(i.src!==u)i.src=u;i.alt=alt(cual)}else if(i)i.remove();
  if(fotos.length>1)c.querySelector('.n').textContent=`${cual+1} / ${fotos.length}`;
  document.querySelectorAll('.tira button').forEach((b,n)=>{const p=[fotos[n].p,fotos[n].g].find(x=>typeof x==='string');if(p&&!b.firstChild){const g=el('img');g.src=p;g.alt='';b.append(g)}if(n===cual)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
const alt=i=>tx(`Foto ${i+1} de ${fotos.length}`,`Foto ${i+1} de ${fotos.length}`,`Photo ${i+1} of ${fotos.length}`);
function elige(i){cual=i;ponFotos();foto(i,'g');$('di').textContent=alt(i)}

// ---------- El anuncio ----------
const fila=(k,v,c)=>v==null||v===''?null:el('div',c,el('dt','',k),el('dd','',v));
function cuenta(){const p=L.price_eur,g=L.guarantee_months>0?L.guarantee_months*p:0,h=L.agency_fee_eur>0?L.agency_fee_eur:0,mas=L.guarantee_months>=4;
  const f=[fila(tx('El primer mes','El primer mes','First month'),eur(p)),L.deposit_eur!=null&&fila(tx('Fianza','Fiança','Deposit'),eur(L.deposit_eur)),
    g&&fila(tx(`Garantía adicional (${mas?'4 meses o más':meses(L.guarantee_months)})`,`Garantia addicional (${mas?'4 mesos o més':meses(L.guarantee_months)})`,`Additional guarantee (${mas?'4 months or more':meses(L.guarantee_months)})`),(mas?tx('desde ','des de ','from '):'')+eur(g)),h&&fila(tx('Honorarios de agencia','Honoraris d’agència','Agency fees'),eur(h)),
    L.deposit_eur!=null&&fila(tx('Total para entrar','Total per entrar','Total to move in'),(mas?tx('desde ','des de ','from '):'')+eur(p+L.deposit_eur+g+h),'tot')].filter(Boolean);
  return[el('h2','',tx('Para entrar','Per entrar','To move in')),el('dl','',f),L.deposit_eur==null&&el('p','nota',tx('El anuncio no dice la fianza: pregunta cuánto es.','L’anunci no diu la fiança: pregunta quina és.','The listing doesn’t state the deposit: ask how much it is.'))]}
function cuando(){const hoy=new Date(),h=[hoy.getFullYear(),String(hoy.getMonth()+1).padStart(2,'0'),String(hoy.getDate()).padStart(2,'0')].join('-'),d=/^\d{4}-\d\d-\d\d$/.test(L.available_from||'')?L.available_from:'';
  const con={vivienda:['Vivienda habitual','Habitatge habitual','Main home'],temporada:['De temporada','De temporada','Fixed-term (seasonal)'],habitacion:['Alquiler de habitación','Lloguer d’habitació','Room rental'],ninguno:['Sin contrato','Sense contracte','No contract']}[L.contract_type],mot={estudios:['por estudios','per estudis','for studies'],trabajo:['por trabajo','per feina','for work'],otra:['por otra razón','per una altra raó','for another reason']}[L.season_reason];
  const f=[fila(tx('Libre','Lliure','Available'),d?d<=h?tx('Ya','Ja','Now'):tx('Desde el ',/^1?1 /.test(dia(d))?'Des de l’':'Des del ','From ')+dia(d):null),fila(tx('Estancia mínima','Estada mínima','Minimum stay'),L.min_stay_months?meses(L.min_stay_months):null),fila(tx('Estancia máxima','Estada màxima','Maximum stay'),L.max_stay_months?meses(L.max_stay_months):null),
    fila(tx('Contrato','Contracte','Contract'),con?tx(...con)+(L.contract_type==='temporada'&&mot?', '+tx(...mot):''):null),fila(tx('Empadronarse','Empadronar-se','Padrón registration'),L.registration_allowed==null?null:L.registration_allowed?tx('Se puede','Es pot','Allowed'):tx('No se puede','No es pot','Not allowed'))].filter(Boolean);
  return f.length?[el('h2','',tx('Cuándo y cómo','Quan i com','When and how')),el('dl','',f)]:[]}
function como(){const x=[],s=(v,a,b)=>{if(typeof v==='boolean'){const t=v?a:b;if(t)x.push(t)}},hab=L.kind!=='piso',n=L.rooms,b=L.bathrooms_shower;
  if(L.size_m2>0)x.push(L.size_m2+' m²');if(n>0)x.push(n===1?tx('Piso de 1 habitación','Pis d’1 habitació','One-bedroom flat'):tx(`Piso de ${n} habitaciones`,`Pis de ${n} habitacions`,`Flat with ${n} rooms`));
  if(b>0)x.push(b===1?tx('1 baño','1 bany','1 bathroom'):tx(`${b} baños`,`${b} banys`,`${b} bathrooms`));if(hab)s(L.private_bathroom,tx('Baño propio','Bany propi','Private bathroom'),tx('Baño compartido','Bany compartit','Shared bathroom'));
  const am={si:['Con muebles','Amb mobles','Furnished'],parcial:['Con algunos muebles','Amb alguns mobles','Partly furnished'],no:['Sin muebles','Sense mobles','Unfurnished']}[L.furnished];if(am)x.push(tx(...am));
  s(L.elevator,tx('Ascensor','Ascensor','Lift'),tx('Sin ascensor','Sense ascensor','No lift'));s(L.step_free,tx('Acceso sin escalones','Accés sense esglaons','Step-free access'),tx('Escalones en el acceso','Esglaons a l’accés','Steps at the entrance'));s(L.remote_work_ok,tx('Apto para teletrabajar','Apte per teletreballar','Good for working from home'),'');
  s(L.no_smoking,tx('No se fuma dentro','No es fuma a dins','No smoking inside'),tx('Se puede fumar','Es pot fumar','Smoking allowed'));s(L.pets_allowed,tx('Admite mascotas','Admet mascotes','Pets allowed'),tx('No admite mascotas','No admet mascotes','No pets'));s(L.couples_allowed,tx('Admite parejas','Admet parelles','Couples allowed'),tx('No admite parejas','No admet parelles','No couples'));
  const inv={libre:['Se pueden traer invitados','S’hi poden portar convidats','Guests allowed'],avisando:['Invitados, avisando antes','Convidats, avisant abans','Guests, if you say so first'],no:['Sin invitados','Sense convidats','No guests']}[L.guests_policy];if(inv)x.push(tx(...inv));
  return x.length?[el('h2','',tx('Cómo es y sus normas','Com és i les normes','What it’s like and house rules')),el('ul','',x.map(t=>el('li','',t)))]:[]}
function legal(){const c=L.energy_cert,x=[L.habitability_cert?tx('Tiene cédula de habitabilidad.','Té cèdula d’habitabilitat.','It has the cédula de habitabilidad (habitability certificate).'):tx('No consta la cédula de habitabilidad: pídela antes de firmar.','No consta la cèdula d’habitabilitat: demana-la abans de signar.','There’s no mention of the cédula de habitabilidad (habitability certificate): ask for it before signing.'),
    /^[A-G]$/.test(c||'')?tx(`Certificado energético con la letra ${c}.`,`Certificat energètic amb la lletra ${c}.`,`Energy certificate rated ${c}.`):c==='tramite'?tx('El certificado energético está en trámite.','El certificat energètic està en tràmit.','The energy certificate is being processed.'):c==='exento'?tx('Está exento del certificado energético.','Està exempt del certificat energètic.','It’s exempt from the energy certificate.'):tx('No consta el certificado energético.','No consta el certificat energètic.','There’s no mention of the energy certificate.')];
  if(L.price_cap_eur>0)x.push((L.price_cap_source==='ultima_renta'?tx('Renta del último contrato: ','Renda de l’últim contracte: ','Rent in the last contract: '):tx('Precio máximo según el índice oficial: ','Preu màxim segons l’índex oficial: ','Maximum rent under the official index: '))+eur(L.price_cap_eur)+'.');
  if(L.large_holder===true)x.push(tx('Lo alquila un gran tenedor.','El lloga un gran tenidor.','It’s rented out by a large holder (gran tenedor).'));if(L.large_holder===false)x.push(tx('No lo alquila un gran tenedor.','No el lloga un gran tenidor.','The landlord isn’t a large landlord.'));
  return[el('h2','',tx('Datos legales','Dades legals','Legal details')),el('p','',x.join(' ')),el('p','nota',tx('Lo dice quien anuncia. Pisalia no lo ha comprobado.','Ho diu qui anuncia. Pisalia no ho ha comprovat.','This is what the advertiser says. Pisalia hasn’t checked it.'))]}

// ---------- El botón ----------
// En Android, «intent:» abre Pisalia si está instalada (con el enlace) y, si no, Google Play. Tocar un enlace de esta misma web no la abriría
const listo=()=>ANDROID&&/^https:\/\/play\.google\.com\//.test(TIENDA);
function boton(corto){if(!listo())return el('div','btn off',tx('Muy pronto en Google Play','Molt aviat a Google Play','Coming soon to Google Play'));
  const a=el('a','btn',corto?tx('Verla en Pisalia','Mostra-la a Pisalia','See it on Pisalia'):tx('Quiero verla en Pisalia','La vull veure a Pisalia','See it on Pisalia'));a.href=`intent://pisalia.app/a/#${codigo()}#Intent;scheme=https;package=app.pisalia;S.browser_fallback_url=${encodeURIComponent(TIENDA)};end`;return a}
function accion(){const t=listo()?tx('Si no tienes la app, te llevamos a Google Play. Cuando la tengas, vuelve a tocar el enlace y se abrirá aquí mismo.','Si no tens l’app, et portem a Google Play. Quan la tinguis, torna a tocar l’enllaç i s’obrirà aquí mateix.','If you don’t have the app, we’ll take you to Google Play. Once you’ve got it, tap the link again and it’ll open right here.'):IOS?tx('De momento, Pisalia es para móviles Android. En iPhone puedes ver el anuncio aquí.','De moment, Pisalia és per a mòbils Android. A l’iPhone pots veure l’anunci aquí.','For now, Pisalia is for Android phones. On iPhone you can see the listing here.')
    :tx('En la app podrás escribir a quien lo anuncia, pedir una visita y ver con quién vivirías. Guarda este enlace.','A l’app podràs escriure a qui l’anuncia, demanar una visita i veure amb qui viuries. Guarda aquest enllaç.','In the app you’ll be able to write to the advertiser, ask for a viewing and see who you’d live with. Keep this link.');
  return el('div','caja',!listo()&&TIENDA?null:boton(),el('p','nota',t))}
const ojo=()=>el('p','ojo',el('b','',tx('No pagues nada antes de verla.','No paguis res abans de veure-la.','Don’t pay anything before you’ve seen it.')),tx('Ni reserva, ni fianza, ni envío de llaves: es la estafa más común.','Ni reserva, ni fiança, ni enviament de claus: és l’estafa més comuna.','No booking fee, no deposit, no posting of keys: it’s the most common scam.'));
function abajo(){const f=el('footer'),a=(t,u)=>{const x=el('a','',t);x.href=u;return x};
  const as=tx('Aviso sobre un anuncio compartido','Avís sobre un anunci compartit','Report about a shared listing'),cu=tx('Qué pasa con este anuncio: ','Què passa amb aquest anunci: ','What’s wrong with this listing: ')+'\n\nhttps://pisalia.app/a/#'+codigo();
  f.append(el('p','nota',tx('Aquí no se ve quién lo anuncia ni la dirección. No usamos cookies ni apuntamos quién abre esta página.','Aquí no es veu qui l’anuncia ni l’adreça. No fem servir galetes ni apuntem qui obre aquesta pàgina.','You can’t see who posted it or the address here. We don’t use cookies or note down who opens this page.')));
  if(est==='ok')f.append(a(tx('Avisar de un problema','Avisa d’un problema','Report a problem'),`mailto:info@pisalia.app?subject=${encodeURIComponent(as)}&body=${encodeURIComponent(cu)}`));
  f.append(a(tx('¿Es una estafa?','És una estafa?','Is it a scam?'),'../'+tx('estafa.html','estafa-cat.html','scam-check.html')),a(tx('Privacidad','Privadesa','Privacy'),'../'+tx('privacidad.html','privacitat.html','privacy.html')));return f}

function pinta(){
  document.documentElement.lang=lang;$('inicio').href='../'+tx('index.html','inici.html','home.html');$('idiomas').setAttribute('aria-label',tx('Idioma','Idioma','Language'));
  document.querySelectorAll('#idiomas button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.l===lang)));
  if(est==='carga')return;m.removeAttribute('aria-busy');document.body.classList.toggle('solo',est!=='ok');pie.hidden=true;pie.replaceChildren();
  if(est!=='ok'){const T={nada:[tx('Este anuncio ya no está disponible','Aquest anunci ja no està disponible','This listing is no longer available'),tx('Puede que ya esté alquilado o que hayan quitado el enlace. Si te lo ha pasado alguien, pregúntale.','Potser ja està llogat o han tret l’enllaç. Si te l’ha passat algú, pregunta-li.','It may have been let, or the link may have been removed. If someone sent it to you, ask them.')],
      error:[navigator.onLine===false?tx('Sin conexión','Sense connexió','No connection'):tx('No hemos podido abrir el anuncio','No hem pogut obrir l’anunci','We couldn’t open the listing'),tx('Mira si tienes internet y vuelve a probar.','Mira si tens internet i torna-ho a provar.','Check your internet connection and try again.')],
      pronto:[tx('Aquí podrás ver anuncios compartidos','Aquí podràs veure anuncis compartits','You’ll be able to see shared listings here'),tx('Pisalia todavía está en pruebas y los enlaces de anuncios aún no funcionan.','Pisalia encara està en proves i els enllaços d’anuncis encara no funcionen.','Pisalia is still being tested and listing links don’t work yet.')]}[est];
    let b;if(est==='error'){b=el('button','btn',tx('Reintentar','Torna-ho a provar','Try again'));b.type='button';b.onclick=()=>{b.setAttribute('aria-busy','true');b.textContent=tx('Abriendo…','S’està obrint…','Opening…');carga()}}
    else{b=el('a','btn',tx('Conocer Pisalia','Coneix Pisalia','Get to know Pisalia'));b.href=$('inicio').href}
    document.title=T[0]+' | Pisalia';m.replaceChildren(el('div','hoja',el('h1','',T[0]),el('p','sitio',T[1]),b,est==='pronto'?null:abajo()));$('di').textContent=T[0];return}
  document.title=L.title+' | Pisalia';
  const g=el('div','foto'+(fotos.length?'':' sin')),h=el('div','hoja');
  if(fotos.length){g.id='grande';if(fotos.length>1)g.append(el('span','n'));
    if(fotos.length>1){const t=el('div','tira');t.setAttribute('role','group');t.setAttribute('aria-label',tx('Fotos','Fotos','Photos'));fotos.forEach((f,i)=>{const b=el('button');b.type='button';b.setAttribute('aria-label',alt(i));b.onclick=()=>elige(i);t.append(b)});h.append(t)}}
  else g.append(el('p','',L.photos_off?tx('Hoy ya se ha abierto muchas veces y no podemos enseñar más fotos. Vuelve mañana o míralas en la app.','Avui ja s’ha obert moltes vegades i no podem ensenyar més fotos. Torna demà o mira-les a l’app.','It’s been opened a lot today, so we can’t show any more photos. Come back tomorrow or see them in the app.'):tx('Este anuncio no tiene fotos.','Aquest anunci no té fotos.','This listing has no photos.')));
  const piso=L.kind==='piso',pre=el('p','precio',el('b','',eur(L.price_eur)),' ',tx('al mes','al mes','a month')+(piso?tx(' el piso entero',' el pis sencer',' for the whole flat'):'')+(L.bills_included?tx(', gastos incluidos',', despeses incloses',', bills included'):L.bills_eur!=null?tx(`, más unos ${eur(L.bills_eur)} de gastos`,`, més uns ${eur(L.bills_eur)} de despeses`,`, plus about ${eur(L.bills_eur)} in bills`):tx(', más gastos',', més despeses',', plus bills')));
  h.append(el('h1','',L.title),el('p','sitio',(piso?tx('Piso entero en ','Pis sencer a ','Whole flat in '):tx('Habitación en ','Habitació a ','Room in '))+L.municipality+(L.neighborhood?', '+L.neighborhood:'')),pre,ojo(),...[...cuenta(),...cuando(),...como()].filter(Boolean));
  if(String(L.description||'').trim())h.append(el('h2','',piso?tx('El piso','El pis','The flat'):tx('La habitación','L’habitació','The room')),el('p','desc',String(L.description).trim()));
  h.append(...legal(),accion(),ojo(),abajo());m.replaceChildren(g,h);if(fotos.length)ponFotos();
  if(listo()){pie.append(el('div','in',el('p','',el('b','',eur(L.price_eur)),tx('al mes','al mes','a month')),boton(true)));pie.hidden=false}
}
$('idiomas').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.l===lang)return;lang=b.dataset.l;const y=scrollY;pinta();scrollTo(0,y)});
addEventListener('hashchange',carga);addEventListener('online',()=>{if(est==='error')carga()});
pinta();carga();
})();
