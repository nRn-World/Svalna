import { I, V, UX, N, DD, DEFAULT_HOUSEHOLDS, DEFAULT_NAME_ART, FOOD_PHRASES, PHRASE_NAME_ART, LOCALE, defLang as getLanguage, timeGreeting as greeting } from './modules/i18n.js';
import { DAY, SHELF, PRODUCTS, LOCAL_PHOTOS, RECIPES, RECIPE_ING, INGW, MEAL_DAYS, iso, plus, esc, recipeFor, computeEstimatedDays, stepQuantity, locationGroup } from './modules/data.js';
import { openDB, readState, writeState, resizeImage, canonicalFp, mergeShoppingList, mergeActivity, mergeMeals } from './modules/storage.js';
import { OFF_API, detectBarcode, renderQRCodeSVG, parseOFFDate, recognizeDateFromImage, mapOFFCategory } from './modules/scanner.js';
import { renderStatsView as renderStatsModule } from './modules/stats.js';

(() => {
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const locale = LOCALE;
let suppressCloudSave=false;

let state, filter='all', locationFilter='all', currentDetail=null, pendingPhoto='';
const t=k=>I[state?.settings?.language||'en']?.[k] ?? I.en[k] ?? k;
const shelf = SHELF;
const products = PRODUCTS;
const localPhotos = LOCAL_PHOTOS;
const defLang = getLanguage;
const timeGreeting = greeting;
const householdLabel=()=>{const n=state.household.name||'';return DEFAULT_HOUSEHOLDS.includes(n)?t('ourFridge'):n};
function demoState(pref){const l=defLang(pref||state?.settings?.language||(navigator.language||'en').slice(0,2));const d=DD[l]||DD.en;return {version:1,household:{name:d.house,code:'',cloud:false},settings:{temperature:4,warning:3,language:l,notify:false,theme:'light',onboarded:false},history:[],shopping:[],stats:{log:[]},activity:[],mealPlan:[],deviceId:crypto.randomUUID().slice(0,8),items:[
 {id:crypto.randomUUID(),name:d.items.tomatoes,categoryKey:0,quantity:'4',location:'crisper',added:plus(-5),dateMode:'estimated',produce:'tomato',baseDays:7,expiry:plus(1),art:'tomatoes'},
 {id:crypto.randomUUID(),name:d.items.eggs,categoryKey:2,quantity:'8',location:'middle',added:plus(-8),dateMode:'printed',expiry:plus(9),art:'eggs'},
 {id:crypto.randomUUID(),name:d.items.ketchup,categoryKey:4,quantity:d.qty.bottle,location:'door',added:plus(-20),dateMode:'printed',expiry:plus(42),art:'ketchup'},
 {id:crypto.randomUUID(),name:d.items.milk,categoryKey:2,quantity:d.qty.bottle,location:'door',added:plus(-3),dateMode:'printed',expiry:plus(3),art:'milk'},
 {id:crypto.randomUUID(),name:d.items.broccoli,categoryKey:0,quantity:'1',location:'crisper',added:plus(-6),dateMode:'estimated',produce:'broccoli',baseDays:6,expiry:plus(0),art:'broccoli'},
 {id:crypto.randomUUID(),name:d.items.strawberries,categoryKey:1,quantity:d.qty.box,location:'top',added:plus(-4),dateMode:'estimated',produce:'berries',baseDays:3,expiry:plus(-1),art:'strawberries'},
 {id:crypto.randomUUID(),name:d.items.apples,categoryKey:1,quantity:'4',location:'crisper',added:plus(-6),dateMode:'estimated',produce:'apple',baseDays:28,expiry:plus(22),art:'apples'}]};}
function localName(item){const L=defLang(state.settings.language),d=DD[L]||DD.en;const ok={};Object.values(d.items).forEach(n=>ok[n]=1);FOOD_PHRASES.forEach(p=>p.n&&p.n[L]&&(ok[p.n[L]]=1));if(ok[item.name])return item.name;if(PHRASE_NAME_ART[item.name]){const p=FOOD_PHRASES[PHRASE_NAME_ART[item.name].i];return (p.n&&p.n[L])||d.items[p.art]||item.name}const a=DEFAULT_NAME_ART[item.name];if(a)return d.items[a]||item.name;if(L!=='en'){for(const p of FOOD_PHRASES){if(p.re.test(item.name))return (p.n&&p.n[L])||d.items[p.art]||item.name}}return item.name}
function localizeDemoItems(){const L=defLang(state.settings.language),d=DD[L]||DD.en;const byQty={};Object.keys(DD).forEach(lg=>Object.entries(DD[lg].qty).forEach(([k,v])=>byQty[v]=k));const demoName=new Set(Object.values(DD).flatMap(l=>[...Object.values(l.items),...FOOD_PHRASES.map(p=>p.n&&p.n.en).filter(Boolean)]));let changed=false;state.items.forEach(i=>{if(!demoName.has(i.name))return;const nn=localName(i);if(nn!==i.name){i.name=nn;changed=true}const qk=byQty[i.quantity];if(qk&&d.qty[qk]&&i.quantity!==d.qty[qk]){i.quantity=d.qty[qk];changed=true}});if(state.household&&DEFAULT_HOUSEHOLDS.includes(state.household.name)){state.household.name=d.house;changed=true}return changed}
async function load(){state=await readState();if(!state){state=demoState();await save()}if(!state.settings.language)state.settings.language='en';if(typeof state.settings.notify!=='boolean')state.settings.notify=false;if(!state.settings.theme)state.settings.theme='light';if(state.settings.onboarded===undefined)state.settings.onboarded=true;if(!state.deviceId)state.deviceId=crypto.randomUUID().slice(0,8);if(typeof state.settings.actor!=='string')state.settings.actor='';if(!Array.isArray(state.activity))state.activity=[];if(!Array.isArray(state.mealPlan))state.mealPlan=[];if(localizeDemoItems())await save();if(!state.household)state.household={};if(typeof state.household.cloud!=='boolean')state.household.cloud=false;if(!state.notified)state.notified={};if(!Array.isArray(state.history))state.history=[];if(!Array.isArray(state.shopping))state.shopping=[];if(!state.stats||!Array.isArray(state.stats.log))state.stats={log:[]};if(!Array.isArray(state.dirty))state.dirty=[];if(!state.pendingWrites)state.pendingWrites={};if(!state.dirtyShop)state.dirtyShop={};if(!state.deletedShop)state.deletedShop={};let migrated=false;state.items.forEach(item=>{if(!item.location){item.location=item.categoryKey===0||item.categoryKey===1?'crisper':item.categoryKey===4||item.categoryKey===3?'door':'middle';migrated=true}});if(migrated)await save()}
async function save(){await writeState(state);if(!suppressCloudSave)window.SvalnaCloud?.queueState?.()}
function markDirty(ids){if(!Array.isArray(state.dirty))state.dirty=[];const p=state.pendingWrites||(state.pendingWrites={});ids.forEach(id=>{if(!id)return;if(!state.dirty.includes(id))state.dirty.push(id);const it=state.items.find(x=>x.id===id);p[id]=it?{fp:canonicalFp(it),v:state.docVersion||0}:{del:true,v:state.docVersion||0}})}
function daysLeft(item){if(!item.expiry)return Infinity;const end=new Date(item.expiry+'T12:00:00'), now=new Date();now.setHours(12,0,0,0);return Math.ceil((end-now)/DAY)}
function statusOf(item){if(!item.expiry)return 'unknown';const d=daysLeft(item);return d<=1?'urgent':d<=state.settings.warning?'soon':'fresh'}
function statusLabel(s){return s==='fresh'?t('fresh'):s==='soon'?t('soon'):s==='unknown'?t('noDate'):t('urgent')}
function dayText(item){if(!item.expiry)return t('noDate');const d=daysLeft(item);if(d<0)return `${Math.abs(d)} ${Math.abs(d)===1?t('day'):t('days')} ${t('expired')}`;if(d===0)return t('expiresToday');return `${d} ${d===1?t('day'):t('days')} ${t('left')}`}
function dateText(date){if(!date)return t('noDate');try{return new Intl.DateTimeFormat(locale[state.settings.language],{day:'numeric',month:'short',year:'numeric'}).format(new Date(date+'T12:00:00'))}catch{return String(date||'')}}
function categoryText(item){return t('categories')[item.categoryKey]||item.category||t('categories')[6]}
function locationText(item){const v=V[state.settings.language]||V.en;return v.locations[item.location]||v.locations.middle}
function artHTML(item){if(item.photo)return `<img class="thumb photo" src="${item.photo}" alt="">`;const key=item.art||products[item.produce]||'milk',file=localPhotos[key]||'milk.webp';return `<img class="thumb" src="assets/photos/${file}" alt="">`}
function cardHTML(item,priority=false){const s=statusOf(item),label=`${ux('viewItem')}: ${item.name}`;const content=`${artHTML(item)}<div><span class="status-badge ${s}">${statusLabel(s)}</span><h3>${esc(item.name)}</h3><p class="category">${esc(locationText(item))} · ${esc(categoryText(item))}${item.quantity?' · '+esc(item.quantity):''}</p><p class="date-line"><b>${dayText(item)}</b><br>${item.dateMode==='estimated'?t('estimated'):t('bestBefore')}: ${dateText(item.expiry)}</p></div>`;if(priority)return `<button class="priority-card" data-item="${item.id}" aria-label="${esc(label)}">${artHTML(item)}<div><span class="status-badge ${s}">${statusLabel(s)}</span><h3>${esc(item.name)}</h3><p>${esc(locationText(item))} · ${esc(categoryText(item))}</p></div><span class="priority-days">${dayText(item)}</span></button>`;return `<div class="item-card-wrap"><button class="item-card" data-item="${item.id}" aria-label="${esc(label)}">${content}</button><div class="qty-stepper" role="group" aria-label="${esc(t('quantity'))}"><button type="button" class="qty-btn" data-qty-item="${item.id}" data-qty-step="-1" aria-label="${esc(t('qtyLess'))}"><svg><use href="#i-minus"/></svg></button><button type="button" class="qty-btn" data-qty-item="${item.id}" data-qty-step="+1" aria-label="${esc(t('qtyMore'))}"><svg><use href="#i-plus"/></svg></button></div></div>`}
function updateBadge(){try{const n=state.items.filter(x=>x.expiry&&daysLeft(x)<=0).length;if(navigator.setAppBadge){if(n>0)navigator.setAppBadge(n);else if(navigator.clearAppBadge)navigator.clearAppBadge()}}catch{}}
function renderStats(){const log=state.stats?.log||[],cut=Date.now()-7*DAY;let used=0,wasted=0;log.forEach(x=>{if(Date.parse(x.d+'T12:00:00')>=cut)x.kind==='used'?used++:wasted++});txt('#statsUsed',used);txt('#statsWasted',wasted);txt('#statsUsedLabel',t('statsUsed'));txt('#statsWastedLabel',t('statsWasted'))}
function renderIdeas(){const lang=state.settings.language;const pick=[...state.items].filter(x=>x.expiry&&daysLeft(x)<=state.settings.warning).sort((a,b)=>daysLeft(a)-daysLeft(b)).slice(0,3);const seen=new Set(),box=$('#ideasTags');if(!box)return;const ideas=pick.map(x=>{const r=recipeFor(x);if(!r||seen.has(r))return null;seen.add(r);return `${x.name} → ${r.n[lang]||r.n.en}`}).filter(Boolean);box.innerHTML=ideas.length?ideas.map(i=>`<span class="idea-tag">${esc(i)}</span>`).join(''):`<p class="ideas-empty">${esc(t('ideasEmpty'))}</p>`}
function renderRecent(){const panel=$('#recentPanel');if(!panel)return;const hist=state.history||[];panel.hidden=!hist.length;if(!hist.length)return;$('#recentChips').innerHTML=hist.slice(0,8).map((h,i)=>`<button type="button" class="recent-chip" data-recent="${i}">${esc(h.name)}${h.count>1?` <b>×${h.count}</b>`:''}</button>`).join('')}
function shopChanged(row){row.updatedAt=Date.now();state.dirtyShop=state.dirtyShop||{};state.deletedShop=state.deletedShop||{};state.dirtyShop[row.id]=true;delete state.deletedShop[row.id]}
function shopAdd(name,quantity=''){if(!name)return;const row={id:crypto.randomUUID(),name,quantity,checked:false,updatedAt:Date.now()};state.shopping.push(row);shopChanged(row);logActivity('shopped',name);save().then(()=>{renderShopping();renderActivity();toast(t('addedToList'))})}
function shopAddItem(iid){const item=state.items.find(x=>x.id===iid);if(item)shopAdd(item.name,item.quantity||'')}
async function shopToggle(id){const row=state.shopping.find(x=>x.id===id);if(!row)return;row.checked=!row.checked;shopChanged(row);await save();renderShopping()}
async function shopQty(id,value){const row=state.shopping.find(x=>x.id===id);if(!row)return;row.quantity=value.trim();shopChanged(row);await save()}
async function shopDel(id){state.shopping=state.shopping.filter(x=>x.id!==id);state.deletedShop=state.deletedShop||{};state.dirtyShop=state.dirtyShop||{};state.deletedShop[id]=Date.now();state.dirtyShop[id]='deleted';await save();renderShopping()}
function renderShopping(){const list=state.shopping||[];const inList=new Set(list.map(x=>x.name));const suggest=state.items.filter(x=>x.expiry&&daysLeft(x)<=state.settings.warning&&!inList.has(x.name)).sort((a,b)=>daysLeft(a)-daysLeft(b)).slice(0,8);$('#shopSuggest').innerHTML=suggest.length?suggest.map(x=>`<div class="shop-suggest"><div><b>${esc(x.name)}</b><small>${esc(dayText(x))}</small></div><button type="button" class="shop-add" data-shop-add="${x.id}" aria-label="${esc(x.name)}"><svg><use href="#i-plus"/></svg></button></div>`).join(''):`<p class="shop-empty">${esc(t('listEmpty'))}</p>`;$('#shopRows').innerHTML=list.length?list.map(x=>`<div class="shop-row${x.checked?' checked':''}" data-shop-row="${x.id}"><button type="button" class="shop-toggle" data-shop-toggle="${x.id}" aria-pressed="${x.checked?'true':'false'}"><svg><use href="#i-check"/></svg></button><b>${esc(x.name)}</b><input class="shop-qty" data-shop-qty="${x.id}" value="${esc(x.quantity||'')}" aria-label="${esc(x.name)} ${t('quantity')}"><button type="button" class="shop-del" data-shop-del="${x.id}" aria-label="${t('remove')}"><svg><use href="#i-trash"/></svg></button></div>`).join(''):`<p class="shop-empty">${esc(t('listEmpty'))}</p>`;$('#shopClear').hidden=!list.some(x=>x.checked);$('#shopTotal').textContent=list.length?`${list.length} ${t('items')}`:''}
function applyTheme(){const choice=state.settings.theme||'light',th=choice==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):choice;document.documentElement.dataset.theme=th;$('#themeSelect').value=choice;const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=th==='dark'?'#0e1c24':'#04a9c4'}
function render(){localizeDemoItems();applyLanguage();applyTheme();const counts={fresh:0,soon:0,urgent:0};state.items.forEach(x=>counts[statusOf(x)]++);$('#ringCount').textContent=state.items.length;$('#freshCount').textContent=counts.fresh;$('#soonCount').textContent=counts.soon;$('#urgentCount').textContent=counts.urgent;const total=Math.max(state.items.length,1);$('#freshnessRing').style.setProperty('--urgent-angle',`${counts.urgent/total*360}deg`);$('#freshnessRing').style.setProperty('--soon-angle',`${(counts.urgent+counts.soon)/total*360}deg`);$('#ringHeadline').textContent=counts.urgent?t('attention'):t('calm');$('#ringText').textContent=counts.urgent?t('attentionText'):t('calmText');$('#itemTotal').textContent=`${state.items.length} ${state.items.length===1?t('item'):t('items')}`;$$('[data-temp]').forEach(x=>x.textContent=state.settings.temperature);$('#tempOutput').textContent=state.settings.temperature+'°C';$('#tempRange').value=state.settings.temperature;$('#warningOutput').textContent=`${state.settings.warning} ${state.settings.warning===1?t('day'):t('days')}`;$('#warningRange').value=state.settings.warning;$('#inviteCode').textContent=state.household.code;$('#householdName').textContent=householdLabel();$('.household-chip span:last-child').textContent=householdLabel();$('#languageSelect').value=state.settings.language;const urgent=[...state.items].sort((a,b)=>daysLeft(a)-daysLeft(b)).slice(0,2);$('#eatFirst').innerHTML=urgent.map(x=>cardHTML(x,true)).join('');renderInventory();updateBadge();renderStats();renderIdeas();renderRecent();renderShopping();updateNotificationText()}
function renderInventory(){const q=$('#searchInput').value.trim().toLocaleLowerCase(locale[state.settings.language]);const items=state.items.filter(x=>(filter==='all'||statusOf(x)===filter)&&(locationFilter==='all'||locationGroup(x.location)===locationFilter)&&(!q||`${x.name} ${categoryText(x)} ${locationText(x)}`.toLocaleLowerCase(locale[state.settings.language]).includes(q)));$('#inventoryGrid').innerHTML=items.map(x=>cardHTML(x)).join('');const empty=items.length===0,hasSearchOrFilter=Boolean(q)||filter!=='all'||locationFilter!=='all';$('#emptyState').hidden=!empty;txt('#emptyState h3',empty&&hasSearchOrFilter?ux('emptySearch'):t('airy'));txt('#emptyState p',empty&&hasSearchOrFilter?ux('emptySearchHelp'):t('empty'));$$('[data-item]').forEach(b=>b.onclick=()=>openDetail(b.dataset.item));$$('[data-qty-item]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();stepItemQuantity(b.dataset.qtyItem,+b.dataset.qtyStep)})}
async function stepItemQuantity(id,delta){const item=state.items.find(x=>x.id===id);if(!item)return;const result=stepQuantity(item.quantity,delta);if(result.num===0){currentDetail=id;await removeCurrent(t('used'),'used');return}item.quantity=result.next;markDirty([id]);logActivity('edited',item.name);await save();render();toast(`${item.name}: ${result.next}`)}
function txt(sel,value){const e=$(sel);if(e)e.textContent=value}function btn(sel,value){const e=$(sel);if(!e)return;[...e.childNodes].filter(n=>n.nodeType===3).forEach(n=>n.remove());e.append(document.createTextNode(value))}
function applyCoreLanguage(){document.documentElement.lang=state.settings.language;document.title='Svalna';const nav=[t('overview'),t('fridge'),t('family'),t('settings')];$$('.nav-links .nav-item span').forEach((e,i)=>e.textContent=nav[i]);$$('.bottom-nav .nav-item span').forEach((e,i)=>e.textContent=nav[i]);txt('.local-note',t('local'));txt('#homeTitle',timeGreeting());txt('.welcome-line>div>p:last-child',t('subtitle'));txt('.ring-copy .eyebrow',t('situation'));txt('.status-metrics button:nth-child(1) span',t('fresh'));txt('.status-metrics button:nth-child(2) span',t('soon'));txt('.status-metrics button:nth-child(3) span',t('urgent'));txt('.first-panel .eyebrow',t('lessWaste'));txt('.first-panel h2',t('eatFirst'));btn('.first-panel .text-button',t('showAll'));txt('.inventory-section .eyebrow',t('yourFridge'));txt('.inventory-section h2',t('allFridge'));$('#searchInput').placeholder=t('search');$$('.filters .filter').forEach((e,i)=>e.textContent=[t('all'),t('fresh'),t('soonShort'),t('today')][i]);txt('#emptyState h3',t('airy'));txt('#emptyState p',t('empty'));btn('#emptyState [data-add]',t('add'));btn('.desktop-add',t('add'));txt('#inventoryView .eyebrow',t('overviewLead'));txt('#inventoryTitle',t('yourFridge'));txt('#inventoryView .simple-header>p:last-child',t('inventoryLead'));txt('#familyView .eyebrow',t('together'));txt('#familyTitle',t('familyTitle'));txt('#familyView .simple-header>p:last-child',t('familyLead'));txt('.family-card>.eyebrow',t('householdCode'));txt('.family-card>p:not(.eyebrow)',t('codeHelp'));btn('#shareHousehold',t('shareFile'));txt('.explain-card h2',t('howShare'));$$('.explain-card li').forEach((e,i)=>e.textContent=t('steps')[i]);txt('.honesty-note:not(.live-note) b',t('noLive'));const honesty=$('.honesty-note:not(.live-note)');if(honesty)honesty.childNodes[honesty.childNodes.length-1].textContent=' '+t('noLiveText');btn('.explain-card .file-button',t('importHouse'));txt('#settingsView .eyebrow',t('yourWay'));txt('#settingsTitle',t('settings'));txt('#settingsView .simple-header>p:last-child',t('settingsLead'));const rows=$$('.setting-row');txt('.setting-row:nth-child(1) h2',t('temperature'));txt('.setting-row:nth-child(1) p',t('tempHelp'));txt('.setting-row:nth-child(2) h2',t('warn'));txt('.setting-row:nth-child(2) p',t('warnHelp'));txt('.setting-row:nth-child(3) h2',t('notifications'));txt('#languageHeading',t('language'));txt('#languageText',t('languageHelp'));txt('#themeHeading',t('theme'));txt('#themeText',t('themeHelp'));const ts=$('#themeSelect');ts.options[0].textContent=t('themeLight');ts.options[1].textContent=t('themeDark');if(ts.options[2])ts.options[2].textContent=t('themeSystem');updateNotificationText();txt('.settings-columns>section:first-child h2',t('yourData'));txt('.settings-columns>section:first-child>p',t('dataHelp'));btn('#exportData',t('export'));btn('.settings-columns .file-button',t('import'));btn('#resetData',t('reset'));txt('.privacy-panel .eyebrow',t('private'));txt('.data-card>div>p.eyebrow',t('private'));txt('.privacy-panel h2',t('privateTitle'));txt('.privacy-panel p:last-child',t('privateText'));txt('.join-divider span',t('or'));txt('.join-code-field span',t('householdCode'));txt('#formEyebrow',$('#editId').value?t('inFridge'):t('newItem'));txt('#formTitle',$('#editId').value?t('editTitle'):t('addTitle'));txt('#photoPreview span',t('photoHelp'));btn('.photo-picker .secondary-button',t('takePhoto'));btn('.photo-picker .text-button',t('choosePhoto'));txt('.date-photo-note b',t('photoDate'));$('.date-photo-note p').childNodes[$('.date-photo-note p').childNodes.length-1].textContent=' '+t('photoDateText');const labs=$$('.form-grid label>span');[t('name'),t('category'),t('quantity'),t('added')].forEach((v,i)=>labs[i].textContent=v);$('#itemName').placeholder=t('namePh');$('#itemQuantity').placeholder=t('quantityPh');txt('#itemForm legend',t('howCount'));$$('.segmented span').forEach((e,i)=>e.textContent=[t('printed'),t('estimate'),t('unknownDate')][i]);txt('#printedFields label>span',t('bestBefore'));txt('#estimatedFields label>span',t('produce'));txt('#unknownText',t('unknownHint'));btn('#itemForm footer .secondary-button',t('cancel'));btn('#itemForm footer .primary-button',t('save'));txt('#detailDialog .eyebrow',t('inFridge'));btn('#deleteItem',t('remove'));btn('#editItem',t('edit'));btn('#consumeItem',t('consumed'));txt('#confirmDialog h2',t('resetTitle'));txt('#confirmDialog p',t('resetText'));btn('#confirmDialog .secondary-button',t('keep'));btn('#confirmDialog .danger-button',t('yesReset'));const cats=$$('#itemCategory option');cats.forEach((e,i)=>e.textContent=t('categories')[i]);$$('#produceType option').forEach((e,i)=>e.textContent=t('produceTypes')[i]);}
function applyExtendedLanguage(){const v=V[state.settings.language]||V.en;
 txt('#todayLabel',new Intl.DateTimeFormat(locale[state.settings.language],{weekday:'long',day:'numeric',month:'long'}).format(new Date()));
 $$('.nav-links .nav-item span').forEach((e,i)=>e.textContent=[v.home,v.scan,t('listNav'),t('statsNav'),t('settings')][i]??e.textContent);
 $$('.bottom-nav .nav-item>span:last-child').forEach((e,i)=>e.textContent=[v.home,v.scan,t('listNav'),t('statsNav'),t('settings')][i]??e.textContent);
  txt('.back-link','← '+v.home);
 const temp=state.settings.temperature,tempState=temp===4?'optimal':temp<4?'colder':temp<6?'cool':'tooWarm',tempLabel=v[tempState];
 txt('.climate-top .eyebrow',v.fridgeClimate);txt('.optimal-label',tempLabel);$('.optimal-label').className='optimal-label '+tempState;txt('.climate-pulse b',v.pulse);txt('.climate-pulse small',v.updated);txt('.climate-pulse em',t('items'));
 btn('#emptyState [data-view="scan"]',t('add'));
 txt('#scanView .scan-header .eyebrow',v.addTo);txt('#scanTitle',v.scanTitle);txt('#scanView .scan-header>p:last-child',v.scanLead);txt('.scan-caption b',v.ready);txt('.scan-caption small',v.align);txt('.privacy-line span',v.stays);txt('.scan-actions-panel h2',v.howAdd);
 const caps=$$('.capture-button');if(caps[0]){txt('.capture-button:nth-child(1) b',v.camera);txt('.capture-button:nth-child(1) small',v.cameraHelp);txt('.capture-button:nth-child(2) b',v.gallery);txt('.capture-button:nth-child(2) small',v.galleryHelp)}
 btn('.manual-button',v.manual);txt('.honest-copy b',v.noRecognition);if($('.honest-copy'))$('.honest-copy').childNodes[$('.honest-copy').childNodes.length-1].textContent=' '+v.noRecognitionText;
 txt('.settings-main>.settings-card:first-child .card-title h2',t('temperature'));txt('.settings-main>.settings-card:first-child .card-title p',t('tempHelp'));txt('.temperature-setting span',tempLabel);$('.temperature-setting span').className=tempState;txt('.family-card .card-title .eyebrow',t('householdCode'));txt('.family-lead',v.familyLead);txt('.code-help',t('codeHelp'));txt('#copyCode span',v.copy);
 txt('#locationLabel',v.location);txt('.form-grid label:nth-child(5)>span',t('added'));$$('#itemLocation option').forEach(o=>o.textContent=v.locations[o.value]);
 txt('.compact-card:nth-child(1) h2',t('warn'));txt('.compact-card:nth-child(1) p',t('warnHelp'));txt('.compact-card:nth-child(2) h2',t('notifications'));
 txt('.data-card>div:first-child h2',t('yourData'));txt('.data-card>div:first-child>p:not(.eyebrow)',t('dataHelp'));
}
let deferredPrompt=null;
const isStandalone=()=>!!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
function applyInstallUI(){const v=I[state?.settings?.language||'en']||I.en;const b=$('#installBanner');if(b){txt('#installBanner h3',v.installTitle);txt('#installBanner p',isIOS()?v.iosInstall:v.installText);txt('#iosBannerHint',v.iosInstall);btn('#installBtn',v.installBtn);btn('#installLater',v.installLater);if($('#installBtn'))$('#installBtn').hidden=isIOS()}const c=$('#installCard');if(c){txt('#installCard h2',v.installTitle);txt('#installCard p',v.installText);btn('#installBtnCard',v.installBtn);txt('#iosInstallHint',isIOS()?v.iosInstall:v.installHint)}}
function showInstallBanner(){const b=$('#installBanner');if(!b||isStandalone()||state.installDismissed)return;applyInstallUI();b.hidden=false}
function dismissInstall(){state.installDismissed=true;suppressCloudSave=true;save().finally(()=>{suppressCloudSave=false});if($('#installBanner'))$('#installBanner').hidden=true;updateInstallUI()}
function showInstallHint(){const v=I[state?.settings?.language||'en']||I.en;txt('#installBanner p',isIOS()?v.iosInstall:v.installHint);const btn=$('#installBtn');if(btn)btn.hidden=true}
async function askInstall(){if(!deferredPrompt){showInstallHint();const hint=$('#iosInstallHint');if(hint)hint.hidden=false;return}try{await deferredPrompt.prompt();deferredPrompt=null;dismissInstall()}catch(error){console.warn('Install prompt:',error)}}
function updateInstallUI(){const c=$('#installCard');if(!c)return;c.hidden=isStandalone();const cardBtn=$('#installBtnCard'),hint=$('#iosInstallHint');if(!cardBtn||!hint)return;cardBtn.hidden=false;hint.hidden=true;if(isIOS())hint.hidden=false}
function initInstallUI(){window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;updateInstallUI();showInstallBanner()});window.addEventListener('appinstalled',()=>{deferredPrompt=null;if(!state.installDismissed){state.installDismissed=true;suppressCloudSave=true;save().finally(()=>{suppressCloudSave=false})}if($('#installBanner'))$('#installBanner').hidden=true;updateInstallUI();toast(t('installDone'))});$('#installBtn')?.addEventListener('click',askInstall);$('#installLater')?.addEventListener('click',dismissInstall);$('#installBtnCard')?.addEventListener('click',()=>{const hint=$('#iosInstallHint');if(deferredPrompt){askInstall();return}if(hint){hint.hidden=false;txt('#iosInstallHint',isIOS()?t('iosInstall'):t('installHint'))}if(isIOS())toast(t('iosInstall'))});setTimeout(()=>{if(isMobile())showInstallBanner()},1500);if(isIOS())showInstallBanner();updateInstallUI()}
const isMobile=()=>/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent)||((window.matchMedia&&window.matchMedia('(max-width:900px)').matches)&&('ontouchstart' in window));
applyInstallUI();
function switchView(name){if(name!=='scan')stopBarcodeScan();$$('.view').forEach(v=>v.classList.toggle('active',v.id===name+'View'));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));const section=$('.inventory-section');if(name==='inventory')$('#inventoryMount').append(section);else if(name==='home')$('#homeView').append(section);window.scrollTo({top:0,behavior:'smooth'});$('#main').focus({preventScroll:true});renderInventory();if(name==='shopping')renderShopping()}
function estimateExpiry(){const added=$('#addedDate').value||iso(new Date()),key=$('#produceType').value,base=shelf[key];const days=computeEstimatedDays(key,$('#itemLocation').value,state.settings.temperature);const d=new Date(added+'T12:00:00');d.setDate(d.getDate()+days);$('#estimateText').innerHTML=`<b>${t('estimated')}: ${dateText(iso(d))}</b><br>${days} ${t('days')} at ${state.settings.temperature}°C. ${t('estimateDisclaimer')}`;return {expiry:iso(d),baseDays:base}}
function openAdd(item=null){stopBarcodeScan();$('#itemForm').reset();$('#editId').value=item?.id||'';pendingPhoto=item?.photo||'';$('#itemName').value=item?.name||'';$('#itemCategory').selectedIndex=item?.categoryKey??0;$('#itemQuantity').value=item?.quantity||'';$('#itemLocation').value=item?.location||'middle';$('#addedDate').value=item?.added||iso(new Date());$('#expiryDate').value=item?.expiry||plus(7);const mode=item?.dateMode||'printed';$(`input[name=dateMode][value=${mode}]`).checked=true;$('#produceType').value=item?.produce||'tomato';toggleMode();updatePhoto();applyLanguage();$('#itemDialog').showModal();setTimeout(()=>$('#itemName').focus(),100)}
function toggleMode(){const m=$('input[name=dateMode]:checked').value,est=m==='estimated',unk=m==='unknown';$('#estimatedFields').hidden=!est;$('#printedFields').hidden=est||unk;$('#unknownFields').hidden=!unk;$('#expiryDate').required=m==='printed';if(est)estimateExpiry()}
function updatePhoto(){const p=$('#photoPreview');p.classList.toggle('has-photo',!!pendingPhoto);p.style.backgroundImage=pendingPhoto?`url(${pendingPhoto})`:''}
async function submitItem(e){e.preventDefault();const id=$('#editId').value||crypto.randomUUID(),mode=$('input[name=dateMode]:checked').value,est=mode==='estimated'?estimateExpiry():null,expiry=mode==='estimated'?est.expiry:mode==='unknown'?null:$('#expiryDate').value;if(mode!=='unknown'&&(!expiry||Number.isNaN(new Date(expiry+'T12:00:00').getTime())))return toast(ux('invalidDate'));const old=state.items.find(x=>x.id===id);const item={...old,id,name:$('#itemName').value.trim(),categoryKey:$('#itemCategory').selectedIndex,quantity:$('#itemQuantity').value.trim(),location:$('#itemLocation').value,added:$('#addedDate').value,dateMode:mode,expiry,produce:mode==='estimated'?$('#produceType').value:null,baseDays:mode==='estimated'?est.baseDays:null,photo:pendingPhoto||'',art:mode==='unknown'?'bottle':old?.art||products[$('#produceType').value]||'bottle'};if(old)state.items[state.items.indexOf(old)]=item;else state.items.push(item);const hist=state.history||(state.history=[]),rec=hist.find(h=>h.name===item.name);if(rec)rec.count=(rec.count||1)+1;else hist.unshift({name:item.name,categoryKey:item.categoryKey,quantity:item.quantity,location:item.location,count:1});if(hist.length>12)hist.length=12;markDirty([item.id]);logActivity(old?'edited':'added',item.name);await save();$('#itemDialog').close();toast(t('saved'));render()}
function openDetail(id){const item=state.items.find(x=>x.id===id);if(!item)return;currentDetail=id;const s=statusOf(item),v=V[state.settings.language]||V.en;$('#detailTitle').textContent=item.name;$('#detailContent').innerHTML=`<div class="detail-hero">${artHTML(item)}<div><span class="status-badge ${s}">${statusLabel(s)}</span><h3>${dayText(item)}</h3><p class="detail-quantity"><span>${t('quantity')}</span><b>${esc(item.quantity||'—')}</b></p><p class="detail-location">${esc(locationText(item))}</p></div></div><div class="detail-meta"><div><span>${t('bestBefore')}</span><b>${dateText(item.expiry)}</b></div><div><span>${t('addedLabel')}</span><b>${dateText(item.added)}</b></div><div><span>${t('category')}</span><b>${esc(categoryText(item))}</b></div><div><span>${v.location}</span><b>${esc(locationText(item))}</b></div><div><span>${t('status')}</span><b>${statusLabel(s)}</b></div></div>${item.dateMode==='estimated'?`<p class="estimate-disclaimer"><b>${t('estimated')}.</b> ${t('estimateDisclaimer')}</p>`:''}`;$('#detailDialog').showModal()}
async function removeCurrent(message,kind){const idx=state.items.findIndex(x=>x.id===currentDetail),item=state.items[idx];if(!item)return;state.items=state.items.filter(x=>x.id!==currentDetail);const logId=crypto.randomUUID();(state.stats.log||(state.stats={log:[]}).log).push({id:logId,d:iso(new Date()),kind:kind||'wasted',name:item.name,catKey:item.categoryKey});if(state.stats.log.length>300)state.stats.log=state.stats.log.slice(-300);logActivity(kind||'wasted',item.name);markDirty([currentDetail]);await save();if($('#detailDialog')?.open)$('#detailDialog').close();toast(message,{label:t('undo'),onClick:async()=>{state.items.splice(Math.min(idx,state.items.length),0,item);state.stats.log=(state.stats.log||[]).filter(x=>x.id!==logId);markDirty([item.id]);await save();render()}});render()}
function toast(msg,action){const e=$('#toast');e.textContent=msg;e.classList.toggle('has-action',!!action);let b=e.querySelector('button');if(action){if(!b){b=document.createElement('button');e.append(b)}b.textContent=action.label;b.onclick=()=>{e.classList.remove('show');action.onClick()}}else if(b)b.remove();e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),5000)}
function download(){const blob=new Blob([JSON.stringify({...state,app:'Svalna',exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`svalna-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast(t('exported'))}
async function importFile(file){try{const data=JSON.parse(await file.text());if(!Array.isArray(data.items)||!data.settings)throw 0;const fallback=demoState();state={...fallback,...data,household:{...fallback.household,...data.household},settings:{...fallback.settings,...data.settings,language:state.settings.language},items:data.items.filter(item=>item&&typeof item==='object'&&typeof item.name==='string'&&item.name&&((item.dateMode==='unknown'&&(item.expiry==null||item.expiry===''))||(/^\d{4}-\d{2}-\d{2}$/.test(item.expiry||'')&&!Number.isNaN(new Date(item.expiry+'T12:00:00').getTime()))))};markDirty(state.items.map(x=>x.id));await save();render();toast(t('imported'))}catch{toast(t('invalidFile'))}}
function recomputeEstimates(){const changed=[];state.items.forEach(x=>{if(x.dateMode==='estimated'){const d=new Date(x.added+'T12:00:00'),days=computeEstimatedDays(x.produce,x.location,state.settings.temperature);d.setDate(d.getDate()+days);x.expiry=iso(d);changed.push(x.id)}});if(changed.length)markDirty(changed)}
function updateNotificationText(){const b=$('#notificationButton');if(!('Notification'in window)){txt('#notificationText',t('notifyUnsupported'));b.disabled=true;return}const on=state.settings.notify===true;if(Notification.permission==='denied'){txt('#notificationText',t('notifyDenied'));b.textContent=t('activate');return}if(on){txt('#notificationText',t('notifyGranted'));b.textContent=t('deactivate')}else{txt('#notificationText',Notification.permission==='granted'?t('notifyOffHelp'):t('notifyHelp'));b.textContent=t('activate')}}
async function checkReminders(){if(!state||!('Notification'in window)||Notification.permission!=='granted'||!state.settings.notify)return;const w=state.settings.warning||3,min=state.notified||{};const seen={};let changed=false;state.items.forEach(i=>{seen[i.id]=1;const d=daysLeft(i);if(d<=w&&min[i.id]!==i.expiry){min[i.id]=i.expiry;changed=true;swNotify(`${i.name} — ${dayText(i)}`,'svalna-'+i.id)}if(d<0&&min[i.id]!==i.expiry+'!'){min[i.id]=i.expiry+'!';changed=true;swNotify(`${i.name} — ${t('expired')}`,'svalna-exp-'+i.id)}});state.notified=min;Object.keys(min).forEach(k=>{if(!seen[k]){delete min[k];changed=true}});if(changed){suppressCloudSave=true;await save();suppressCloudSave=false}}
async function requestNotifications(){if(!('Notification'in window))return;if(state.settings.notify){state.settings.notify=false;suppressCloudSave=true;await save();suppressCloudSave=false;updateNotificationText();toast(t('notifyOff'));return}const p=await Notification.requestPermission();if(p==='denied'){updateNotificationText();toast(t('notifyDenied'));return}state.settings.notify=true;suppressCloudSave=true;await save();suppressCloudSave=false;updateNotificationText();toast(t('notifyOn'));checkReminders()}
function bind(){$$('.loc-tab').forEach(b=>b.onclick=()=>{locationFilter=b.dataset.locFilter;$$('.loc-tab').forEach(x=>x.classList.toggle('active',x===b));renderInventory()});$$('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));$$('[data-add]').forEach(b=>b.onclick=()=>openAdd());$$('.filters .filter').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;$$('.filters .filter').forEach(x=>x.classList.toggle('active',x===b));renderInventory()});$$('[data-filter-jump]').forEach(b=>b.onclick=()=>{filter=b.dataset.filterJump;switchView('inventory');$$('.filters .filter').forEach(x=>x.classList.toggle('active',x.dataset.filter===filter));renderInventory()});$('#searchInput').oninput=renderInventory;$('#tempQuick').onclick=()=>switchView('settings');$$('input[name=dateMode]').forEach(x=>x.onchange=toggleMode);$('#produceType').onchange=estimateExpiry;$('#itemLocation').onchange=()=>{if($('input[name=dateMode]:checked')?.value==='estimated')estimateExpiry()};$('#addedDate').onchange=()=>{if($('input[name=dateMode]:checked').value==='estimated')estimateExpiry()};[$('#cameraInput'),$('#fileInput')].forEach(inp=>inp.onchange=async()=>{if(inp.files[0]){const image=await resizeImage(inp.files[0]);if(!$('#itemDialog').open)openAdd();pendingPhoto=image;updatePhoto();inp.value=''}});$('#itemForm').onsubmit=submitItem;$('[data-close-detail]').onclick=()=>$('#detailDialog').close();$('#editItem').onclick=()=>{const item=state.items.find(x=>x.id===currentDetail);$('#detailDialog').close();openAdd(item)};$('#consumeItem').onclick=()=>removeCurrent(t('used'),'used');$('#deleteItem').onclick=()=>removeCurrent(t('removed'),'wasted');$('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(state.household.code)}catch{}toast(t('copied'))};$('#shareHousehold').onclick=async()=>{const file=new File([JSON.stringify(state)],'svalna-household.json',{type:'application/json'});if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:'Svalna'});else download()};$('#exportData').onclick=download;[$('#familyImport'),$('#settingsImport')].forEach(inp=>inp.onchange=()=>inp.files[0]&&importFile(inp.files[0]));$('#tempRange').oninput=e=>$('#tempOutput').textContent=e.target.value+'°C';$('#tempRange').onchange=async e=>{state.settings.temperature=+e.target.value;recomputeEstimates();await save();render();toast(t('tempToast'))};$('#warningRange').oninput=e=>$('#warningOutput').textContent=`${e.target.value} ${t('days')}`;$('#warningRange').onchange=async e=>{state.settings.warning=+e.target.value;await save();render();toast(t('warningToast'))};$('#languageSelect').onchange=async e=>{state.settings.language=e.target.value;localizeDemoItems();await save();render();toast(t('langToast'))};$('#themeSelect').onchange=async e=>{state.settings.theme=e.target.value;await save();render();toast(t('themeToast'))};$('#notificationButton').onclick=requestNotifications;$('#shopAddBtn').onclick=()=>{const v=$('#shopAddName').value.trim();if(!v)return;$('#shopAddName').value='';shopAdd(v)};$('#shopAddName').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#shopAddBtn').click()}};$('#shopClear').onclick=async()=>{const checked=state.shopping.filter(x=>x.checked);checked.forEach(x=>{state.deletedShop=state.deletedShop||{};state.deletedShop[x.id]=Date.now();state.dirtyShop=state.dirtyShop||{};state.dirtyShop[x.id]='deleted'});state.shopping=state.shopping.filter(x=>!x.checked);await save();renderShopping()};$('#shopFromDetail').onclick=()=>{const item=state.items.find(x=>x.id===currentDetail);if(item)shopAdd(item.name,item.quantity||'')};$('#shopSuggest').onclick=e=>{const b=e.target.closest('[data-shop-add]');if(b)shopAddItem(b.dataset.shopAdd)};$('#shopRows').onclick=e=>{const t=e.target.closest('[data-shop-toggle]'),d=e.target.closest('[data-shop-del]');if(t)shopToggle(t.dataset.shopToggle);else if(d)shopDel(d.dataset.shopDel)};$('#shopRows').oninput=e=>{const q=e.target.closest('[data-shop-qty]');if(q)shopQty(q.dataset.shopQty,q.value)};$('#recentChips').onclick=e=>{const b=e.target.closest('[data-recent]');if(!b)return;const r=(state.history||[])[+b.dataset.recent];if(r)openAdd({name:r.name,categoryKey:r.categoryKey,quantity:r.quantity,location:r.location})};matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(state?.settings?.theme==='system')applyTheme()});$('#resetData').onclick=async()=>{const d=$('#confirmDialog');d.showModal();if(await new Promise(res=>d.addEventListener('close',()=>res(d.returnValue==='confirm'),{once:true}))){const lang=state.settings.language,theme=state.settings.theme;state=demoState();state.settings.language=lang;state.settings.theme=theme;markDirty(state.items.map(x=>x.id));await save();render();toast(t('resetDone'))}};$$('.sheet').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('dialog[open]').forEach(d=>d.close())})}
function refreshClock(){txt('#homeTitle',timeGreeting());txt('#todayLabel',new Intl.DateTimeFormat(locale[state.settings.language],{weekday:'long',day:'numeric',month:'long'}).format(new Date()))}
function bindPhotoInputs(){$$('#cameraInput,#fileInput').forEach(input=>input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{const image=await resizeImage(file);if(!$('#itemDialog').open)openAdd();pendingPhoto=image;updatePhoto()}catch{toast(ux('imageError'))}finally{input.value=''}})}
async function init(){await load();bind();bindPhotoInputs();bindFeatures();initInstallUI();render();initOnboarding();checkDailySummary();refreshClock();setInterval(refreshClock,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshClock();checkReminders()}});if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});if('Notification'in window&&Notification.permission==='granted'){checkReminders();setInterval(checkReminders,300000)}}
function applyLanguageExtras(){
  const lang=state.settings.language;
  const extra={en:{fridge:'items in the fridge',search:'Search items',filters:'Filter status',temp:'Change fridge temperature'},sv:{fridge:'varor i kylen',search:'Sök bland varor',filters:'Filtrera status',temp:'Ändra kylskåpstemperatur'},es:{fridge:'alimentos en la nevera',search:'Buscar alimentos',filters:'Filtrar estado',temp:'Cambiar temperatura'},tr:{fridge:'buzdolabındaki ürün',search:'Ürünlerde ara',filters:'Durumu filtrele',temp:'Sıcaklığı değiştir'}}[lang]||{};
  txt('#todayLabel',new Intl.DateTimeFormat(locale[lang],{weekday:'long',day:'numeric',month:'long'}).format(new Date()));
  txt('.ring>div span',extra.fridge||'');$('.search-box .sr-only') && ($('.search-box .sr-only').textContent=extra.search||'');$('#searchInput')?.setAttribute('aria-label',extra.search||'');$('.filters')?.setAttribute('aria-label',extra.filters||'');$('#tempQuick')?.setAttribute('aria-label',extra.temp||'');
  txt('#householdName',householdLabel());txt('.recent-head h3',t('buyAgain'));txt('.recent-head p',t('buyAgainHelp'));txt('#shopTitle',t('listTitle'));txt('.shop-suggest-head',t('listSuggest'));txt('.shop-list-head',t('listTitle'));if($('#shopAddName'))$('#shopAddName').placeholder=t('listPlace');btn('#shopAddBtn',t('listAdd'));btn('#shopClear',t('listClear'));btn('#shopFromDetail',t('toList'));
  txt('.stats-card .eyebrow',t('statsTitle'));txt('.ideas-card .eyebrow',t('lessWaste'));txt('.ideas-card h3',t('ideasTitle'));
  $$('.location-tabs .loc-tab').forEach(b=>{const key={all:'locAll',fridge:'locFridge',freezer:'locFreezer',pantry:'locPantry'}[b.dataset.locFilter];if(key) b.textContent=t(key)});
  txt('#dzFreezerLabel',t('locFreezer'));txt('#dzPantryLabel',t('locPantry'));txt('#dragOverlayLabel',t('dragOverlayLabel'));txt('#qrScanTitle',t('qrScanTitle'));txt('#qrScanHint',t('qrScanHint'));txt('#showQRLabel',t('qrShow'));txt('#scanQRLabel',t('qrScan'));txt('#qrCodeHelp',t('qrCodeHelp'));
  renderStats();renderIdeas();renderRecent();renderShopping();window.SvalnaCloud?.applyLanguage?.();
}
function applyFeatureLanguage(){
 if(!state)return;
 txt('.activity-card .card-title .eyebrow',nt('activityEyebrow'));txt('.activity-card .card-title h2',nt('activityTitle'));txt('.activity-card .card-title>div>p:last-child',nt('activityLead'));
 $$('.shop-tab').forEach((e,i)=>e.textContent=[nt('listTab'),nt('planTab')][i]);txt('.plan-week-head',nt('planWeek'));txt('.plan-list-head',nt('planToBuy'));txt('#planHelp',nt('planDayPick'));btn('#planAddAll',nt('planAddAll'));renderActivity();renderPlan();updateScanUI();
}
function applyLanguage(){if(!state)return;applyCoreLanguage();applyExtendedLanguage();applyLanguageExtras();applyFeatureLanguage()}
window.SvalnaBridge={
 snapshot:()=>JSON.parse(JSON.stringify(state)),
 language:()=>state?.settings?.language||'en',
 notify:message=>toast(message),
 setHousehold:(code,cloud)=>{state.household={...state.household,code,cloud};suppressCloudSave=true;save().finally(()=>{suppressCloudSave=false});render()},
 markPending:st=>{const p=state.pendingWrites||(state.pendingWrites={});const itemIds=new Set((st.items||[]).map(i=>i.id));(st.items||[]).forEach(i=>{p[i.id]={fp:canonicalFp(i),v:state.docVersion||0}});(st.dirty||[]).forEach(id=>{if(!itemIds.has(id)&&p[id]===undefined)p[id]={del:true,v:state.docVersion||0}});Object.keys(p).forEach(id=>{if(!(st.dirty||[]).includes(id)&&!itemIds.has(id))delete p[id]})},
  applyRemote:async remote=>{const language=state.settings.language;const remoteShopById=new Map((remote.shopping||[]).map(row=>[row.id,row]));const remoteDeleted=remote.deletedShop||{};const deletedShop={...remoteDeleted,...(state.deletedShop||{})};const dirtyShop={...(state.dirtyShop||{})};(state.shopping||[]).forEach(row=>{const rr=remoteShopById.get(row.id);if(!rr||(row.updatedAt||0)>(rr.updatedAt||0))dirtyShop[row.id]=true});Object.entries(state.deletedShop||{}).forEach(([id,at])=>{if(!remoteDeleted[id]||at>remoteDeleted[id])dirtyShop[id]='deleted'});const dirty=new Set(state.dirty||[]);const pending=state.pendingWrites||(state.pendingWrites={});const docVer=remote.updatedAt?.toMillis?.()??Date.now();const localById=new Map((state.items||[]).map(item=>[item.id,item]));const localPhotos=new Map((state.items||[]).map(item=>[item.id,item.photo]));const remoteItems=(remote.items||[]).map(item=>({...item,photo:localPhotos.get(item.id)||item.photo||''}));const seen=new Set(),merged=[];remoteItems.forEach(r=>{seen.add(r.id);const d=dirty.has(r.id),p=pending[r.id];if(d&&p){if(p.del)return;if(p.fp===canonicalFp(r)){dirty.delete(r.id);delete pending[r.id];merged.push(r);return}if(localById.has(r.id)){merged.push(localById.get(r.id));return}return}if(d)return;merged.push(r)});(state.items||[]).forEach(l=>{if(seen.has(l.id)||!dirty.has(l.id))return;merged.push(l);seen.add(l.id)});[...dirty].forEach(id=>{const p=pending[id];if(p&&p.del&&docVer>=p.v&&!seen.has(id)){dirty.delete(id);delete pending[id]}});Object.keys(pending).forEach(id=>{if(!dirty.has(id)&&!localById.has(id))delete pending[id]});state.dirty=[...dirty];state={...state,household:{name:remote.name||state.household.name,code:remote.code||state.household.code,cloud:true},settings:{...state.settings,language,temperature:Number(remote.temperature??state.settings.temperature),warning:Number(remote.warning??state.settings.warning)},items:merged,shopping:mergeShoppingList(state.shopping,remote.shopping,dirtyShop,deletedShop),activity:mergeActivity(state.activity,remote.activity),mealPlan:mergeMeals(state.mealPlan,remote.mealPlan),dirtyShop,deletedShop,docVersion:docVer,lastRemoteAt:Date.now()};localizeDemoItems();suppressCloudSave=true;try{await save()}finally{suppressCloudSave=false}render()}
};
/* ==== Svalna features: onboarding, activity log, barcode scan, meal plan, notifications ==== */
let scanning=false,scanStream=null,scanTimer=null,shopTab='list',planDay=0;
const nt=k=>{const L=state?.settings?.language||'en';return (N[L]||N.en)[k]??N.en[k]??k};
function ingLabel(w){const L=state.settings.language,g=INGW[w];return g?(g[L]||g.en||w):w}
function fridgeHas(ing){return state.items.some(it=>{const n=String(it.name||'').toLowerCase();if((ing.k||[]).some(k=>k&&n.includes(String(k).toLowerCase())))return true;if(ing.p&&it.produce===ing.p)return true;return false})}
function logActivity(kind,name){const a=state.activity||(state.activity=[]);a.unshift({id:crypto.randomUUID(),t:Date.now(),actor:(state.settings.actor||'').trim()||nt('me'),kind,name:String(name||'').slice(0,60)});if(a.length>100)a.length=100}
function actIcon(k){return k==='added'?'i-plus':k==='edited'?'i-edit':k==='used'?'i-check':k==='shopped'?'i-box':k==='planned'?'i-box':'i-trash'}
function actLabel(k){const m={added:nt('actAdded'),edited:nt('actEdited'),used:nt('actUsed'),wasted:nt('actWasted'),shopped:nt('actShopped'),planned:nt('actPlanned')};return m[k]||''}
function renderActivity(){const list=$('#activityList');if(!list||!state)return;const a=(state.activity||[]).slice(0,30);const fmt=new Intl.RelativeTimeFormat(state.settings.language,{numeric:'auto'});const rel=t=>{const s=(t-Date.now())/1000,abs=Math.abs(s),u=abs<60?'second':abs<3600?'minute':abs<86400?'hour':'day',div=u==='second'?1:u==='minute'?60:u==='hour'?3600:86400;return fmt.format(Math.round(s/div),u)};list.innerHTML=a.length?a.map(x=>`<div class="activity-row"><span class="activity-icon"><svg><use href="#${actIcon(x.kind)}"/></svg></span><div><b>${esc(x.name)}</b><small>${esc(x.actor)} · ${rel(x.t)}</small></div><span class="activity-kind">${esc(actLabel(x.kind))}</span></div>`).join(''):`<p class="shop-empty">${esc(nt('actEmpty'))}</p>`;const inp=$('#actorInput');if(inp){inp.placeholder=nt('yourName');if(inp.value!==(state.settings.actor||''))inp.value=state.settings.actor||''}}
function setScanCaption(st,showCode,code){const b=$('.scan-caption b'),s=$('.scan-caption small');const map={ready:[nt('ready'),nt('align')],alignBarcode:[nt('scanAlignBarcode'),nt('scanLooking')],found:[nt('scanFound'),showCode?code||'':''],notFound:[nt('scanNotFound'),nt('scanOffline')],error:[nt('scanError'),nt('scanOffline')]};const v=map[st]||map.ready;if(b)b.textContent=v[0];if(s)s.textContent=v[1]}
async function startBarcodeScan(){
  const video=$('#scanVideo');
  if(!video||scanning)return;
  try{
    scanStream=await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}
    });
    video.srcObject=scanStream;
    video.hidden=false;
    const poster=$('#scanPoster');
    if(poster)poster.hidden=true;
    await video.play();
    scanning=true;
    setScanCaption('alignBarcode');
    // Update big barcode button to "Stop scanning" state
    setBarcodeButtonState('scanning');
    const note=$('#barcodeNote');
    if(note){note.hidden=false;note.textContent=nt('scanStatus')}
    scanLoop();
  }catch(err){
    toast(nt('cameraDenied'));
  }
}
function stopBarcodeScan(){
  scanning=false;
  clearTimeout(scanTimer);
  if(scanStream){try{scanStream.getTracks().forEach(t=>t.stop())}catch(e){}scanStream=null}
  const video=$('#scanVideo'),poster=$('#scanPoster');
  if(video){video.hidden=true;video.srcObject=null}
  if(poster)poster.hidden=false;
  const note=$('#barcodeNote');
  if(note)note.hidden=true;
  setBarcodeButtonState('idle');
  setScanCaption('ready');
}
function setBarcodeButtonState(mode){
  const label=$('#barcodeBtnLabel'), sub=$('#barcodeBtnSub'), btn=$('#barcodeButton');
  if(!btn)return;
  if(mode==='scanning'){
    btn.classList.add('barcode-scanning');
    if(label)label.textContent=nt('scanStop');
    if(sub)sub.textContent=nt('scanLooking');
  } else {
    btn.classList.remove('barcode-scanning');
    if(label)label.textContent=nt('scanBarcode');
    if(sub){
      const subMap={en:'Point camera at the barcode — auto-detects name & date',sv:'Rikta kameran mot streckkoden — känner igen namn och datum automatiskt',es:'Apunta la cámara al código de barras — detecta nombre y fecha automáticamente',tr:'Kamerayı barkoda tut — adı ve tarihi otomatik algılar'};
      sub.textContent=subMap[state?.settings?.language]||subMap.en;
    }
  }
}
function scanLoop(){
  if(!scanning)return;
  (async()=>{
    try{
      const code=await detectBarcode($('#scanVideo'), false);
      if(code){
        if(scanning){
          // Flash the scan frame green to signal detection
          const frame=$('.scan-frame');
          if(frame){frame.classList.add('scan-hit');setTimeout(()=>frame.classList.remove('scan-hit'),600);}
          onBarcode(code);
        }
        return;
      }
    }catch(e){}
    scanTimer=setTimeout(scanLoop,300);
  })();
}
async function onBarcode(code){
  stopBarcodeScan();
  setScanCaption('found',true,code);
  // Capture a frame from the video before it stops, for OCR fallback
  const video = $('#scanVideo');
  let videoFrame = null;
  if (video && !video.hidden && video.readyState >= 2 && video.videoWidth > 0) {
    try {
      const fc = document.createElement('canvas');
      fc.width = video.videoWidth; fc.height = video.videoHeight;
      const fctx = fc.getContext('2d');
      if (fctx) { fctx.drawImage(video, 0, 0); videoFrame = fc.toDataURL('image/jpeg', 0.85); }
    } catch(e) {}
  }
  try {
    const res = await fetch(OFF_API + encodeURIComponent(code) + '.json');
    if (!res.ok) throw 0;
    const data = await res.json();
    if (!data || !data.product) throw 0;
    const p = data.product, L = state.settings.language;
    const name = String(p.product_name || p['product_name_' + L] || p.product_name_en || ('Product ' + code)).slice(0, 40);
    const {categoryKey, produce} = mapOFFCategory(
      (p.categories_hierarchy && p.categories_hierarchy.length ? p.categories_hierarchy.join(' ') : '') + ' ' + (p.categories || '')
    );
    // Try to get expiry from Open Food Facts directly
    let offExpiry = null;
    if (p.expiry_date) {
      offExpiry = parseOFFDate(p.expiry_date);
    }
    let photo = '';
    const imgUrl = p.image_front_url || p.image_front_small_url;
    if (imgUrl) {
      try {
        const r = await fetch(imgUrl);
        if (r.ok) {
          const blob = await r.blob();
          photo = await resizeImage(new File([blob], 'product.jpg', {type: blob.type || 'image/jpeg'}));
        }
      } catch(e) {}
    }
    const mode = produce ? 'estimated' : 'printed';
    openAdd({
      name, categoryKey, quantity: '', location: 'middle',
      added: iso(new Date()), dateMode: mode,
      expiry: offExpiry || (mode === 'printed' ? null : null),
      produce: produce || 'general',
      baseDays: produce ? (shelf[produce] || 7) : 7,
      photo, art: produce ? (products[produce] || 'bottle') : 'bottle'
    });
    // After dialog opens: auto-run OCR if no expiry found yet
    if (!offExpiry) {
      const ocrSource = photo || videoFrame;
      if (ocrSource) {
        setTimeout(() => autoOCRInForm(ocrSource), 200);
      }
    } else {
      // Show what we got from OFF database
      setTimeout(() => setOcrStatus('success', `Date from database: ${offExpiry}`), 200);
    }
  } catch(err) {
    setScanCaption('notFound');
    openAdd({
      name: 'Product ' + code, categoryKey: 6, quantity: '', location: 'middle',
      added: iso(new Date()), dateMode: 'printed', expiry: null,
      produce: 'general', baseDays: 7, photo: videoFrame || '', art: 'bottle'
    });
    // Still try OCR on the captured frame
    if (videoFrame) setTimeout(() => autoOCRInForm(videoFrame), 200);
  }
}
function aggPlan(){const start=new Date();start.setHours(12,0,0,0);const end=new Date(start.getTime()+MEAL_DAYS*DAY);const meals=(state.mealPlan||[]).filter(m=>{const d=new Date(String(m.date||'')+'T12:00:00');return d>=start&&d<end});const rows={};meals.forEach(m=>{(RECIPE_ING[m.recipeId]||[]).forEach(g=>{if(!rows[g.w])rows[g.w]={w:g.w,q:g.q,meals:0,inFridge:fridgeHas(g)};rows[g.w].meals+=(m.servings||2)})});return{meals,rows:Object.values(rows)}}
function bindPlan(){$$('#planDays [data-plan-day]').forEach(b=>b.onclick=()=>{planDay=+b.dataset.planDay;renderPlan()});const addBtn=$('#planAddRecipe');if(addBtn)addBtn.onclick=()=>{const i=+($('#planRecipeSelect')?.value||0),serv=Math.min(12,Math.max(1,+($('#planServings')?.value||2)));const start=new Date();start.setHours(12,0,0,0);const d=new Date(start.getTime()+planDay*DAY);(state.mealPlan=state.mealPlan||[]).push({id:crypto.randomUUID(),date:iso(d),recipeId:i,servings:serv});const r=RECIPES[i];logActivity('planned',r?r.n[state.settings.language]||r.n.en:'');save().then(()=>{renderPlan();renderActivity();toast(nt('planAdded'))})};$$('[data-plan-remove]').forEach(b=>b.onclick=()=>{state.mealPlan=state.mealPlan.filter(m=>m.id!==b.dataset.planRemove);save().then(renderPlan)});$$('[data-plan-buy]').forEach(b=>b.onclick=()=>{const w=b.dataset.planBuy,lbl=ingLabel(w),q=b.dataset.planQ||'';if(!(state.shopping||[]).some(s=>s.name===lbl)){shopAdd(lbl,q)}renderPlan()});if($('#planAddAll'))$('#planAddAll').onclick=()=>{const {rows}=aggPlan();rows.forEach(x=>{const lbl=ingLabel(x.w);if(!x.inFridge&&!(state.shopping||[]).some(s=>s.name===lbl))shopAdd(lbl,x.q)});renderPlan();toast(nt('planAddedAll'))}}
function renderPlan(){const view=$('#shopPlanView');if(!view||!state)return;const L=state.settings.language;const start=new Date();start.setHours(12,0,0,0);const days=[];for(let i=0;i<MEAL_DAYS;i++){days.push(new Date(start.getTime()+i*DAY))}const date=iso(days[planDay]||start);const planned=(state.mealPlan||[]).filter(m=>m.date===date);const dayEl=$('#planDays');if(dayEl)dayEl.innerHTML=days.map((d,i)=>`<button type="button" class="plan-day${i===planDay?' active':''}" data-plan-day="${i}"><b>${i===0?esc(t('today')):esc(new Intl.DateTimeFormat(locale[L],{weekday:'short'}).format(d))}</b><small>${esc(new Intl.DateTimeFormat(locale[L],{day:'numeric',month:'short'}).format(d))}</small></button>`).join('');const recEl=$('#planRecipes');if(recEl){const sel=`<select id="planRecipeSelect" aria-label="${esc(nt('planRecipe'))}">${RECIPES.map((r,i)=>`<option value="${i}">${esc(r.n[L]||r.n.en)}</option>`).join('')}</select>`;recEl.innerHTML=`<div class="plan-add-row">${sel}<label class="plan-servings"><input id="planServings" type="number" min="1" max="12" value="2" aria-label="${esc(nt('planServings'))}"> ${esc(nt('planServings'))}</label><button type="button" class="primary-button" id="planAddRecipe">${esc(nt('planAdd'))}</button></div>`+(planned.length?planned.map(m=>{const r=RECIPES[m.recipeId];return `<div class="plan-meal"><div><b>${esc(r?r.n[L]||r.n.en:'?')}</b><small>${m.servings} ${esc(nt('planServings'))} · ${esc(dateText(m.date))}</small></div><button type="button" class="shop-del" data-plan-remove="${m.id}" aria-label="${esc(t('remove'))}"><svg><use href="#i-trash"/></svg></button></div>`}).join(''):`<p class="shop-empty">${esc(nt('planEmpty'))}</p>`)}const {meals,rows}=aggPlan();const inList=new Set((state.shopping||[]).map(x=>x.name));const shopEl=$('#planShopping');if(shopEl)shopEl.innerHTML=rows.length?rows.map(x=>{const lbl=ingLabel(x.w);return `<div class="shop-suggest"><div><b>${esc(lbl)}</b><small>${esc(x.q)}${x.inFridge?' · '+esc(nt('planInFridge')):''}${inList.has(lbl)?' · '+esc(nt('planOnList')):''}</small></div>${x.inFridge||inList.has(lbl)?'<span class="plan-check"><svg><use href="#i-check"/></svg></span>':`<button type="button" class="shop-add" data-plan-buy="${esc(x.w)}" data-plan-q="${esc(x.q)}" aria-label="${esc(lbl)}"><svg><use href="#i-plus"/></svg></button>`}</div>`}).join(''):`<p class="shop-empty">${esc(nt('planToBuyEmpty'))}</p>`;const totalEl=$('#planTotal');if(totalEl)totalEl.textContent=meals.length?`${meals.length} ${meals.length===1?esc(nt('meal')):esc(nt('meals'))}`:'';const allBtn=$('#planAddAll');if(allBtn)allBtn.hidden=!rows.some(x=>!x.inFridge&&!inList.has(ingLabel(x.w)));bindPlan()}
function swNotify(body,tag){try{const opts={body,icon:'assets/icon.svg',tag};if('serviceWorker'in navigator){navigator.serviceWorker.ready.then(r=>r.showNotification('Svalna',opts)).catch(()=>{try{new Notification('Svalna',opts)}catch(e){}})}else{new Notification('Svalna',opts)}}catch(e){}}
async function checkDailySummary(){if(!state||!('Notification'in window)||Notification.permission!=='granted'||!state.settings.notify)return;const today=iso(new Date());if((state.notified||{}).daily===today)return;const w=state.settings.warning||3;const due=state.items.filter(x=>x.expiry&&daysLeft(x)<=w).sort((a,b)=>daysLeft(a)-daysLeft(b));if(!due.length)return;const near=due.filter(x=>daysLeft(x)>=0),exp=due.filter(x=>daysLeft(x)<0);let body='';if(near.length)body=nt('dailyBody')+' '+near.slice(0,4).map(x=>x.name).join(', ');else if(exp.length)body=nt('dailyExpired')+' '+exp.slice(0,4).map(x=>x.name).join(', ');if(!body)return;swNotify(body,'svalna-daily');(state.notified=state.notified||{}).daily=today;suppressCloudSave=true;try{await save()}finally{suppressCloudSave=false}}
function updateScanUI(){
  if(!state)return;
  const note=$('#barcodeNote');
  if(note&&!note.hidden)note.textContent=nt('scanStatus');
  setBarcodeButtonState(scanning?'scanning':'idle');
  // Update other static scan labels
  const orMap={en:'or add without barcode',sv:'eller lägg till utan streckkod',es:'o añadir sin código de barras',tr:'ya da barkod olmadan ekle'};
  txt('#scanOrLabel',orMap[state.settings.language]||orMap.en);
  const camMap={en:'Camera',sv:'Kamera',es:'Cámara',tr:'Kamera'};
  const galMap={en:'Gallery',sv:'Galleri',es:'Galería',tr:'Galeri'};
  const camSubMap={en:'Take a photo',sv:'Ta en bild',es:'Hacer una foto',tr:'Fotoğraf çek'};
  const galSubMap={en:'Choose an image',sv:'Välj en bild',es:'Elegir una imagen',tr:'Görsel seç'};
  txt('#captureCamLabel',camMap[state.settings.language]||camMap.en);
  txt('#captureGalLabel',galMap[state.settings.language]||galMap.en);
  txt('#captureCamSub',camSubMap[state.settings.language]||camSubMap.en);
  txt('#captureGalSub',galSubMap[state.settings.language]||galSubMap.en);
}
function updateOnboardText(){if(!state)return;const step=i=>nt('onbStep').replace('%d',String(i)).replace('%d','4');txt('#onbWelcome',nt('onbWelcome'));txt('#onbLead',nt('onbLead'));txt('#onbLangTitle',nt('onbLangTitle'));txt('#onbLangHelp',nt('onbLangHelp'));txt('#onbTempTitle',nt('onbTempTitle'));txt('#onbTempHelp',nt('onbTempHelp'));txt('#onbWarnTitle',nt('onbWarnTitle'));txt('#onbWarnHelp',nt('onbWarnHelp'));txt('#onbNotifyTitle',nt('onbNotifyTitle'));txt('#onbNotifyHelp',nt('onbNotifyHelp'));txt('#onbNotifyLabel',nt('onbNotifyLabel'));for(let i=1;i<=4;i++)txt('#onbStep'+i,step(i));btn('#onbBack',nt('onbBack'));btn('#onbNext',nt('onbNext'));btn('#onbStart',nt('onbStart'))}
let onbStep=0,onb={language:null,temp:4,warn:3,notify:false};
function showOnbStep(i){onbStep=Math.max(0,Math.min(4,i));$$('#onboardingDialog .onboard-step').forEach((s,j)=>s.classList.toggle('active',j===onbStep));$('#onbBack').hidden=onbStep===0;$('#onbNext').hidden=onbStep===4;$('#onbStart').hidden=onbStep!==4;$$('.onboard-langs button').forEach(b=>b.classList.toggle('active',(onb.language||state.settings.language)===b.dataset.lang));$('#onbTempRange').value=onb.temp;$('#onbTempOut').textContent=onb.temp+'°C';$('#onbWarnRange').value=onb.warn;$('#onbWarnOut').textContent=`${onb.warn} ${onb.warn===1?t('day'):t('days')}`;$('#onbNotify').checked=onb.notify}
function initOnboarding(){const dlg=$('#onboardingDialog');if(!dlg||!state||state.settings.onboarded)return;onb={language:state.settings.language,temp:state.settings.temperature,warn:state.settings.warning,notify:state.settings.notify};updateOnboardText();showOnbStep(0);dlg.showModal()}
async function finishOnboarding(){if(onb.language)state.settings.language=onb.language;state.settings.temperature=onb.temp;state.settings.warning=onb.warn;state.settings.onboarded=true;if('Notification'in window&&onb.notify){try{const p=await Notification.requestPermission();state.settings.notify=p==='granted'}catch(e){state.settings.notify=false}}else{state.settings.notify=false}suppressCloudSave=true;try{await save()}finally{suppressCloudSave=false}$('#onboardingDialog').close();render();toast(nt('onbDone'));checkReminders()}
function bindOnboarding(){$$('.onboard-langs button').forEach(b=>b.onclick=()=>{onb.language=b.dataset.lang;state.settings.language=b.dataset.lang;updateOnboardText();applyLanguage();showOnbStep(onbStep)});const tr=$('#onbTempRange');if(tr)tr.oninput=e=>{onb.temp=+e.target.value;$('#onbTempOut').textContent=e.target.value+'°C'};const wr=$('#onbWarnRange');if(wr)wr.oninput=e=>{onb.warn=+e.target.value;$('#onbWarnOut').textContent=`${e.target.value} ${+e.target.value===1?t('day'):t('days')}`};$('#onbNotify')?.addEventListener('change',e=>{onb.notify=e.target.checked});$('#onbNext')?.addEventListener('click',()=>showOnbStep(onbStep+1));$('#onbBack')?.addEventListener('click',()=>showOnbStep(onbStep-1));$('#onbStart')?.addEventListener('click',finishOnboarding)}
function bindFeatures(){
  $$('.shop-tab').forEach(b=>b.onclick=()=>{
    shopTab=b.dataset.shopTab;
    $$('.shop-tab').forEach(x=>x.classList.toggle('active',x===b));
    const lv=$('#shopListView'),pv=$('#shopPlanView');
    if(lv)lv.hidden=shopTab!=='list';
    if(pv)pv.hidden=shopTab!=='plan';
    if(shopTab==='plan')renderPlan();
  });
  $('#barcodeButton')?.addEventListener('click',()=>{if(scanning)stopBarcodeScan();else startBarcodeScan()});
  $('#actorInput')?.addEventListener('change',e=>{state.settings.actor=e.target.value.trim().slice(0,20);save().then(()=>{renderActivity();toast(t('saved'))})});
  bindOnboarding();

  // Auto-start camera when scan view becomes active — REMOVED
  // User must tap the barcode button explicitly for a cleaner UX
}
/* =====================================================================
   FEATURE 3: OCR — read best-before date from photo using Tesseract.js
   ===================================================================== */
async function autoOCRInForm(imageSource){
 if(!$('#itemDialog')?.open)return;
 const modeEl=$('input[name=dateMode]:checked');if(modeEl&&modeEl.value!=='printed')return;
 const button=$('#ocrDateBtn');if(button)button.disabled=true;
 setOcrStatus('loading',t('ocrReading'));
 try{const result=await recognizeDateFromImage(imageSource);if(result.ok&&$('#itemDialog')?.open){$('#expiryDate').value=result.date;setOcrStatus('success',`${t('ocrFound')} ${result.date}`)}else if($('#itemDialog')?.open)setOcrStatus('error',result.reason==='load'?t('ocrFailed'):t('ocrNotFound'))}
 catch{if($('#itemDialog')?.open)setOcrStatus('error',t('ocrFailed'))}
 finally{if(button)button.disabled=false}
}

async function runOCR() {
  if (!pendingPhoto) {
    setOcrStatus('error', t('ocrNoPhoto') || 'Add a photo first.');
    return;
  }
  await autoOCRInForm(pendingPhoto);
}

function setOcrStatus(type, message) {
  const el = $('#ocrStatus');
  if (!el) return;
  el.hidden = false;
  el.className = `ocr-status ${type}`;
  el.innerHTML = type === 'loading'
    ? `<span class="ocr-spinner"></span><span>${esc(message)}</span>`
    : `<span>${esc(message)}</span>`;
}

/* =====================================================================
   FEATURE 4: Web Push via VAPID + Firebase Messaging (optional)
   We use the existing Notification API but add proper VAPID subscribe
   so the SW can receive push events even when app is closed.
   ===================================================================== */
// VAPID public key — can be replaced with a real key from Firebase console
const VAPID_PUBLIC_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjZJXfpTX1B9UuJKzPhQvWdC1-Bro';

async function subscribeToPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.pushManager.getSubscription();
    if (existing) return existing;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });
    return sub;
  } catch (e) {
    console.warn('Push subscribe:', e);
    return null;
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

// Override requestNotifications to also set up push subscription
const _origRequestNotifications = requestNotifications;
async function requestNotificationsWithPush() {
  await _origRequestNotifications();
  if (state?.settings?.notify && Notification.permission === 'granted') {
    await subscribeToPush();
  }
}

/* =====================================================================
   FEATURE 5: Drag-to-move — long-press on item card opens location picker
   ===================================================================== */
let dragItemId = null;
let longPressTimer = null;
let dragStartPoint = null;
let longPressTriggered = false;
let suppressItemClick = false;

function initDragToMove() {
  document.addEventListener('pointerdown', onItemPointerDown);
  document.addEventListener('pointermove', onItemPointerMove);
  document.addEventListener('pointerup', onItemPointerUp);
  document.addEventListener('pointercancel', onItemPointerUp);
  document.addEventListener('click', e => {
    if (suppressItemClick && e.target.closest('[data-item]')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressItemClick = false;
    }
  }, true);
  $$('.drag-zone').forEach(zone => zone.addEventListener('click', () => {
    if (dragItemId) applyDragMove(zone.dataset.loc);
  }));
  $('#dragCancel')?.addEventListener('click', closeDragOverlay);
}

function onItemPointerDown(e) {
  const card = e.target.closest('[data-item]');
  if (!card) return;
  dragItemId = card.dataset.item;
  dragStartPoint = {x:e.clientX,y:e.clientY};
  longPressTriggered = false;
  longPressTimer = setTimeout(() => {
    longPressTriggered = true;
    card.classList.add('dragging');
    openDragOverlay();
  }, 500);
}

function onItemPointerUp() {
  if(longPressTriggered){suppressItemClick=true;setTimeout(()=>{suppressItemClick=false},0)}
  longPressTriggered=false;
  cancelLongPress();
}

function onItemPointerMove(e) {
  if(!dragStartPoint||!longPressTimer)return;
  if(Math.hypot(e.clientX-dragStartPoint.x,e.clientY-dragStartPoint.y)>10)cancelLongPress();
}

function cancelLongPress() {
  clearTimeout(longPressTimer);
  longPressTimer = null;
  dragStartPoint = null;
  $$('.item-card.dragging, .priority-card.dragging').forEach(c => c.classList.remove('dragging'));
}

function openDragOverlay() {
  const overlay = $('#dragOverlay');
  if (!overlay) return;
  // Update labels from current language
  const v = V[state.settings.language] || V.en;
  txt('#dragOverlayLabel', t('dragOverlayLabel') || 'Move to shelf');
  txt('#dzTopLabel', v.locations.top);
  txt('#dzMiddleLabel', v.locations.middle);
  txt('#dzDoorLabel', v.locations.door);
  txt('#dzCrisperLabel', v.locations.crisper);
  txt('#dzFreezerLabel', v.locations.freezer || t('locFreezer'));
  txt('#dzPantryLabel', v.locations.pantry || t('locPantry'));
  // Highlight current location
  const item = state.items.find(x => x.id === dragItemId);
  $$('.drag-zone').forEach(z => z.classList.toggle('drag-over', item && z.dataset.loc === item.location));
  overlay.hidden = false;
}

function closeDragOverlay() {
  $('#dragOverlay').hidden = true;
  dragItemId = null;
  longPressTriggered = false;
  cancelLongPress();
}

async function applyDragMove(newLocation) {
  const item = state.items.find(x => x.id === dragItemId);
  if (item && item.location !== newLocation) {
    item.location = newLocation;
    markDirty([item.id]);
    logActivity('edited', item.name);
    await save();
    render();
    const v = V[state.settings.language] || V.en;
    toast(`${item.name} → ${v.locations[newLocation]}`);
  }
  closeDragOverlay();
}

/* =====================================================================
   FEATURE 6: Statistics view — SVG bar chart + category breakdown
   ===================================================================== */
let statsPeriod = 'weeks'; // 'weeks' | 'months'

function renderStatsView(){if(!state)return;state._statsPeriod=statsPeriod;renderStatsModule(state,t('categories'),t('ideasEmpty'))}

/* =====================================================================
   Wire up new features into init flow
   ===================================================================== */
let qrStream=null,qrLoopTimer=null,qrScanning=false,qrJoining=false;
async function startHouseholdQRScan(){const dialog=$('#qrScanDialog'),video=$('#qrScanVideo');if(!dialog||!video)return;try{qrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});video.srcObject=qrStream;await video.play();qrScanning=true;if(!dialog.open)dialog.showModal();scanHouseholdQRLoop()}catch{toast(nt('cameraDenied'))}}
async function scanHouseholdQRLoop(){if(!qrScanning||qrJoining)return;const video=$('#qrScanVideo');const code=await detectBarcode(video,true);if(code){qrJoining=true;const joined=await window.SvalnaCloud?.joinByCode?.(code);qrJoining=false;if(joined){stopHouseholdQRScan();$('#qrScanDialog').close();return}}qrLoopTimer=setTimeout(scanHouseholdQRLoop,350)}
function stopHouseholdQRScan(){qrScanning=false;qrJoining=false;clearTimeout(qrLoopTimer);qrLoopTimer=null;if(qrStream){qrStream.getTracks().forEach(x=>x.stop());qrStream=null}const video=$('#qrScanVideo');if(video)video.srcObject=null}
function initHouseholdQR(){
 $('#toggleHouseholdQR')?.addEventListener('click',()=>{const box=$('#householdQRBox');if(!box)return;const open=box.hidden;box.hidden=!open;if(open){const code=state.household?.code||'';$('#householdQRMount').innerHTML=renderQRCodeSVG(code)} });
 $('#scanHouseholdQR')?.addEventListener('click',startHouseholdQRScan);$('#closeQRScan')?.addEventListener('click',()=>{stopHouseholdQRScan();$('#qrScanDialog')?.close()});$('#qrScanDialog')?.addEventListener('close',stopHouseholdQRScan);
}
function initNewFeatures() {
  // Feature 3: OCR button
  $('#ocrDateBtn')?.addEventListener('click', () => {
    if (!pendingPhoto) { toast(t('ocrNoPhoto') || 'Take a photo first.'); return; }
    runOCR();
  });

  // Feature 4: override notification button to also subscribe push
  if ($('#notificationButton')) {
    $('#notificationButton').onclick = requestNotificationsWithPush;
  }

  // Feature 5: drag-to-move
  initDragToMove();
  initHouseholdQR();
  // Re-init drag listeners when inventory re-renders (delegated on static parents so this is fine)

  // Feature 6: stats period toggle
  $('#statsPeriodWeeks')?.addEventListener('click', () => {
    statsPeriod = 'weeks';
    $$('.stats-period-toggle .filter').forEach(b => b.classList.toggle('active', b.dataset.period === 'weeks'));
    renderStatsView();
  });
  $('#statsPeriodMonths')?.addEventListener('click', () => {
    statsPeriod = 'months';
    $$('.stats-period-toggle .filter').forEach(b => b.classList.toggle('active', b.dataset.period === 'months'));
    renderStatsView();
  });

  // Render stats when navigating to stats view (delegate on all [data-view="stats"] buttons)
  document.querySelectorAll('[data-view="stats"]').forEach(btn => {
    btn.addEventListener('click', () => setTimeout(renderStatsView, 50));
  });

  // OCR i18n labels
  const ocrLabelMap = { en: 'Read date from photo', sv: 'Läs datum från bild', es: 'Leer fecha de la foto', tr: 'Fotoğraftan tarihi oku' };
  if ($('#ocrDateLabel')) {
    const updateOcrLabel = () => txt('#ocrDateLabel', ocrLabelMap[state?.settings?.language] || ocrLabelMap.en);
    updateOcrLabel();
    document.addEventListener('svalna:langchange', updateOcrLabel);
  }
}

init().then(() => {
  window.SvalnaCloud?.init?.(window.SvalnaBridge);
  initNewFeatures();
}).catch(console.error);
})();

