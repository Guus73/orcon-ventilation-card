// Orcon Ventilation Card 6.0.0 | MIT
const defaults={"animation": {"enabled": true, "speed_factor": 1, "min_duration": 0.25, "max_duration": 3, "line_width": 5, "opacity": 0.8, "dash_length": 18, "dash_gap": 34}, "labels": {"font_size": 14, "border_radius": 12, "background": "#102035", "color": "#ffffff"}, "bypass": {"enabled": true}, "temperature_colors": [{"temperature": 0, "color": "#0066FF"}, {"temperature": 5, "color": "#0099FF"}, {"temperature": 10, "color": "#00CCFF"}, {"temperature": 15, "color": "#00DDBB"}, {"temperature": 20, "color": "#FFCC00"}, {"temperature": 25, "color": "#FF8800"}, {"temperature": 30, "color": "#FF2222"}]};
const nl=(c,h)=>(c.language && c.language!=='auto'?c.language:h?.language||'en').startsWith('nl');
const english={RV:'RH',Stand:'Mode',Regeling:'Control',Resttijd:'Time left',Vraag:'Demand',Rendement:'Efficiency',Binnen:'Indoor',Buiten:'Outdoor',Toevoer:'Supply',Afvoer:'Exhaust'};
const units=h=>[...new Set(Object.keys(h?.states||{}).map(id=>id.match(/^sensor\.fan_(.+)_(?:indoor_temperature|supply_flow|outdoor_temperature|exhaust_flow)$/)?.[1]).filter(Boolean))].sort();
function configure(raw,h){
 const ids=raw.device_id?[]:units(h);
 const unit=raw.device_id || (ids.length===1?ids[0]:'');
 const c={...defaults,...raw,entities:{...raw.entities}};
 for(const k of ['labels','animation','bypass'])c[k]={...defaults[k],...raw[k]};
 for(const [key] of layout){
  if(unit && !(key in c.entities) && !['es_ventilatie_vermogen','air_quality_monitor_voc','orcon_optiair_efficiency','ventilatie_reden'].includes(key)){
   const id=(key==='bypass_position'?'binary_sensor':'sensor')+'.fan_'+unit+'_'+key;
   if(h?.states[id])c.entities[key]=id;
  }
 }
 c.dutch=nl(raw,h);
 return c;
}
class OrconEditor extends HTMLElement {
 setConfig(c){this.c=c;this.draw()}
 set hass(h){this.h=h;this.draw()}
 draw(){
  if(!this.h||!this.c)return;
  const c=this.c, ids=units(this.h), lang=nl(c,this.h);
  const sig=JSON.stringify([c,ids,lang]);
  if(sig===this.sig)return;
  this.sig=sig;
  const root=this.shadowRoot||this.attachShadow({mode:'open'});
  const expanded=root.querySelector('details')?.open;
  root.innerHTML='<style>label{display:grid;grid-template-columns:42% 58%;align-items:center;margin:8px 0}input,select{min-width:0;padding:9px;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color,#aaa);border-radius:8px}summary{cursor:pointer;padding:12px 0}</style>';
  const list=document.createElement('datalist');list.id='sensors';
  for(const id of Object.keys(this.h.states))if(/^(sensor|binary_sensor|input_text)\./.test(id))list.append(new Option(id,id));
  root.append(list);
  function field(parent,path,title,value,options,placeholder=''){
   const label=document.createElement('label');label.textContent=title;
   const input=document.createElement(options?'select':'input');
   if(options)for(const [v,t] of options)input.add(new Option(t,v));
   input.value=value??'';input.name=path;input.placeholder=placeholder;
   if(path.startsWith('entities.'))input.setAttribute('list','sensors');
   input.onchange=()=>{
    const [key,sub]=path.split('.');
    const next={...c}, target=sub?(next[key]={...c[key]}):next;
    let v=input.value.trim();
    if(!v)delete target[sub||key];
    else{
     if(['animation.speed_factor','labels.font_size'].includes(path)){
      if(!(Number(v)>0 && Number.isFinite(Number(v)))){input.value=value;return}
      v=Number(v);
     }
     if(path==='animation.enabled')v=v==='true';
     target[sub||key]=v;
    }
    this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:next},bubbles:true,composed:true}));
   };
   label.append(input);parent.append(label);
  }
  field.call(this,root,'device_id','Unit',c.device_id,[['','Auto'],...[...new Set([...ids,c.device_id].filter(Boolean))].map(id=>[id,id])]);
  const add=field.bind(this,root);
  add('language',lang?'Taal':'Language',c.language||'auto',[['auto','Auto'],['nl','Nederlands'],['en','English']]);
  add('animation.enabled',lang?'Animatie':'Animation',String(c.animation?.enabled??true),[['true',lang?'Aan':'On'],['false',lang?'Uit':'Off']]);
  add('animation.speed_factor',lang?'Snelheid':'Speed',c.animation?.speed_factor??1);
  add('labels.font_size',lang?'Tekstgrootte':'Text size',c.labels?.font_size??14);
  for(const k of ['light','dark'])add('background.'+k,lang?(k==='light'?'Licht':'Donker'):k,c.background?.[k]||'',null,'#192f43');
  add('image',lang?'Foto (URL)':'Image URL',typeof c.image==='string'?c.image:'');
  const box=document.createElement('details');box.open=!!expanded;
  box.innerHTML='<summary>'+(lang?'Sensoren':'Sensors')+'</summary>';root.append(box);
  const resolved=configure(c,this.h);
  layout.forEach(([key],i)=>field.call(this,box,'entities.'+key,lang?names[i]:key.replaceAll('_',' '),c.entities?.[key],null,resolved.entities[key]||'Auto'));
 }
}
const names=['Vocht binnen','Temp. binnen','Toevoerventilator','Debiet toevoer','Temp. toevoer','Vocht buiten','Temp. buiten','Afvoerventilator','Debiet afvoer','Temp. afvoer','Stand','Bypassklep','Bypassregeling','Filter','Vermogen','Resttijd','Vraag','Rendement','TVOC'];
const layout = [
 ['indoor_humidity','RV',14,11,26],['indoor_temperature','',14,17,26],
 ['outdoor_humidity','RV',86,11,26],['outdoor_temperature','',86,17,26],
 ['fan_info','Stand',50,4,43],['bypass_position','Bypass',50,10,43],
 ['bypass_mode','Regeling',50,16,43],['filter_remaining','Filter',50,22,43],
 ['es_ventilatie_vermogen','',50,28,38],
 ['supply_fan_speed','Fan',14,45,27],['supply_flow','',14,52,27],
 ['exhaust_fan_speed','Fan',86,45,27],['exhaust_flow','',86,52,27],
 ['supply_temperature','',14,86,26],['exhaust_temperature','',86,86,26],
 ['remaining_time','Resttijd',50,82,42],['ventilatie_reden','Vraag',50,90,74],
 ['orcon_optiair_efficiency','Rendement',30,96,44],['air_quality_monitor_voc','TVOC',72,96,38]
];
function paint(scale,t) {
 if(!Number.isFinite(t)) return '#9baab8';
 const i=scale.findIndex(p=>p.temperature>=t);
 if(i<=0) return scale[i===0?0:scale.length-1].color;
 const a=scale[i-1], b=scale[i], f=(t-a.temperature)/(b.temperature-a.temperature);
 const rgb=p=>p.color.slice(1).match(/../g).map(x=>parseInt(x,16));
 return 'rgb('+rgb(a).map((v,j)=>Math.round(v+(rgb(b)[j]-v)*f)).join(',')+')';
}
class OrconCard extends HTMLElement {
 getCardSize(){return 8}
 static getConfigElement(){return document.createElement('orcon-ventilation-editor')}
 static getStubConfig(){return {}}
 setConfig(raw){
  this.raw=raw;
  const c=configure(raw,this.h);
  this.signature=JSON.stringify([c.entities,c.dutch]);
  if(!c.entities || !c.temperature_colors?.length) throw Error('Vul entities en temperature_colors in.');
  this.c=c;
  this.scale=[...c.temperature_colors].sort((a,b)=>a.temperature-b.temperature);
  if(this.scale.some(p=>!Number.isFinite(p.temperature)||!/^#[0-9a-f]{6}$/i.test(p.color))) throw Error('Gebruik temperaturen als getal en kleuren als "#RRGGBB".');
  const root=this.shadowRoot||this.attachShadow({mode:'open'});
  root.innerHTML=`<style>
   :host,ha-card{display:block;overflow:hidden}
   .scene{position:relative;container-type:inline-size;aspect-ratio:1}
   img,svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
   img{object-fit:contain}
   .pipe{fill:none;stroke-width:var(--line);stroke-linecap:round;stroke-linejoin:round;
    stroke-dasharray:var(--dash);opacity:var(--alpha);animation:flow var(--time,1s) linear infinite}
   @keyframes flow{to{stroke-dashoffset:var(--distance)}}
   .static .pipe{animation:none}
   @media(prefers-reduced-motion:reduce){.pipe{animation:none}}
   button,b{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    padding:.55cqw 1.65cqw;background:var(--bg);color:var(--ink);border:0;border-radius:var(--radius);
    box-shadow:0 1px 5px #0004;font:600 min(var(--size),3.35cqw)/1.22 system-ui;cursor:pointer}
   b{color:#a7e6ff;font-size:2.9cqw;cursor:default}
   button:hover{outline:2px solid #86ddff}
   .temp{box-shadow:inset 4px 0 var(--temp),0 1px 4px #0005}
   .error{position:absolute;top:33%;left:30%;width:40%;text-align:center;color:white;font:3cqw system-ui}
  </style><ha-card><div class="scene"><svg class="diagram" viewBox="0 0 1024 1024" fill="none" stroke="#587087" stroke-width="6">
 <path fill="#14273b" d="M288 213H736L919 396V628L736 811H288L105 628V396Z"/>
 <path stroke="#344e68" stroke-width="84" d="M144 237L327 420M880 237L697 420M144 787L327 604M880 787L697 604"/>
 <path stroke="#73899c" fill="#263e53" d="M435 350H589L663 492L589 634H435L361 492Z"/>
 <path stroke="#456079" stroke-width="5" d="M462 373V611M487 373V611M512 373V611M537 373V611M562 373V611"/>
 <circle cx="266" cy="588" r="95"/><circle cx="758" cy="588" r="95"/>
 <circle cx="266" cy="588" r="33"/><circle cx="758" cy="588" r="33"/>
 </svg><img alt=""><svg id="supply" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">

<defs>
  <linearGradient id="grad_b223981e-b1dd-49a7-b988-201d6b221208" gradientUnits="userSpaceOnUse" x1="867" y1="201" x2="341" y2="522">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_52433cb5-b747-47ea-a2ba-1402103b379f" gradientUnits="userSpaceOnUse" x1="923" y1="251" x2="355" y2="595">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_4b867423-0981-4589-90f3-afc55fe4d824" gradientUnits="userSpaceOnUse" x1="873" y1="207" x2="342" y2="529">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_c05187be-5d87-4975-978c-ca7b4c8f85da" gradientUnits="userSpaceOnUse" x1="878" y1="211" x2="344" y2="537">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_bb1d9e7f-9432-4793-b4d9-b045c5f43a8e" gradientUnits="userSpaceOnUse" x1="884" y1="216" x2="345" y2="544">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_0401b3b6-36ce-439b-8c23-c8539773b46c" gradientUnits="userSpaceOnUse" x1="889" y1="221" x2="347" y2="551">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_a133da5a-8811-4038-b761-f587f9a02cb1" gradientUnits="userSpaceOnUse" x1="895" y1="226" x2="348" y2="559">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_c4f79b31-97e9-4e3f-bc45-425dc2802632" gradientUnits="userSpaceOnUse" x1="901" y1="231" x2="349" y2="566">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_46f4704e-782c-4822-a67f-c733c2b6caf4" gradientUnits="userSpaceOnUse" x1="906" y1="236" x2="351" y2="573">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_57cdd51f-0c49-43ce-ba09-082d14b2816d" gradientUnits="userSpaceOnUse" x1="912" y1="241" x2="352" y2="580">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
  <linearGradient id="grad_d69a289b-1b3a-4c7b-97f1-decc0e730b86" gradientUnits="userSpaceOnUse" x1="917" y1="246" x2="354" y2="588">
    <stop offset="55%" stop-color="#00A1D8" />
    <stop offset="65%" stop-color="#F59E0B" />
    <stop offset="80%" stop-color="#EF4444" />
  </linearGradient>
</defs>
  <path class="pipe" d="M867 201 L814 254 L765 286 L721 310 L677 331 L623 356 L564 367 L510 365 L455 369 L425 407 L408 448 L389 484 L367 508 L341 522" stroke="url(#grad_b223981e-b1dd-49a7-b988-201d6b221208)" />
  <path class="pipe" d="M923 251 L857 320 L814 357 L770 386 L707 414 L648 448 L621 487 L605 524 L582 565 L549 591 L503 592 L457 594 L396 594 L355 595" stroke="url(#grad_52433cb5-b747-47ea-a2ba-1402103b379f)" />
  <path class="pipe" d="M873 207 L818 261 L770 293 L726 318 L680 339 L626 365 L570 379 L520 381 L468 389 L437 425 L418 462 L396 495 L370 517 L342 529" stroke="url(#grad_4b867423-0981-4589-90f3-afc55fe4d824)" />
  <path class="pipe" d="M878 211 L823 267 L775 300 L731 325 L683 348 L628 374 L575 391 L529 397 L480 408 L450 444 L427 477 L403 506 L373 525 L344 537" stroke="url(#grad_c05187be-5d87-4975-978c-ca7b4c8f85da)" />
  <path class="pipe" d="M884 216 L827 274 L780 307 L736 333 L686 356 L631 384 L581 403 L539 413 L493 428 L462 462 L437 491 L409 517 L376 534 L345 544" stroke="url(#grad_bb1d9e7f-9432-4793-b4d9-b045c5f43a8e)" />
  <path class="pipe" d="M889 221 L831 280 L785 314 L741 340 L689 364 L633 393 L587 415 L548 429 L506 447 L475 481 L446 506 L416 528 L379 542 L347 551" stroke="url(#grad_0401b3b6-36ce-439b-8c23-c8539773b46c)" />
  <path class="pipe" d="M895 226 L836 287 L790 322 L746 348 L692 373 L636 402 L593 427 L558 445 L519 467 L487 499 L456 520 L423 539 L382 551 L348 559" stroke="url(#grad_a133da5a-8811-4038-b761-f587f9a02cb1)" />
  <path class="pipe" d="M901 231 L840 294 L794 329 L750 356 L695 381 L638 411 L598 439 L567 460 L531 487 L499 517 L465 534 L430 550 L384 560 L349 566" stroke="url(#grad_c4f79b31-97e9-4e3f-bc45-425dc2802632)" />
  <path class="pipe" d="M906 236 L844 300 L799 336 L755 363 L698 389 L641 420 L604 451 L577 476 L544 506 L512 536 L475 549 L437 561 L387 568 L351 573" stroke="url(#grad_46f4704e-782c-4822-a67f-c733c2b6caf4)" />
  <path class="pipe" d="M912 241 L848 307 L804 343 L760 371 L701 397 L643 430 L610 463 L586 492 L557 526 L524 554 L484 563 L443 572 L390 577 L352 580" stroke="url(#grad_57cdd51f-0c49-43ce-ba09-082d14b2816d)" />
  <path class="pipe" d="M917 246 L853 313 L809 350 L765 378 L704 406 L646 439 L615 475 L596 508 L569 545 L537 573 L494 578 L450 583 L393 585 L354 588" stroke="url(#grad_d69a289b-1b3a-4c7b-97f1-decc0e730b86)" />
</svg><svg id="exhaust" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">

<defs>
  <linearGradient id="grad_ac7e0e5a-2cbf-43b8-afb8-63ec452fb5ad" gradientUnits="userSpaceOnUse" x1="159" y1="201" x2="759" y2="511">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_af8886ec-fdb3-4b2f-9e95-cffe12a0052a" gradientUnits="userSpaceOnUse" x1="110" y1="258" x2="770" y2="584">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_97d51829-5b9f-4feb-b5f8-02e4f0bbb1f5" gradientUnits="userSpaceOnUse" x1="154" y1="207" x2="775.89" y2="516.34">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_5c04424d-beea-4365-a36a-f977d2658895" gradientUnits="userSpaceOnUse" x1="149" y1="212" x2="777" y2="524">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_3f5da12b-80e2-48aa-a363-7319c6a6bab2" gradientUnits="userSpaceOnUse" x1="145" y1="218" x2="790" y2="532">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_6f624dbb-2342-47ff-89b8-7c70b5778f3f" gradientUnits="userSpaceOnUse" x1="140" y1="224" x2="789" y2="538">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_57d682a6-7a17-4029-8002-6d6980cea6dd" gradientUnits="userSpaceOnUse" x1="135" y1="230" x2="789" y2="543">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_d52483ea-defd-4d47-92d4-d6bd8e5a5993" gradientUnits="userSpaceOnUse" x1="130" y1="235" x2="785" y2="554">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_312f57fc-85c7-47da-b2a1-1ac3c739219b" gradientUnits="userSpaceOnUse" x1="125" y1="241" x2="783" y2="564">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_9b99854b-f731-4ad1-b470-ddcadf453570" gradientUnits="userSpaceOnUse" x1="120" y1="247" x2="781" y2="570">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
  <linearGradient id="grad_b3628522-af70-400c-b634-e5cb48625a56" gradientUnits="userSpaceOnUse" x1="115" y1="253" x2="780.22" y2="575.7">
    <stop offset="40%" stop-color="#EF4444" />
    <stop offset="52%" stop-color="#F59E0B" />
    <stop offset="66%" stop-color="#00A1D8" />
  </linearGradient>
</defs>
  <path class="pipe" d="M159 201 L234 272 L331 315 L393 346 L454 363 L509 364 L564 363 L598 417 L619 466 L644 506 L696 517 L759 511" stroke="url(#grad_ac7e0e5a-2cbf-43b8-afb8-63ec452fb5ad)" />
  <path class="pipe" d="M110 258 L200 346 L306 404 L365 432 L404 498 L428 550 L459 591 L514 592 L564 590 L618 593 L678 595 L770 584" stroke="url(#grad_af8886ec-fdb3-4b2f-9e95-cffe12a0052a)" />
  <path class="pipe" d="M154 207 L230 280 L328 324 L390 355 L449 376 L501 383 L554 386 L590 434 L614 479 L641 515 L694 525 L775.89 516.34" stroke="url(#grad_97d51829-5b9f-4feb-b5f8-02e4f0bbb1f5)" />
  <path class="pipe" d="M149 212 L227 287 L326 333 L387 363 L444 390 L493 401 L543 408 L581 452 L608 491 L638 524 L693 533 L777 524" stroke="url(#grad_5c04424d-beea-4365-a36a-f977d2658895)" />
  <path class="pipe" d="M145 218 L224 294 L323 342 L384 372 L439 403 L485 420 L533 431 L573 469 L603 503 L636 532 L691 541 L790 532" stroke="url(#grad_3f5da12b-80e2-48aa-a363-7319c6a6bab2)" />
  <path class="pipe" d="M140 224 L220 302 L321 351 L382 380 L434 417 L477 438 L522 454 L565 487 L597 516 L633 541 L689 548 L789 538" stroke="url(#grad_6f624dbb-2342-47ff-89b8-7c70b5778f3f)" />
  <path class="pipe" d="M135 230 L217 309 L318 360 L379 389 L429 430 L469 457 L512 477 L556 505 L592 528 L631 550 L687 556 L789 543" stroke="url(#grad_57d682a6-7a17-4029-8002-6d6980cea6dd)" />
  <path class="pipe" d="M130 235 L214 317 L316 368 L376 397 L424 444 L461 476 L501 500 L548 522 L586 540 L628 558 L685 564 L785 554" stroke="url(#grad_d52483ea-defd-4d47-92d4-d6bd8e5a5993)" />
  <path class="pipe" d="M125 241 L210 324 L313 377 L373 406 L419 457 L453 494 L491 522 L539 540 L581 553 L625 567 L684 572 L783 564" stroke="url(#grad_312f57fc-85c7-47da-b2a1-1ac3c739219b)" />
  <path class="pipe" d="M120 247 L207 331 L311 386 L371 415 L414 471 L445 513 L480 545 L531 557 L575 565 L623 576 L682 580 L781 570" stroke="url(#grad_9b99854b-f731-4ad1-b470-ddcadf453570)" />
  <path class="pipe" d="M115 253 L204 339 L308 395 L368 423 L409 484 L436 531 L470 568 L522 575 L570 578 L620 584 L680 588 L780.22 575.7" stroke="url(#grad_b3628522-af70-400c-b634-e5cb48625a56)" />
</svg><svg id="bypass" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">

  <!-- No gradients -->
  <path class="pipe" d="M166.18 207.15 L214.41 256.62 L267.59 296.2 L282.43 333.3 L281.81 384.63 L237.29 609.09 L249.04 647.43 L306.55 698.14 L336.23 712.36 L558.22 709.27 L589.76 690.72 L620.06 640.63 L650.36 580.65 L681.28 544.78 L751.15 511.39" stroke="#EF4444" />
  <path class="pipe" d="M114.23 265.9 L159.99 311.04 L195.24 338.25 L207.61 370.4 L178.54 420.49 L156.9 621.46 L182.25 669.08 L291.71 773.58 L354.16 780.38 L548.95 759.36 L608.93 742.66 L653.45 693.19 L687.46 654.23 L725.8 614.04 L774.65 584.36" stroke="#EF4444" />
  <path class="pipe" d="M159.69 214.49 L207.61 263.42 L258.55 301.46 L273.08 337.94 L268.9 389.11 L227.24 610.64 L240.69 650.14 L304.7 707.57 L338.47 720.86 L557.06 715.53 L592.16 697.21 L624.23 647.2 L655 589.85 L686.85 553.44 L764.14 516.96" stroke="#EF4444" />
  <path class="pipe" d="M153.19 221.84 L200.81 270.23 L249.5 306.71 L263.73 342.58 L255.99 393.6 L217.19 612.18 L232.34 652.84 L302.84 717 L340.71 729.37 L555.9 721.79 L594.55 703.71 L628.41 653.77 L659.64 599.04 L692.41 562.1 L776.51 520.67" stroke="#EF4444" />
  <path class="pipe" d="M146.7 229.18 L194 277.03 L240.46 311.97 L254.37 347.21 L243.08 398.08 L207.14 613.73 L223.99 655.55 L300.99 726.43 L342.95 737.87 L554.74 728.05 L596.95 710.2 L632.58 660.34 L664.27 608.24 L697.97 570.75 L785.16 528.71" stroke="#EF4444" />
  <path class="pipe" d="M140.21 236.52 L187.2 283.83 L231.42 317.23 L245.02 351.85 L230.18 402.56 L197.1 615.28 L215.65 658.26 L299.13 735.86 L345.2 746.37 L553.59 734.32 L599.35 716.69 L636.76 666.91 L668.91 617.44 L703.54 579.41 L787.64 538.6" stroke="#EF4444" />
  <path class="pipe" d="M133.71 243.87 L180.4 290.63 L222.37 322.48 L235.67 356.49 L217.27 407.04 L187.05 616.82 L207.3 660.96 L297.27 745.29 L347.44 754.87 L552.43 740.58 L601.74 723.18 L640.93 673.48 L673.55 626.64 L709.11 588.07 L793.82 547.26" stroke="#EF4444" />
  <path class="pipe" d="M127.22 251.21 L173.6 297.44 L213.33 327.74 L226.32 361.12 L204.36 411.53 L177 618.37 L198.95 663.67 L295.42 754.72 L349.68 763.38 L551.27 746.84 L604.14 729.68 L645.1 680.05 L678.19 635.84 L714.67 596.72 L792.59 558.39" stroke="#EF4444" />
  <path class="pipe" d="M120.72 258.56 L166.79 304.24 L204.28 332.99 L216.96 365.76 L191.45 416.01 L166.95 619.91 L190.6 666.37 L293.57 764.15 L351.92 771.88 L550.11 753.1 L606.53 736.17 L649.28 686.62 L682.82 645.03 L720.23 605.38 L791.35 568.28" stroke="#EF4444" />
</svg><svg id="out" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">

  <!-- No gradients -->
  <path class="pipe left" d="M170.51 703.7 L134.02 735.86 L95.06 769.25" stroke="#EF4444" />
  <path class="pipe left" d="M228.01 759.98 L189.06 799.55 L155.05 834.8" stroke="#EF4444" />
  <path class="pipe left" d="M176.26 709.33 L139.52 742.23 L101.06 775.81" stroke="#EF4444" />
  <path class="pipe left" d="M182.01 714.96 L145.03 748.6 L107.06 782.36" stroke="#EF4444" />
  <path class="pipe left" d="M187.76 720.58 L150.53 754.97 L113.06 788.91" stroke="#EF4444" />
  <path class="pipe left" d="M193.51 726.21 L156.04 761.34 L119.06 795.47" stroke="#EF4444" />
  <path class="pipe left" d="M199.26 731.84 L161.54 767.71 L125.06 802.03" stroke="#EF4444" />
  <path class="pipe left" d="M205.01 737.47 L167.04 774.07 L131.05 808.58" stroke="#EF4444" />
  <path class="pipe left" d="M210.76 743.1 L172.55 780.44 L137.05 815.14" stroke="#EF4444" />
  <path class="pipe left" d="M216.51 748.72 L178.05 786.81 L143.05 821.69" stroke="#EF4444" />
  <path class="pipe left" d="M222.26 754.35 L183.56 793.18 L149.05 828.24" stroke="#EF4444" />
  <path class="pipe right" d="M801.86 761.83 L832.16 793.37 L863.08 826.14" stroke="#00A1D8" />
  <path class="pipe right" d="M857.51 708.03 L886.58 734.62 L919.97 758.74" stroke="#00A1D8" />
  <path class="pipe right" d="M807.43 756.45 L837.6 787.5 L868.77 819.4" stroke="#00A1D8" />
  <path class="pipe right" d="M812.99 751.07 L843.04 781.62 L874.46 812.66" stroke="#00A1D8" />
  <path class="pipe right" d="M818.56 745.69 L848.49 775.74 L880.15 805.92" stroke="#00A1D8" />
  <path class="pipe right" d="M824.12 740.31 L853.93 769.87 L885.84 799.18" stroke="#00A1D8" />
  <path class="pipe right" d="M829.69 734.93 L859.37 764 L891.53 792.44" stroke="#00A1D8" />
  <path class="pipe right" d="M835.25 729.55 L864.81 758.12 L897.21 785.7" stroke="#00A1D8" />
  <path class="pipe right" d="M840.82 724.17 L870.25 752.24 L902.9 778.96" stroke="#00A1D8" />
  <path class="pipe right" d="M846.38 718.79 L875.7 746.37 L908.59 772.22" stroke="#00A1D8" />
  <path class="pipe right" d="M851.95 713.41 L881.14 740.5 L914.28 765.48" stroke="#00A1D8" />
</svg>
  <b style="left:14%;top:4%">Binnen</b><b style="left:86%;top:4%">Buiten</b>
  <b style="left:12%;top:80%">Toevoer</b><b style="left:88%;top:80%">Afvoer</b>
  <div class="error"></div></div></ha-card>`;
  if(!c.dutch)root.querySelectorAll('b').forEach(el=>el.textContent=el.textContent.replace(/Binnen|Buiten|Toevoer|Afvoer/g,k=>english[k]));
  const scene=root.querySelector('.scene'), a=c.animation,l=c.labels;
  for(const [k,v] of Object.entries({line:a.line_width,alpha:a.opacity,dash:a.dash_length+' '+a.dash_gap,distance:-(a.dash_length+a.dash_gap),size:l.font_size+'px',radius:l.border_radius+'px',bg:l.background,ink:l.color}))scene.style.setProperty('--'+k,v);
  scene.classList.toggle('static',!a.enabled);
  this.img=scene.querySelector('img');
  this.backgroundKey=null;
  this.requestId=(this.requestId||0)+1;
  this.badges=layout.map(([key,title,x,y,w])=>{
   const el=document.createElement('button');
   el.style.cssText='left:'+x+'%;top:'+y+'%;max-width:'+w+'%';
   if(key.endsWith('_temperature'))el.className='temp';
   el.onclick=()=>this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:c.entities[key]}}));
   scene.append(el);
   return {el,key,title};
  });
  this.last=null;
  if(this.h)this.hass=this.h;
 }
 async loadBackground(h,dark){
  const token=++this.requestId;
  const message=this.shadowRoot.querySelector('.error');
  message.textContent='';
  const diagram=this.shadowRoot.querySelector('.diagram');
  diagram.style.display='';
  this.img.hidden=true;
  const list=dark?[this.c.dark_mode_image,this.c.image]:[this.c.image,this.c.dark_mode_image];
  const tried=new Set();
  const attempt=async url=>{
   if(!url || tried.has(url) || token!==this.requestId)return false;
   tried.add(url);
   const img=new Image();
   img.alt='';
   const loaded=await new Promise(resolve=>{
    img.onload=()=>resolve(true);
    img.onerror=()=>resolve(false);
    img.src=url;
   });
   if(!loaded || token!==this.requestId)return false;
   diagram.style.display='none';
   this.img.replaceWith(img);
   this.img=img;
   return true;
  };
  for(const entry of list){
   if(token!==this.requestId)return;
   let id=entry?.media_content_id||entry;
   if(typeof id!=='string')continue;
   const old=id.match(/^\/api\/image\/serve\/([a-f0-9]+)\/1024x1024$/i);
   if(old)id='media-source://image_upload/'+old[1];
   if(!id.startsWith('media-source://')){
    if(await attempt(id))return;
    continue;
   }
   try{
    const media=await h.callWS({type:'media_source/resolve_media',media_content_id:id});
    if(await attempt(media.url))return;
   }catch{}
   if(id.startsWith('media-source://image_upload/')){
    const base='/api/image/serve/'+encodeURIComponent(id.split('/').pop())+'/';
    for(const size of ['original','1024x1024','256x256']){
     if(await attempt(base+size))return;
    }
   }
  }
  if(token===this.requestId && list.some(Boolean))message.textContent=this.c.dutch?'Foto ontbreekt':'Image unavailable';
 }
 set hass(h){
  this.h=h;
  if(!this.c)return;
  const resolved=configure(this.raw,h);
  if(this.signature!==JSON.stringify([resolved.entities,resolved.dutch]))return this.setConfig(this.raw);
  const c=this.c, a=c.animation, root=this.shadowRoot;
  const dark=h.themes?.darkMode ?? matchMedia('(prefers-color-scheme: dark)').matches;
  if(this.backgroundKey!==dark){
   const bg=c.background;
   const shade=typeof bg==='string'?bg:bg?.[dark?'dark':'light'];
   const card=root.querySelector('ha-card');
   card.style.background='none';
   card.style.backgroundColor=shade && CSS.supports('color',shade)?shade:'#192f43';
   this.backgroundKey=dark;
   this.loadBackground(h,dark);
  }
  const state=k=>h.states[c.entities[k]];
  const refs=this.badges.map(b=>state(b.key));
  if(this.last && refs.every((v,i)=>v===this.last[i]))return;
  this.last=refs;
  const num=k=>state(k)?.state?.trim()?Number(state(k).state):NaN;
  const unit=k=>state(k)?.attributes.unit_of_measurement||'';
  const temp=k=>unit(k)==='°F'?(num(k)-32)*5/9:num(k);
  const color=t=>paint(this.scale,t);
  const valve=c.bypass.enabled && c.entities.bypass_position?state('bypass_position')?.state:'off';
  for(const {el,key,title} of this.badges){
   el.hidden=!c.entities[key];
   const s=state(key);
   const ok=s && !['unknown','unavailable'].includes(s.state);
   let value=ok?(h.formatEntityState?.(s)??s.state+' '+unit(key)):'—';
   if(key==='bypass_position' && ok)value=s.state==='on'?'Open':(c.dutch?'Dicht':'Closed');
   el.textContent=(title?(c.dutch?title:english[title]||title)+' ':'')+value;
   el.title=(s?.attributes.friendly_name||key)+' · '+value;
   if(el.className==='temp')el.style.setProperty('--temp',color(temp(key)));
  }
  if(!c.entities.supply_flow && !c.entities.exhaust_flow)root.querySelector('.error').textContent=c.dutch?'Kies een unit of debietsensor':'Choose a unit or flow sensor';
  for(const side of ['supply','exhaust']){
   const supply=side==='supply', key=side+'_flow';
   const factor={'l/s':3.6,'l/min':.06,'m³/s':3600,'cfm':1.699}[unit(key).toLowerCase()]??1;
   const flow=num(key)*factor;
   const show=flow>0 && Number.isFinite(flow) && ['on','off'].includes(valve);
   const open=valve==='on', start=temp((supply?'outdoor':'indoor')+'_temperature');
   const end=open?start:temp(side+'_temperature');
   const time=Math.max(a.min_duration,Math.min(a.max_duration,100/(flow*a.speed_factor)))+'s';
   const layer=root.getElementById(side);
   layer.style.display=show && (supply||!open)?'':'none';
   layer.style.setProperty('--time',time);
   if(!supply){
    const bypass=root.getElementById('bypass');
    bypass.style.display=show&&open?'':'none';
    bypass.style.setProperty('--time',time);
    bypass.querySelectorAll('path').forEach(p=>p.style.stroke=color(start));
   }
   for(const g of layer.querySelectorAll('linearGradient')){
    const stops=g.querySelectorAll('stop');
    stops.forEach((s,i)=>s.style.stopColor=color(i===0?start:i===stops.length-1?end:(start+end)/2));
   }
   for(const p of root.querySelectorAll('#out .'+(supply?'left':'right'))){
    p.style.display=show?'':'none';
    p.style.stroke=color(end);
    p.style.setProperty('--time',time);
   }
  }
 }
}
if(!customElements.get('orcon-ventilation-editor'))customElements.define('orcon-ventilation-editor',OrconEditor);
if(!customElements.get('orcon-ventilation-card')){
 customElements.define('orcon-ventilation-card',OrconCard);
 (window.customCards??=[]).push({type:'orcon-ventilation-card',name:'Orcon Ventilation Card',description:'Ventilation • Ventilatie',preview:true});
}
