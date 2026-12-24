(()=>{
const {ads,conversions}=window.REPORT_DATA;
for(const ad of ads){const preview=window.REPORT_PREVIEWS?.[`${ad.platform}|${ad.name}`];if(preview){ad.previewUrl=preview.url;ad.previewType=preview.type;ad.previewPoster=preview.poster||null}}
const launch='2026-12-21';let currentView='SUMMARY';
const startInput=document.getElementById('date-start'),endInput=document.getElementById('date-end');let appliedStart='',appliedEnd='';
function yesterdaySeoul(){const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const d=new Date(`${today}T00:00:00Z`);d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
function resetDates(){startInput.value=launch;endInput.value=[...ads,...conversions].reduce((latest,r)=>r.date>latest?r.date:latest,launch)}
resetDates();appliedStart=startInput.value;appliedEnd=endInput.value;
const inRange=(r,from,to)=>r.date>=from&&r.date<=to;
const n=new Intl.NumberFormat('ko-KR');
const f=v=>v==null?'—':n.format(Math.round(v));
const money=v=>v==null?'—':`${f(v)}원`;
const pct=(a,b)=>b?`${(a/b*100).toFixed(2)}%`:'—';
const split=name=>{const p=name.split('_');return {target:(p[2]||'미분류').replace('금융제테크','금융재테크'),creative:p.slice(3).join('_')||'미분류'}};
const escape=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const empty=()=>({impressions:0,clicks:0,spend:0,signups:0,hasAds:false,hasD:false,incompleteMedia:false,internal:null,previewUrl:null,previewType:null,previewPoster:null,previewSpend:-1});
function missingMedia(platform,from,to){const dates=new Set(ads.filter(r=>r.platform===platform&&inRange(r,from,to)).map(r=>r.date));return [...new Set(conversions.filter(r=>r.platform===platform&&inRange(r,from,to)&&!dates.has(r.date)).map(r=>r.date))].sort()}
function aggregate(platform,kind,from=startInput.value,to=endInput.value){
  const by=new Map();const entry=(p,key)=>{const id=p+'|'+key;if(!by.has(id))by.set(id,{...empty(),platform:p,key});return by.get(id)};
  ads.filter(r=>(!platform||r.platform===platform)&&inRange(r,from,to)).forEach(r=>{const key=kind?split(r.name)[kind]:r.platform;const x=entry(r.platform,key);x.impressions+=r.impressions;x.clicks+=r.clicks;x.spend+=r.spend;x.hasAds=true;if(kind==='creative'&&r.previewUrl&&r.spend>=x.previewSpend){x.previewUrl=r.previewUrl;x.previewType=r.previewType||r.platform;x.previewPoster=r.previewPoster||null;x.previewSpend=r.spend}});
  conversions.filter(r=>(!platform||r.platform===platform)&&inRange(r,from,to)).forEach(r=>{const key=kind?split(r.name)[kind]:r.platform;const x=entry(r.platform,key);x.signups+=r.signups;x.hasD=true});
  return [...by.values()].map(x=>({...x,incompleteMedia:missingMedia(x.platform,from,to).length>0})).sort((a,b)=>a.platform.localeCompare(b.platform)||b.spend-a.spend||a.key.localeCompare(b.key));
}
function combine(rows){return rows.reduce((a,x)=>({impressions:a.impressions+x.impressions,clicks:a.clicks+x.clicks,spend:a.spend+x.spend,signups:a.signups+x.signups,hasAds:a.hasAds||x.hasAds,hasD:a.hasD||x.hasD,incompleteMedia:a.incompleteMedia||x.incompleteMedia}),empty())}
const badge=p=>`<span class="badge ${p==='TIKTOK'?'tiktok':''}">${p==='TIKTOK'?'TikTok':'Meta'}</span>`;
const cost=r=>r.hasAds?r.spend*1.21:null;
function cells(r,showInternalCac=false){return `<td>${r.hasAds?f(r.impressions):'—'}</td><td>${r.hasAds?f(r.clicks):'—'}</td><td>${r.hasAds?pct(r.clicks,r.impressions):'—'}</td><td>${r.hasAds&&r.clicks?money(cost(r)/r.clicks):'—'}</td><td><strong>${money(cost(r))}</strong></td><td>${r.hasD?f(r.signups):'—'}</td><td>${r.hasD&&r.signups&&r.hasAds&&!r.incompleteMedia?money(cost(r)/r.signups):'—'}</td>`}
function render(view){
 currentView=view;
 const platform=view==='SUMMARY'?null:view;const channel=aggregate(platform,null,appliedStart,appliedEnd),total=combine(channel),creative=aggregate(platform,'creative',appliedStart,appliedEnd),target=aggregate(platform,'target',appliedStart,appliedEnd);
 document.querySelectorAll('.nav').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 document.getElementById('page-title').textContent=platform?`신한 슈퍼SOL | ${platform==='META'?'Meta':'TikTok'}`:'신한 슈퍼SOL | Summary';
 document.getElementById('page-subtitle').textContent=platform?'소재와 타겟별 캠페인 성과를 확인하세요.':'메타와 틱톡의 캠페인 성과를 한눈에 살펴보세요.';
 document.getElementById('overview-title').textContent=platform?`${platform==='META'?'Meta':'TikTok'} 주요 성과`:'전체 성과';
 document.getElementById('daily-unit').textContent=platform?`${platform} 일간 성과`:'메타 + 틱톡 합산';
 const cards=[['광고비',money(cost(total)),'VAT·마크업 포함',true],['노출',total.hasAds?`${f(total.impressions)}회`:'—',`평균 CPM ${total.impressions?money(cost(total)/total.impressions*1000):'—'}`],['클릭',total.hasAds?`${f(total.clicks)}회`:'—',`평균 CPC ${total.clicks?money(cost(total)/total.clicks):'—'}`],['디파이너리 가입',total.hasD?`${f(total.signups)}건`:'—',`CAC ${total.signups&&total.hasAds&&!total.incompleteMedia?money(cost(total)/total.signups):'—'}`]];
 document.getElementById('cards').innerHTML=cards.map(c=>`<div class="card ${c[3]?'highlight':''}"><div class="card-label">${c[0]}</div><div class="card-value">${c[1]}</div><div class="card-sub">${c[2]}</div></div>`).join('');
 document.getElementById('channel-body').innerHTML=channel.map(r=>`<tr><td>${badge(r.platform)}</td>${cells(r,true)}</tr>`).join('');
 document.getElementById('creative-body').innerHTML=creative.map(r=>`<tr><td>${badge(r.platform)}</td><td>${r.previewUrl?`<button class="creative-preview-trigger" type="button" data-preview="${escape(r.previewUrl)}" data-preview-type="${escape(r.previewType)}" data-preview-poster="${escape(r.previewPoster||'')}" aria-label="${escape(r.key)} 소재 미리보기">${escape(r.key)}<span aria-hidden="true"> ▷</span></button>`:`<strong>${escape(r.key)}</strong>`}</td>${cells(r,true)}</tr>`).join('');
 document.getElementById('target-body').innerHTML=target.map(r=>`<tr><td>${badge(r.platform)}</td><td><strong>${escape(r.key)}</strong></td>${cells(r,true)}</tr>`).join('');
 const dates=[...new Set([...ads,...conversions].filter(r=>(!platform||r.platform===platform)&&inRange(r,appliedStart,appliedEnd)).map(r=>r.date))].sort();
 document.getElementById('daily-body').innerHTML=dates.length?dates.map(d=>{const day=combine(aggregate(platform,null,d,d));return `<tr><td><strong>${d.replaceAll('-','.')}</strong></td>${cells(day,true)}</tr>`}).join(''):'<tr><td colspan="8">선택한 기간에 반영된 데이터가 없습니다.</td></tr>';
 document.getElementById('total-spend').textContent=money(cost(total));
 document.getElementById('bars').innerHTML=channel.map(r=>`<div class="bar-row"><span>${r.platform==='META'?'Meta':'TikTok'}</span><div class="bar-track"><div class="bar-fill ${r.platform==='TIKTOK'?'tiktok':''}" style="width:${total.spend?(r.spend/total.spend*100).toFixed(3):0}%"></div></div><span class="bar-number">${money(cost(r))}</span></div>`).join('');
 const latest=[...ads,...conversions].reduce((a,r)=>r.date>a?r.date:a,'');const missing=(platform?[platform]:['META','TIKTOK']).flatMap(p=>missingMedia(p,appliedStart,appliedEnd).map(d=>`${p==='META'?'메타':'틱톡'} ${d}`));document.getElementById('data-status').textContent=missing.length?`매체 데이터 미반영: ${missing.join(', ')} · 광고비는 반영분만, CAC는 미표시`:(appliedEnd>latest?`데이터 반영: ${latest}까지 · 이후 미반영`:`데이터 반영: ${latest}까지`);
 document.querySelector('.chart-aside small').textContent=`${appliedStart} ~ ${appliedEnd}`;
 document.getElementById('platform-section').style.display=platform?'none':'';document.getElementById('chart-section').style.display='none';
 document.getElementById('creative-section').style.display=platform?'':'none';document.getElementById('target-section').style.display=platform?'':'none';
}
const sidebar=document.getElementById('sidebar'),toggle=document.getElementById('sidebar-toggle');
function setCollapsed(value){sidebar.classList.toggle('collapsed',value);toggle.setAttribute('aria-expanded',String(!value));toggle.setAttribute('aria-label',value?'메뉴 펼치기':'메뉴 접기');toggle.title=value?'메뉴 펼치기':'메뉴 접기';toggle.firstElementChild.textContent=value?'›':'‹';try{localStorage.setItem('shinhan-sidebar-collapsed',value?'1':'0')}catch{}}
try{setCollapsed(localStorage.getItem('shinhan-sidebar-collapsed')==='1')}catch{setCollapsed(false)}
toggle.addEventListener('click',()=>setCollapsed(!sidebar.classList.contains('collapsed')));
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>render(b.dataset.view)));
document.getElementById('date-apply').addEventListener('click',()=>{if(!startInput.value||!endInput.value||startInput.value>endInput.value){document.getElementById('data-status').textContent='시작일과 종료일을 확인해 주세요.';return}appliedStart=startInput.value;appliedEnd=endInput.value;render(currentView)});
document.getElementById('date-reset').addEventListener('click',()=>{resetDates();appliedStart=startInput.value;appliedEnd=endInput.value;render(currentView)});
const preview=document.getElementById('creative-preview');let hidePreviewTimer;
function closePreview(){clearTimeout(hidePreviewTimer);preview.hidden=true;preview.innerHTML=''}
function showPreview(button){clearTimeout(hidePreviewTimer);const url=button.dataset.preview;if(!url)return;const safe=url.startsWith('https://')?url:'';if(!safe)return;const isVideo=button.dataset.previewType==='TIKTOK';preview.innerHTML=isVideo?`<div class="preview-heading">${escape(button.textContent.trim())}</div><video src="${escape(safe)}"${button.dataset.previewPoster?` poster="${escape(button.dataset.previewPoster)}"`:''} controls autoplay muted loop playsinline></video><a href="${escape(safe)}" target="_blank" rel="noopener noreferrer">영상이 재생되지 않으면 새 창에서 열기 ↗</a>`:`<div class="preview-heading">${escape(button.textContent.trim())}</div><iframe src="${escape(safe)}" title="${escape(button.textContent.trim())} Meta 광고 미리보기" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="no-referrer"></iframe><a href="${escape(safe)}" target="_blank" rel="noopener noreferrer">Meta 광고 미리보기 새 창에서 열기 ↗</a>`;preview.hidden=false;const rect=button.getBoundingClientRect(),width=Math.min(340,window.innerWidth-24);preview.style.width=`${width}px`;const left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12));const top=rect.bottom+12+360<window.innerHeight?rect.bottom+10:Math.max(12,rect.top-365);preview.style.left=`${left}px`;preview.style.top=`${top}px`;const video=preview.querySelector('video');if(video)video.play().catch(()=>{});}
document.getElementById('creative-body').addEventListener('pointerover',event=>{const button=event.target.closest('.creative-preview-trigger');if(button)showPreview(button)});
document.getElementById('creative-body').addEventListener('pointerout',event=>{if(event.target.closest('.creative-preview-trigger'))hidePreviewTimer=setTimeout(closePreview,180)});
document.getElementById('creative-body').addEventListener('focusin',event=>{const button=event.target.closest('.creative-preview-trigger');if(button)showPreview(button)});
document.getElementById('creative-body').addEventListener('focusout',()=>{hidePreviewTimer=setTimeout(closePreview,180)});
preview.addEventListener('pointerenter',()=>clearTimeout(hidePreviewTimer));preview.addEventListener('pointerleave',()=>hidePreviewTimer=setTimeout(closePreview,180));
document.addEventListener('keydown',event=>{if(event.key==='Escape')closePreview()});window.addEventListener('scroll',closePreview,{passive:true});window.addEventListener('resize',closePreview);
render('SUMMARY');
})();
