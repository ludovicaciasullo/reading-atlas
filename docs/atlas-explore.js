"use strict";
let timelinePick=null,libraryMode='covers';
const mapRegions={world:[0,0,1000,432],europe:[448,19,170,114],americas:[42,14,420,414],africa:[444,92,203,244],asia:[555,15,445,260],oceania:[762,253,238,175]};
const mapRegionNames={world:'World',europe:'Europe',americas:'Americas',africa:'Africa',asia:'Asia',oceania:'Oceania'};
function publicationTimeline(arr){
 const known=arr.filter(b=>Number.isFinite(Number(b.publication))&&Number(b.publication)>0),unknown=arr.filter(b=>!Number.isFinite(Number(b.publication))||Number(b.publication)<=0);
 if(!known.length&&!unknown.length)return empty();
 const min=known.length?Math.min(...known.map(b=>Number(b.publication))):0,max=known.length?Math.max(...known.map(b=>Number(b.publication))):0,step=max-min>1000?100:max-min>500?50:10,first=Math.floor(min/step)*step,last=Math.floor(max/step)*step,counts=new Map;
 known.forEach(b=>{const p=Math.floor(Number(b.publication)/step)*step;counts.set(p,(counts.get(p)||0)+1)});
 const decades=known.length?Array.from({length:(last-first)/step+1},(_,i)=>first+i*step):[],highest=Math.max(1,...counts.values());
 const labelFor=p=>String(p);
 const timeline=decades.length?'<div class="timeline-scroll"><div class="timeline-chart" style="--periods:'+decades.length+'"><div class="timeline-axis"><span>'+fmt(highest)+'</span><span>'+fmt(Math.round(highest/2))+'</span><span>0</span></div><div class="timeline-bars">'+decades.map((p,i)=>{const n=counts.get(p)||0,selected=String(p)===String(timelinePick);return '<div class="timeline-period"><button type="button" class="timeline-bar '+(selected?'chosen':'')+'" data-timeline="'+p+'" title="'+p+'–'+(p+step-1)+': '+fmt(n)+' books" aria-label="'+p+'–'+(p+step-1)+', '+fmt(n)+' books" '+(n?'':'disabled')+'><span class="timeline-column" style="height:'+(n/highest*100).toFixed(2)+'%"></span><span class="timeline-number">'+(n&&selected?fmt(n):'')+'</span></button><span class="timeline-label">'+(i===0||i===decades.length-1||(p%50===0&&last-p>=30&&p-first>=30)?labelFor(p):'')+'</span></div>'}).join('')+'</div></div></div>':empty('No recorded original publication years.');
 const active=timelinePick==='unknown'?unknown:timelinePick!==null?known.filter(b=>Math.floor(Number(b.publication)/step)*step===Number(timelinePick)):[];
 const detail=active.length?'<div class="timeline-detail"><div class="timeline-detail-head"><strong>'+esc(timelinePick==='unknown'?'Unknown publication year':timelinePick+'–'+(Number(timelinePick)+step-1))+' · '+fmt(active.length)+' books</strong><button class="small outline" data-timeline="clear">Close selection</button></div><div class="timeline-books">'+[...active].sort((a,b)=>(a.publication||0)-(b.publication||0)||a.title.localeCompare(b.title)).map(b=>'<button class="timeline-book" data-book="'+esc(b.id)+'"><span>'+esc(b.publication||'—')+'</span><span><strong>'+esc(b.title)+'</strong><small>'+esc(b.author)+'</small></span></button>').join('')+'</div></div>':'';
 return '<div class="timeline-meta"><span><strong>'+fmt(known.length)+'</strong> books with known publication years'+(known.length?' · '+min+'–'+max:'')+'</span>'+(unknown.length?'<button type="button" class="small outline" data-timeline="unknown">'+fmt(unknown.length)+' unknown</button>':'')+'</div>'+timeline+'<p class="map-legend">Each bar represents '+step+' publication years. Select a period to explore its titles.</p>'+detail;
}
const coverStorage='reading-atlas-cover-cache-v1';
let coverCache={};try{coverCache=JSON.parse(localStorage.getItem(coverStorage)||'{}')||{}}catch{}
const coverPending=new Map;
let coverJobs=[],coverRunning=0,coverObserver,coverCatalogPaused=false;
const coverLabel='Catalog cover; alternate edition possible';
const safeCoverURL=u=>typeof u==='string'&&/^https:\/\//i.test(u)?u:'';
const coverIdentity=b=>[b.id,b.isbn||'',b.title,b.author,b.coverUrl||''].join('|');
function coverMarkup(b,i=0){
 const local=typeof atlasCoverHints!=='undefined'&&(atlasCoverHints[String(b.id)]||atlasCoverHints[b.inventoryId]),hint=local&&!safeCoverURL(b.coverUrl)?local:null;
 return '<span class="cover cover-fallback-'+(Math.abs(Number(i)||0)%5)+'" data-cover-book="'+esc(b.id)+'" '+(hint?'data-cover-initialized="1" title="'+esc(hint.label)+'"':'title="Cover lookup"')+'><strong>'+esc(b.title)+'</strong><small>'+esc(b.author)+'</small>'+(hint?'<img loading="lazy" src="'+esc(hint.url)+'" alt="">':'<span class="cover-status">Cover lookup</span>')+'</span>';
}
function coverImg(url){return new Promise(resolve=>{if(!safeCoverURL(url)){resolve(false);return}const img=new Image();let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);resolve(ok)};const timer=setTimeout(()=>finish(false),7500);img.onload=()=>finish(img.naturalWidth>10&&img.naturalHeight>10);img.onerror=()=>finish(false);img.referrerPolicy='no-referrer';img.src=url})}
function coverNorm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function titleAuthorMatch(b,title,authors){let title0=coverNorm(b.title.replace(/\s*\([^)]*#\d+[^)]*\)\s*$/,'')),t=coverNorm(title),a=coverNorm(b.author),last=a.split(' ').at(-1);const titleOK=t===title0||(title0.length>7&&(t.startsWith(title0+' ')||title0.startsWith(t+' '))&&t.length>7);return titleOK&&[].concat(authors||[]).some(v=>{const va=coverNorm(v);return va===a||(last.length>2&&va.split(' ').includes(last))})}
async function catalogJSON(url){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),6500);try{const r=await fetch(url,{signal:ctrl.signal,referrerPolicy:'no-referrer'});if(r.status===429){coverCatalogPaused=true;return null}return r.ok?await r.json():null}catch{return null}finally{clearTimeout(timer)}}
async function findCover(b){
 const key=coverIdentity(b),cached=coverCache[key];
 if(safeCoverURL(b.coverUrl)&&await coverImg(b.coverUrl))return {url:b.coverUrl,label:'Custom cover'};
 if(cached?.url&&await coverImg(cached.url))return cached;
 if(coverCatalogPaused)return null;
 const isbn=String(b.isbn||'').replace(/[^0-9X]/gi,'');
 if(isbn&&await coverImg('https://covers.openlibrary.org/b/isbn/'+encodeURIComponent(isbn)+'-M.jpg?default=false'))return {url:'https://covers.openlibrary.org/b/isbn/'+encodeURIComponent(isbn)+'-M.jpg?default=false',label:'ISBN cover · Open Library'};
 const title=b.title.replace(/\s*\([^)]*#\d+[^)]*\)\s*$/,'');
 const q='https://openlibrary.org/search.json?title='+encodeURIComponent(title)+'&author='+encodeURIComponent(b.author)+'&fields=title,author_name,cover_i&limit=6';
 const data=await catalogJSON(q);
 for(const d of (data?.docs||[]).filter(d=>d.cover_i&&titleAuthorMatch(b,d.title,d.author_name))){const url='https://covers.openlibrary.org/b/id/'+d.cover_i+'-M.jpg?default=false';if(await coverImg(url))return {url,label:coverLabel+' · Open Library'}}
 return null;
}
function displayCover(el,res){if(!el.isConnected)return;const status=el.querySelector('.cover-status');if(res){const img=document.createElement('img');img.alt='';img.referrerPolicy='no-referrer';const big=el.closest('.editor-cover')?res.url.replace(/^(https:\/\/covers\.openlibrary\.org\/.*)-M\.jpg/,'$1-L.jpg'):res.url;img.src=big;img.onerror=()=>{if(big!==res.url&&img.src===big){img.src=res.url;return}img.remove();if(status)status.textContent='Cover unavailable'};el.appendChild(img);el.title=res.label;if(status)status.remove()}else{el.title='No matching catalog cover found. You can edit the record and supply a cover URL.';if(status)status.textContent='Cover unavailable'}}
function queueCover(el){
  const b=books.find(b=>String(b.id)===el.dataset.coverBook);if(!b)return;
  const key=coverIdentity(b);if(!coverPending.has(key)){let resolve;const promise=new Promise(r=>resolve=r);coverPending.set(key,promise);coverJobs.push({b,key,resolve});pumpCovers()}
  coverPending.get(key).then(res=>displayCover(el,res));
}
function pumpCovers(){while(coverRunning<3&&coverJobs.length){const {b,key,resolve}=coverJobs.shift();coverRunning++;findCover(b).then(res=>{if(res){coverCache[key]=res;try{localStorage.setItem(coverStorage,JSON.stringify(coverCache))}catch{}}resolve(res)}).catch(()=>resolve(null)).finally(()=>{coverRunning--;setTimeout(pumpCovers,250)})}}
function initCovers(root=document){
 const els=[...root.querySelectorAll('[data-cover-book]:not([data-cover-initialized])')];if(!els.length)return;
 if(!coverObserver&&typeof IntersectionObserver!=='undefined')coverObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){coverObserver.unobserve(e.target);queueCover(e.target)}},{rootMargin:'150px'});
 els.forEach(el=>{el.dataset.coverInitialized='1';if(coverObserver)coverObserver.observe(el);else queueCover(el)});
}
function enrichBook(b){
 const patch=atlasEnrichment[String(b.id)];if(!patch||b.enrichmentVersion===1||b.metadataStatus==='Reviewed')return b;
 let applied=false;
 for(const [field,val] of Object.entries(patch.fields)){if(!b[field]||b[field]==='Unknown'||Array.isArray(b[field])&&!b[field].length){b[field]=val;applied=true}}
 if(applied||!Object.keys(patch.fields).length){const note='Bibliographic research: '+patch.note;if(!String(b.metadataNote||'').includes(note))b.metadataNote=[b.metadataNote,note].filter(Boolean).join('\n\n')}
 b.enrichmentVersion=1;return b;
}
function enrichmentIssues(b){return [!b.countries?.length?'Country affiliation':null,!b.language||b.language==='Unknown'?'Original language':null,!b.genre||b.genre==='Unknown'?'Genre':null,b.translation==='Translated'&&!b.translator&&String(b.id)!=='53486582'?'Translator':null].filter(Boolean)}
