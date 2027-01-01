"use strict";
const $=id=>document.getElementById(id), q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>Array.from(r.querySelectorAll(s));
const palette=['#53654d','#a34d55','#c19b50','#607d8b','#a26a50','#887b9a','#b3a28c','#928e80','#536b79'];
const genres=['Fiction · Novel','Fiction · Short Stories','Literary non-fiction','Essays & general non-fiction','Diaries & letters','Poetry','Graphic novels','Plays','Unknown'];
const isFiction=g=>typeof g==='string'&&(g==='Fiction'||g.startsWith('Fiction · '));
const isNonFiction=g=>['Non-fiction','Literary non-fiction','Essays & general non-fiction'].includes(g);
const genreParents=[['Fiction',isFiction],['Non-fiction',isNonFiction]];
const genreChildLabel=g=>({'Literary non-fiction':'Literary non-fiction','Essays & general non-fiction':'Essays & general'}[g]||g.replace('Fiction · ',''));
const normalizeGenre=g=>/^(?:Fiction\s*·\s*)?short stor(?:y(?: collection)?|ies(?: collection)?)$/i.test(String(g||'').trim())?'Fiction · Short Stories':/^non[ -]?fiction$/i.test(String(g||'').trim())?'Essays & general non-fiction':g||'Unknown';
const genreColors={'Fiction':'#6f8664','Fiction · Novel':'#53654d','Fiction · Short Stories':'#a5b99a','Non-fiction':'#4e7889','Literary non-fiction':'#607d8b','Essays & general non-fiction':'#a8c4ce','Diaries & letters':'#c19b50','Poetry':'#887b9a','Graphic novels':'#b3a28c','Plays':'#928e80','Unknown':'#536b79'};
const allYears=Array.from({length:9},(_,i)=>String(2018+i));
const tabInfo={spotlights:['Spotlights.',''],places:['Sense of place.','Books shaped by a particular city, landscape or region.'],overview:['In numbers.',''],world:['Origins.','Authors’ countries, original languages, and the art of translation.'],themes:['Themes & moods.','The recurring ideas and emotional textures of my reading.'],archive:['Archive.','My original annual classifications and visualizations, 2021–2024.'],library:['Bookshelf.','Browse, search, read reviews, and edit my reading diary.'],metadata:['Library details.','']};
let initial=[],books=[],tab='library',page=0,sort='date-desc',editing=null,editBase=null,editNew=false,saving=false,filtered=[],canvasJobs=[],queryTimer;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('en-US').format(n??0), isNum=v=>typeof v==='number'&&Number.isFinite(v), avg=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null, sum=xs=>xs.reduce((a,b)=>a+(isNum(b)?b:0),0), year=b=>String(b.date||'').slice(0,4)||'Undated', pct=(n,d)=>d?Math.round(n/d*100):0;
const listify=v=>Array.isArray(v)?v:String(v||'').split(/[;]+/).map(s=>s.trim()).filter(Boolean);
const count=(arr,fn)=>{let mp=new Map;for(const x of arr)for(const key of [].concat(fn(x)||'Unknown')){let k=key||'Unknown';mp.set(k,(mp.get(k)||0)+1)}return [...mp].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
const groups=(arr,fn)=>{let m=new Map();for(const x of arr){const k=fn(x)||'Unknown';if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m};
const meanRating=rows=>avg(rows.map(b=>b.rating).filter(x=>isNum(x)&&x>0));
const pages=arr=>arr.map(b=>b.pages).filter(x=>isNum(x)&&x>0);
const gColor=g=>Object.hasOwn(genreColors,g)?genreColors[g]:palette[0];
const stars=r=>r?('★'.repeat(Math.floor(r))+(r%1?'½':'')+'☆'.repeat(Math.max(0,5-Math.ceil(r)))):'Unrated';
const safeUrl=u=>/^https:\/\/www\.goodreads\.com\/book\/show\/\d+/.test(u||'')?u:'https://www.goodreads.com/';
const selectOpts=(arr,all)=>'<option value="">'+all+'</option>'+arr.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(queryTimer);queryTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500)}
function filterOptions(){inventoryFilters();const existing={};for(const k of ['year','genre','country','language','rating','theme','mood'])existing[k]=$(k).value;
const yrs=[...new Set(books.filter(hasRead).map(year))].sort((a,b)=>b.localeCompare(a));$('year').innerHTML=selectOpts(yrs,'All years');
$('genre').innerHTML=selectOpts([...new Set(['Fiction',...genres.filter(isFiction),'Non-fiction',...genres.filter(isNonFiction),...genres.filter(g=>!isFiction(g)&&!isNonFiction(g)),...books.map(x=>x.genre).filter(Boolean)])],'All genres');
$('country').innerHTML=selectOpts([...new Set(books.flatMap(b=>b.countries?.length?b.countries:['Unknown']))].sort(),'All countries');
$('language').innerHTML=selectOpts([...new Set(books.flatMap(x=>languagesOf(x)))].sort(),'All languages');
$('rating').innerHTML=selectOpts([...new Set(books.map(x=>x.rating?String(x.rating):'Unrated'))].sort((a,b)=>(Number(b)||0)-(Number(a)||0)),'All ratings');
$('theme').innerHTML=tagFilterOptions(themeTags,'All themes');$('mood').innerHTML=tagFilterOptions(moodTags,'All moods');
for(const k of Object.keys(existing))$(k).value=existing[k]}
// Accept one adjacent letter swap in a title, including a title fragment.
function searchTest(s){
 const swaps=[];
 if(s.length>=4 && s.length<=100){
  for(let i=1;i<s.length;i++){
   if(s[i]!==s[i-1] && s[i]!==' ' && s[i-1]!==' ')
    swaps.push(s.slice(0,i-1)+s[i]+s[i-1]+s.slice(i+1));
  }
 }
 return b=>{
  const title=coverNorm(b.title);
  return title.includes(s)||swaps.some(v=>title.includes(v))||
   [b.author,...(ebookAliases[b.inventoryId||b.id]||[]),b.translator,b.review,b.additional,b.shelves,...b.copies.map(c=>c.title),...(b.alsoOwned||[]).map(x=>x.title),b.themes,b.moods].some(v=>coverNorm(v).includes(s));
 };
}
function outsideResults(){
 const query=coverNorm($('search').value);
 if(query.length<2||tab==='archive')return '';
 const hits=books.filter(searchTest(query));
 if(!hits.length)return '';
 $('filteredText').textContent=fmt(hits.length)+(hits.length===1?' match':' matches')+' outside my filters';
 $('period').textContent='All books';
 return '<section class="search-beyond">'+section('Found outside my filters','<button type="button" class="small outline" id="showMatches">View in All books</button>')+
  '<div class="shelf-grid">'+hits.slice(0,12).map(bookCard).join('')+'</div></section>';
}
function showMatches(){
 const term=$('search').value;
 selectSection('library');writeSection();placePick=localPick='';page=0;
 $('collection').value='all';
 for(const k of ['copyOwner','copyLocation','year','genre','country','language','rating','theme','mood'])$(k).value='';
 $('search').value=term;render();
}
function getFiltered(){const y=$('year').value,g=$('genre').value,c=$('country').value,l=$('language').value,r=$('rating').value,t=$('theme').value,m=$('mood').value,s=coverNorm($('search').value);const matches=searchTest(s);return books.filter(b=>inCollection(b)&&(!y||year(b)===y)&&(!g||(g==='Fiction'?isFiction(b.genre):g==='Non-fiction'?isNonFiction(b.genre):(b.genre||'Unknown')===g))&&(!c||(b.countries?.length?b.countries:['Unknown']).includes(c))&&(!l||languagesOf(b).includes(l))&&(!r||(b.rating?String(b.rating):'Unrated')===r)&&matchesTag(b.themes,t)&&matchesTag(b.moods,m)&&(!s||matches(b)))}
function setFilter(key,val){const el=$(key);if(!el)return;el.value=el.value===String(val)?'':String(val);page=0;render();window.scrollTo({top:Math.min(window.scrollY,160),behavior:'smooth'})}
const attr=(key,value)=>key?' data-filter="'+esc(key)+'" data-value="'+esc(value)+'"':'';
function card(title,desc,inner,kind=''){return '<article class="card '+kind+(desc?'':' no-desc')+'"><h2>'+esc(title)+'</h2>'+(desc?'<p class="desc">'+esc(desc)+'</p>':'')+inner+'</article>'}
function stat(num,name,sub){return '<div class="stat"><span class="num">'+esc(num)+'</span><span class="name">'+esc(name)+'</span>'+(sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</div>'}
function section(title,c=''){return '<div class="section-title"><h2>'+esc(title)+'</h2>'+c+'</div>'}
function empty(msg='No data in this selection.'){return '<div class="empty">'+esc(msg)+'</div>'}
function bars(ds,filterKey,color,maximum,format=fmt){if(!ds.length)return empty();let max=maximum||Math.max(...ds.map(d=>d[1]),1);return '<div class="bar-list">'+ds.map(([label,value,meta])=>'<'+(filterKey?'button':'div')+' class="bar-row" title="'+esc(label+': '+format(value)+(meta?' · '+meta:''))+'"'+attr(filterKey,label)+' '+(!filterKey?'tabindex="-1"':'')+'><span class="bar-name">'+esc(label)+'</span><span class="bar-track"><span class="bar-fill" style="display:block;width:'+Math.min(100,Math.max(0,value/max*100)).toFixed(1)+'%;background:'+(typeof color==='function'?color(label):color||palette[0])+'"></span></span><span class="bar-value">'+esc(format(value))+'</span></'+(filterKey?'button':'div')+'>').join('')+'</div>'}
function hist(ds,key,color){if(!ds.length)return empty();const max=Math.max(...ds.map(x=>x[1]),1);return '<div class="hist-wrap"><div class="hist">'+ds.map(([label,value],i)=>'<'+(key?'button':'div')+' class="hist-col" title="'+esc(label+': '+fmt(value))+'"'+attr(key,label)+'><span class="colnum">'+fmt(value)+'</span><span class="colbar" style="height:'+Math.max(1,value/max*160)+'px;background:'+(typeof color==='function'?color(label):color||palette[0])+'"></span><span class="axislabel">'+esc(label)+'</span></'+(key?'button':'div')+'>').join('')+'</div></div>'}
function donut(ds,key,color,total){if(!ds.length)return empty();const n=total||sum(ds.map(x=>x[1])), d=ds.filter(x=>x[1]>0);let at=0;const stops=d.map(([l,v],i)=>{let start=at;at+=v/n*100;return (color?color(l):palette[i%palette.length])+' '+start.toFixed(2)+'% '+at.toFixed(2)+'%'}).join(',');return '<div class="donut-area"><div class="donut" style="background:conic-gradient('+stops+')"><div class="donut-inner">'+fmt(n)+'<small>books</small></div></div><div class="donut-key">'+d.map(([l,v],i)=>'<'+(key?'button':'div')+attr(key,l)+' title="'+esc(l+': '+v)+'"><i class="swatch" style="background:'+(color?color(l):palette[i%palette.length])+'"></i>'+esc(l)+'<strong>'+pct(v,n)+'%</strong></'+(key?'button':'div')+'>').join('')+'</div></div>'}
function genreDonut(ds){
  if(!ds.length)return empty();
  const homeColor=g=>({"Fiction":"#d26439","Fiction · Novel":"#ba482b","Fiction · Short Stories":"#f09a66"}[g]||gColor(g));
  const n=sum(ds.map(x=>x[1]));
  const families=genreParents.map(([label,match])=>{const children=ds.filter(([g])=>match(g)).sort((a,b)=>genres.indexOf(a[0])-genres.indexOf(b[0]));return {label,children,total:sum(children.map(x=>x[1]))}}).filter(f=>f.total);
  const others=ds.filter(([g])=>!genreParents.some(([,match])=>match(g))),outer=[...families.flatMap(f=>f.children),...others],inner=[...families.map(f=>[f.label,f.total]),...others];
  const gradient=rows=>{let at=0;return rows.map(([g,v])=>{const start=at;at+=v/n*100;return homeColor(g)+' '+start.toFixed(4)+'% '+at.toFixed(4)+'%'}).join(',')};
  const legend=([g,v],label=g,cls='')=>'<button class="'+cls+'"'+attr('genre',g)+' title="'+esc(label+': '+fmt(v)+' books')+'"><i class="swatch" style="background:'+homeColor(g)+'"></i>'+esc(label)+'<strong>'+pct(v,n)+'%</strong></button>';
  return '<div class="donut-area"><div class="donut genre-donut" role="img" aria-label="'+esc(inner.map(([g,v])=>g+': '+fmt(v)+' books').join(', '))+'" style="background:conic-gradient('+gradient(outer)+')"><div class="donut-major" style="background:conic-gradient('+gradient(inner)+')"><div class="donut-inner">'+fmt(n)+'<small>books</small></div></div></div><div class="donut-key genre-key">'+families.map(f=>legend([f.label,f.total],f.label,'genre-parent')+f.children.filter(([g])=>g!==f.label).map(row=>legend(row,genreChildLabel(row[0]),'genre-child')).join('')).join('')+others.map(row=>legend(row)).join('')+'</div></div>';
}
let chartIndex=0;
function canvasChart(type,data,options={}){if(!data.length)return empty();let id='chart-'+(++chartIndex);canvasJobs.push({id,type,data,options});return '<div class="chart"><canvas id="'+id+'" aria-label="'+esc(options.label||type+' chart')+'" role="img"></canvas></div>'}
function drawCanvas(job){const canvas=$(job.id);if(!canvas)return;const rect=canvas.getBoundingClientRect(), w=rect.width,h=rect.height,dpr=devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);const m={left:43,right:17,top:17,bottom:29},W=w-m.left-m.right,H=h-m.top-m.bottom, data=job.data,opts=job.options;ctx.font='12px Arial';ctx.fillStyle='#706d64';ctx.strokeStyle='#ddd7ca';ctx.lineWidth=1;let max=opts.max||Math.max(...data.map(x=>x[1]),1);if(job.type==='line')max=Math.ceil(max/20)*20||20;if(job.type==='scatter')max=5;let maxX=opts.xMax||Math.max(...data.map(x=>x[0]),1);if(job.type==='scatter')maxX=Math.ceil(maxX/100)*100;for(let i=0;i<=4;i++){let val=max*i/4,y=m.top+H*(1-i/4);ctx.beginPath();ctx.moveTo(m.left,y);ctx.lineTo(w-m.right,y);ctx.stroke();ctx.textAlign='right';ctx.fillStyle='#706d64';ctx.fillText(job.type==='scatter'?val.toFixed(1):fmt(Math.round(val)),m.left-8,y+4)}if(job.type==='line'){const xAt=i=>m.left+(data.length===1?W/2:i/(data.length-1)*W),yAt=v=>m.top+H*(1-v/max);ctx.beginPath();ctx.moveTo(xAt(0),m.top+H);data.forEach((d,i)=>ctx.lineTo(xAt(i),yAt(d[1])));ctx.lineTo(xAt(data.length-1),m.top+H);ctx.closePath();ctx.fillStyle='#53654d20';ctx.fill();ctx.beginPath();ctx.strokeStyle='#53654d';ctx.lineWidth=2.5;data.forEach((d,i)=>i?ctx.lineTo(xAt(i),yAt(d[1])):ctx.moveTo(xAt(i),yAt(d[1])));ctx.stroke();data.forEach((d,i)=>{const x=xAt(i),y=yAt(d[1]);ctx.fillStyle='#53654d';ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();ctx.font='11px Arial';ctx.fillStyle='#706d64';ctx.textAlign='center';if(data.length<12||i%2===0)ctx.fillText(d[0],x,h-5);ctx.font='bold 11px Arial';ctx.fillStyle='#242421';if(data.length<12||i%3===0)ctx.fillText(fmt(d[1]),x,y-10)})}else if(job.type==='scatter'){for(let i=0;i<=4;i++){ctx.fillStyle='#706d64';ctx.textAlign='center';ctx.fillText(fmt(Math.round(maxX*i/4)),m.left+W*i/4,h-6)}const hits=[];data.forEach(d=>{let x=m.left+d[0]/maxX*W,y=m.top+H*(1-d[1]/max);ctx.fillStyle=(d[3]||'#993d4a')+'88';ctx.beginPath();ctx.arc(x,y,3.8,0,Math.PI*2);ctx.fill();hits.push([x,y,d])});canvas.onmousemove=e=>{const r=canvas.getBoundingClientRect();let x=e.clientX-r.left,y=e.clientY-r.top;const near=hits.find(a=>Math.hypot(a[0]-x,a[1]-y)<8);canvas.title=near?near[2][2]+' — '+near[2][0]+' pages, '+near[2][1]+' stars':'Book length vs rating';canvas.style.cursor=near?'pointer':'default'};canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),near=hits.find(a=>Math.hypot(a[0]-(e.clientX-r.left),a[1]-(e.clientY-r.top))<8);if(near&&near[2][4])openEditor(near[2][4])}}}
function bookCard(b,i=0){return '<button class="book-item" data-book="'+esc(b.id)+'">'+coverMarkup(b,i)+'<span class="book-title">'+esc(b.title)+'</span><span class="book-author">'+esc(b.author)+'</span>'+inventoryMark(b)+(hasRead(b)?'<span class="stars">'+esc(stars(b.rating))+'</span>':'')+'</button>'}
function heatmap(arr){const years=[...new Set(arr.map(year).filter(x=>/^\d{4}$/.test(x)))].sort();if(!years.length)return empty();let m=new Map();arr.forEach(b=>{let k=(b.date||'').slice(0,7);m.set(k,(m.get(k)||0)+1)});const max=Math.max(...m.values(),1), colors=['#ebe7dc','#d8dfce','#b3c1a6','#849b7c','#516049'];return '<div class="heat"><span></span>'+['J','F','M','A','M','J','J','A','S','O','N','D'].map(x=>'<span class="heat-label">'+x+'</span>').join('')+years.map(y=>'<span class="heat-label">'+y+'</span>'+Array.from({length:12},(_,i)=>{let k=y+'-'+String(i+1).padStart(2,'0'),n=m.get(k)||0,c=n?Math.min(4,Math.ceil(n/max*4)):0;return '<div class="heat-cell" title="'+k+': '+n+' books" style="background:'+colors[c]+';color:'+(c>=3?'white':'#403e35')+'">'+(n||'')+'</div>'}).join('')).join('')+'</div><div class="heat-key">Fewer '+colors.map(c=>'<i style="background:'+c+'"></i>').join('')+' More</div>'}
function yearly(arr){let map=count(arr.filter(hasRead),year);return map.sort((a,b)=>a[0].localeCompare(b[0]))}
function overview(arr){let pg=pages(arr),r=meanRating(arr),ct=new Set(arr.flatMap(x=>x.countries||[])),lg=new Set(arr.flatMap(x=>languagesOf(x)).filter(oneLanguage)),reviewed=arr.filter(x=>x.review.trim()).length,yr=yearly(arr),gs=count(arr,b=>b.genre),cum=0,authorCount=new Set(arr.map(x=>x.author)).size;
let html='<div class="stats">'+stat(fmt(arr.length),'Books read','Unique shelf records')+stat(fmt(sum(pg)),'Pages read',pg.length+' books with page counts')+stat(r===null?'—':r.toFixed(2),'Average rating',arr.filter(x=>x.rating).length+' rated books')+stat(fmt(ct.size),'Author countries','Draft · multiple affiliations')+stat(fmt(lg.size),'Original languages','Draft classifications')+'</div>';
html+='<div class="grid">'+card('Books through the years','Completed books by recorded date read.',hist(yr,'year',palette[0]),'wide')+card('What I read','',genreDonut(gs),'narrow')+card('Reading calendar','Books finished each month.',heatmap(arr),'wide')+card('My ratings','',hist(count(arr,b=>b.rating?String(b.rating):'Unrated').sort((a,b)=>(Number(a[0])||0)-(Number(b[0])||0)),'rating',palette[1]),'narrow')+card('Accumulated reading','Cumulative count across the selected reading years.',canvasChart('line',yr.map(([y,n])=>[y,cum+=n]),{label:'Cumulative books read by year'}))+card('Most-read authors','',bars(count(arr,b=>b.author).slice(0,11),null,palette[0]))+card('Page volume by year','Sum of edition page counts; titles with unknown pages are excluded.',hist(yr.map(([y])=>[y,sum(pages(arr.filter(b=>year(b)===y)))]),'year',palette[2]),'wide')+card('At a glance','',stat(fmt(authorCount),'Distinct authors','Unique author names in Goodreads')+stat(pg.length?Math.round(avg(pg)):'—','Mean book length','Pages per book with a known count')+stat(fmt(reviewed),'Written reviews',pct(reviewed,arr.length)+'% of books'),'narrow')+card('Do longer books get higher ratings?','Each point is a book with known pages and a personal rating. Click a point to open the record.',canvasChart('scatter',arr.filter(x=>x.rating&&x.pages).map(b=>[b.pages,b.rating,b.title,gColor(b.genre),b.id]),{label:'Scatterplot of book pages versus personal star ratings',xMax:Math.ceil(Math.max(...pg,1)/100)*100}),'wide')+card('Average rating by genre','Only rated books; 5-star scale.',genreGroupedBars(arr,books=>[meanRating(books),books.filter(b=>b.rating).length+' rated'],5,v=>v.toFixed(2)),'narrow')+card('Original publication period','',publicationTimeline(arr),'wide')+card('Rating over time','Average of ratings given to books finished that year; excludes unrated.',bars(yr.map(([y])=>[y,meanRating(arr.filter(x=>year(x)===y))]).filter(x=>x[1]!==null),'year',palette[1],5,v=>v.toFixed(2)),'narrow')+card('Book length distribution','Edition page counts; missing counts excluded.',hist(lengthBins(arr),null,palette[2]))+card('Mean length by genre','Average page count among books with known length.',genreGroupedBars(arr,books=>[avg(pages(books))],null,v=>fmt(Math.round(v))))+'</div>';
let recent=[...arr].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);html+=section('Recently finished','<button class="small outline" data-tab="library">See all books</button>')+(recent.length?'<div class="book-strip">'+recent.map(bookCard).join('')+'</div>':empty());
const high=[...arr].filter(x=>x.rating>=4.5).sort((a,b)=>b.rating-a.rating||b.date.localeCompare(a.date)).slice(0,20),long=[...arr].filter(b=>b.pages).sort((a,b)=>b.pages-a.pages).slice(0,10);
if(high.length)html+=section('Five-star shelf')+'<div class="book-strip">'+high.map(bookCard).join('')+'</div>';
if(long.length)html+=section('Longest reads')+'<div class="book-strip">'+long.map(bookCard).join('')+'</div>';
let reviews=recent.filter(b=>b.review.trim());if(reviews.length<3)reviews=[...arr].filter(b=>b.review.trim()).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);html+=section('In my own words','<button class="small outline" data-tab="library">Read reviews</button>')+reviewCards(reviews.slice(0,6));return html}
function reviewCards(rows){return rows.length?'<div class="review-list">'+rows.map(b=>'<button class="review-card" data-book="'+esc(b.id)+'"><h3>'+esc(b.title)+'</h3><span class="meta">'+esc(b.author)+' · '+esc(stars(b.rating))+'</span><p>'+esc(b.review)+'</p></button>').join('')+'</div>':empty('No written reviews in this selection.')}
function countryTiles(ds){let max=ds[0]?.[1]||1;return '<div class="tile-map">'+ds.map(([c,n])=>'<button class="country-tile" '+attr('country',c)+' style="background:rgba(83,101,77,'+(0.08+n/max*.4).toFixed(2)+')"><small>'+esc(c)+'</small><strong>'+fmt(n)+'</strong></button>').join('')+'</div><p class="map-legend">Each book appears once for every documented country affiliation. Counts may sum to more than the number of books.</p>'}
// A bilingual book counts once for each of its languages; anthologies in many languages don't add one.
function languagesOf(b,key='language'){return (b[key]||'Unknown').split(' / ')}
const oneLanguage=l=>l!=='Unknown'&&l!=='Multiple languages';
function world(arr){const ct=count(arr,b=>b.countries?.length?b.countries:['Unknown']),langs=count(arr,b=>languagesOf(b)),trans=count(arr,b=>b.translation||'Unknown'),tp=arr.filter(x=>x.translation==='Translated'),tr=count(tp.filter(x=>x.translator),b=>listify(b.translator)),orig=count(tp,b=>languagesOf(b)),edition=count(arr,b=>languagesOf(b,'editionLanguage')),unique=ct.filter(x=>x[0]!=='Unknown').length;return '<div class="stats geo-stats">'+stat(fmt(unique),'Country affiliations','')+stat(fmt(langs.filter(x=>oneLanguage(x[0])).length),'Original languages','')+stat(fmt(tp.length),'Translated editions','')+stat(fmt(tr.length),'Named translators','')+'</div><div class="grid">'+authorMap(arr,ct)+card('Reading across the world','Country affiliations, ranked by number of books. Select to explore.',bars(ct.slice(0,15),'country',palette[0]))+card('Languages of origin','Original language of the work, independent of reading edition.',bars(langs,'language',palette[3]))+card('Reading in translation','Translated vs original-language editions; unknowns remain separate.',donut(trans,null,l=>({'Translated':palette[1],'Original language':palette[0],'Unknown':palette[6]}[l]||palette[2])))+card('Edition languages','Language of the specific edition read (draft where inferred).',bars(edition,null,palette[3]))+card('Where translations come from','Original language of translated books.',bars(orig,'language',palette[1]))+card('Translators I have read','',bars(tr.slice(0,18),null,palette[1]))+card('Country diversity over time','Distinct known countries associated with books completed in each year.',hist(yearly(arr).map(([y])=>[y,new Set(arr.filter(x=>year(x)===y).flatMap(x=>x.countries||[])).size]),'year',palette[0]))+card('Language diversity over time','Distinct known original languages by year.',hist(yearly(arr).map(([y])=>[y,new Set(arr.filter(x=>year(x)===y).flatMap(x=>languagesOf(x)).filter(oneLanguage)).size]),'year',palette[3]))+'</div>'}
function lengthBins(arr){const limits=[[0,99,'<100'],[100,199,'100–199'],[200,299,'200–299'],[300,399,'300–399'],[400,499,'400–499'],[500,799,'500–799'],[800,Infinity,'800+']];return limits.map(([a,b,label])=>[label,arr.filter(x=>x.pages>=a&&x.pages<=b&&x.pages).length])}
function genreGroupedBars(arr,metric,maximum,format=fmt){
  if(!arr.length)return empty();
  const rows=[...groups(arr,b=>b.genre||'Unknown')];
  const build=(label,books)=>{const result=metric(books);return {label,value:result[0],meta:result[1]||''}};
  const families=genreParents.map(([label,match])=>({parent:build(label,arr.filter(b=>match(b.genre||'Unknown'))),children:rows.filter(([g])=>match(g)).sort((a,b)=>genres.indexOf(a[0])-genres.indexOf(b[0])).map(([g,books])=>build(g,books))})).filter(f=>f.children.length&&f.parent.value!==null);
  const other=rows.filter(([g])=>!genreParents.some(([,match])=>match(g))).map(([g,books])=>build(g,books)).filter(r=>r.value!==null).sort((a,b)=>b.value-a.value);
  const valid=families.flatMap(f=>[f.parent,...f.children.filter(r=>r.value!==null)]).concat(other);
  if(!valid.length)return empty();
  const max=maximum||Math.max(1,...valid.map(r=>r.value));
  const row=(r,kind='')=>'<button class="bar-row '+kind+'"'+attr('genre',r.label)+' title="'+esc(r.label+': '+format(r.value)+(r.meta?' · '+r.meta:''))+'"><span class="bar-name">'+esc(kind==='genre-sub-row'?r.label.replace('Fiction · ',''):r.label)+'</span><span class="bar-track"><span class="bar-fill" style="display:block;width:'+Math.min(100,Math.max(0,100*r.value/max)).toFixed(1)+'%;background:'+gColor(r.label)+'"></span></span><span class="bar-value">'+esc(format(r.value))+'</span></button>';
  return '<div class="bar-list genre-hierarchy">'+families.map(f=>'<div class="genre-family">'+row(f.parent,'genre-parent-row')+f.children.filter(r=>r.value!==null&&r.label!==f.parent.label).map(r=>row(r,'genre-sub-row')).join('')+'</div>').join('')+other.map(r=>row(r)).join('')+'</div>';
}
function library(arr){const sorted=[...arr].sort((a,b)=>{if(sort==='title')return a.title.localeCompare(b.title);if(sort==='author')return a.author.localeCompare(b.author);if(sort==='rating')return (b.rating||0)-(a.rating||0)||b.date.localeCompare(a.date);if(sort==='pages')return (b.pages||0)-(a.pages||0);if(sort==='old')return a.date.localeCompare(b.date);return b.date.localeCompare(a.date)});const size=30;page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(sorted.length/size)-1)));const visible=sorted.slice(page*size,(page+1)*size);return '<div class="library-tools"><div><strong>'+fmt(arr.length)+(arr.length===1?' book':' books')+'</strong> <span class="muted">Select a book to read or edit its record.</span></div><div class="shelf-switch"><button class="small outline '+(libraryMode==='covers'?'selected':'')+'" data-library-mode="covers">Covers</button><button class="small outline '+(libraryMode==='table'?'selected':'')+'" data-library-mode="table">Table</button></div><label>Sort by <select id="sort"><option value="date-desc">Most recent</option><option value="old">Oldest read</option><option value="title">Title</option><option value="author">Author</option><option value="rating">Rating</option><option value="pages">Page count</option></select></label></div>'+(visible.length?(libraryMode==='covers'?'<div class="shelf-grid">'+visible.map(bookCard).join('')+'</div>':'<div class="table-wrap"><table><thead><tr><th>Book & author</th><th>Read date</th><th>Pages</th><th>Rating</th><th>Genre</th><th>Countries</th><th>Original language</th><th>Translator</th><th>Themes &amp; moods</th><th>Review</th></tr></thead><tbody>'+visible.map(b=>'<tr data-book="'+esc(b.id)+'" tabindex="0"><td><div class="table-book">'+coverMarkup(b,0)+'<div><span class="title">'+esc(b.title)+'</span><span class="author">'+esc(b.author)+'</span>'+inventoryMark(b)+'</div></div></td><td>'+esc(b.date||'—')+'</td><td>'+esc(b.pages||'—')+'</td><td style="color:#993d4a;white-space:nowrap">'+esc(b.rating?b.rating+' ★':'—')+'</td><td>'+esc(b.genre||'Unknown')+'</td><td>'+esc((b.countries||[]).join(', ')||'Unknown')+'</td><td>'+esc(b.language||'Unknown')+'</td><td>'+esc(b.translator||'—')+'</td><td><div class="book-tags">'+(tagChips(b)||'—')+'</div></td><td>'+(b.review.trim()?'Written':'—')+'</td></tr>').join('')+'</tbody></table></div>')+'<div class="page-control"><button class="small outline" data-page="-1" '+(page===0?'disabled':'')+'>Previous</button><span>Page '+(page+1)+' of '+Math.max(1,Math.ceil(sorted.length/size))+'</span><button class="small outline" data-page="1" '+((page+1)*size>=sorted.length?'disabled':'')+'>Next</button></div>':empty('No books match these filters.'))}
function knownField(value){
 return listify(value).some(v=>v!=null&&!/^(?:unknown|unassigned|not assigned|n\/a|[-—–]?|none|null|undefined)$/i.test(String(v).trim()));
}
function completenessRows(arr){
 const read=arr.filter(hasRead),translated=arr.filter(b=>b.translation==='Translated');
 const covered=b=>!!(safeCoverURL(b.coverUrl)||atlasCoverHints[b.id]?.url||atlasCoverHints[b.inventoryId]?.url||coverCache[coverIdentity(b)]?.url);
 const fields=[
  ['Reading date',b=>knownField(b.date),read],
  ['Number of pages',b=>Number(b.pages)>0],
  ['Personal rating',b=>Number(b.rating)>0,read],
  ['Written review',b=>!!String(b.review??'').trim(),read],
  ['Assigned genre',b=>knownField(b.genre)],
  ['Author geography',b=>knownField(b.countries)],
  ['Original language',b=>knownField(b.language)],
  ['Edition language',b=>knownField(b.editionLanguage)],
  ['Original publication year',b=>Number(b.publication)>0],
  ['Saved cover art',covered],
  ['Translator (translated books)',b=>knownField(b.translator),translated]
 ];
 return fields.map(([label,test,scope=arr])=>({label,count:scope.filter(test).length,total:scope.length}));
}
function completeness(arr){
 if(!arr.length)return '<p>No books match these filters.</p>';
 return completenessRows(arr).map(({label,count,total})=>{
  const width=total?100*count/total:0;
  return '<div class="quality-row"><span>'+esc(label)+'</span><div class="track" aria-hidden="true"><div style="width:'+width+'%"></div></div><strong>'+(total?fmt(count)+' / '+fmt(total):'N/A')+'</strong></div>';
 }).join('');
}
function metadata(arr){
 return '<div class="grid">'+card('Data completeness','Counts follow the current filters. Dates read, ratings and reviews cover books I’ve read. Translator credits cover translated books.','<div id="coverageRows" aria-live="polite">'+completeness(arr)+'</div>','wide')+
 card('Update & back up','Import a fresh Goodreads export, download all enriched fields, or restore a personal backup. Edits are saved to the site itself.','<div class="actions"><button id="importBtn" class="primary">Import CSV / JSON</button><button id="exportCsv" class="outline">Export CSV</button><button id="exportJson" class="outline">Backup JSON</button></div><ul class="meta-list"><li>Import keeps only completed books and matches Goodreads Book IDs.</li><li>Goodreads imports update shelf facts; existing enrichment is retained for matched records.</li><li>JSON backups include edits and reviews.</li><li>My edits are saved permanently and show on every device. Saving needs the owner sign-in at the bottom of the page.</li></ul>','narrow')+card('Genre taxonomy','The mutually exclusive primary categories used by these charts.','<ul class="meta-list">'+genres.map(g=>'<li>'+esc(g)+'</li>').join('')+'</ul><div class="muted">Novellas are grouped with novels; individual short stories and collections share Short Stories. Literary non-fiction includes memoir, biography-in-prose, literary essay collections, and narrative reportage. Essays & general non-fiction covers analytical essays and other non-literary works; graphic books use Graphic novels. Hybrid works use the best-fit primary category.</div>','full')+'</div>';
}
// Local saves, imports and filter changes already render from the merged catalog.
// Also pick up updates made in another tab or on another device.
let checkingDetails=false;
async function refreshDetails(){
 if(tab!=='metadata'||document.hidden||checkingDetails||saving||q('dialog[open]')||!initial.length)return;
 checkingDetails=true;
 const before=siteEdits,owner=token;
 try{
  let latest;
  if(owner)latest=(await pullEdits()).edits;
  else{
   const response=await fetch('./edits.json',{cache:'no-store'});
   if(!response.ok)return;
   latest=await response.json();
  }
  if(tab!=='metadata'||before!==siteEdits||owner!==token||saving||q('dialog[open]')||!latest||Array.isArray(latest)||typeof latest!=='object')return;
  if(JSON.stringify(latest)!==JSON.stringify(before)){
   siteEdits=latest;rebuildBooks();filterOptions();render();
  }
 }catch{ /* Keep the current catalog if the network is unavailable. */ }
 finally{checkingDetails=false}
}
window.addEventListener('focus',refreshDetails);
document.addEventListener('visibilitychange',refreshDetails);
setInterval(refreshDetails,60000);
// Cover lookups can finish after leaving the bookshelf.
let lastCoverCount=0;
setInterval(()=>{
 if(tab!=='metadata'||document.hidden||!$('coverageRows'))return;
 const size=Object.keys(coverCache).length;
 if(size===lastCoverCount)return;
 lastCoverCount=size;
 $('coverageRows').innerHTML=completeness(getFiltered());
},3000);

let authorMapActive=false,otherPick='',otherLocal='',otherView=[0,-34,1000,500];
const spotlights={
 "motherhood": {
  "title": "Motherhood in non-fiction",
  "intro": "The private experience of becoming a mother, the work of care and the freedom to say no.",
  "entries": [
   [
    "physical-563",
    "Mersal looks for the parts of being a mother that disappear from family photographs."
   ],
   [
    "22929741",
    "Nelson writes about pregnancy and becoming a parent while she and Harry make a family on their own terms."
   ],
   [
    "physical-894",
    "Wiener keeps a frank, funny record of what pregnancy does to her body, her desires and her relationships."
   ],
   [
    "49616722",
    "Marino writes from the distance between the joy expected of a new mother and her experience of postpartum depression."
   ],
   [
    "51498568",
    "Feeding, cleaning and finding a few minutes to write shape Ní Ghríofa’s pursuit of another woman’s poem."
   ],
   [
    "physical-484",
    "When her daughter leaves for Rojava, Lena records the fear and the waiting that come with respecting an adult child’s choices."
   ],
   [
    "36508441",
    "In these essays on the body, Gleeson brings the history of her own illness into her account of pregnancy and birth."
   ],
   [
    "physical-68",
    "A friend asks how to raise a feminist daughter. Adichie begins her reply with the mother’s right to a life of her own."
   ],
   [
    "physical-798",
    "Start with the title essay. Solnit asks why a woman who has no children is expected to explain herself."
   ],
   [
    "physical-511",
    "Mahony follows the decisions about pay and childcare that leave mothers doing more of the work at home."
   ],
   [
    "physical-817",
    "Swinth traces campaigns for childcare, parental leave and a working life that could accommodate motherhood."
   ],
   [
    "ebook-540",
    "Cusk measures the distance between the writer who could once close a door and the mother whose time belongs to a baby."
   ],
   [
    "ebook-466",
    "Galchen keeps lists, collects literary babies and watches her own daughter change what she notices when she reads."
   ],
   [
    "ebook-2760",
    "Rich draws on her journals as a young mother to separate the experience of raising children from the institution that tells women how to do it."
   ],
   [
    "ebook-578",
    "The women Donath interviews describe loving their children and wishing they had never become mothers."
   ],
   [
    "ebook-1003",
    "Gasperetti looks at the stories told about women without children and asks why they’re so often expected to explain themselves."
   ],
   [
    "ebook-115",
    "Rose asks why mothers are expected to repair the very social problems they’re blamed for creating."
   ],
   [
    "ebook-2842",
    "Hiring other women to look after her children so she can write, Stack begins to ask who looks after theirs."
   ],
   [
    "ebook-2151",
    "On walks with her two young daughters, Zambreno finds a way to keep writing in the hours she spends caring for them."
   ],
   [
    "ebook-2811",
    "Jones follows the changes in her own mind and body into the science of what happens to a woman when she becomes a mother."
   ],
   [
    "ebook-1038",
    "From pregnancy apps to targeted ads, Hess tracks how much of her experience of having a baby is shaped by what appears on her screen."
   ],
   [
    "48759583",
    "Ernaux returns to 1963, when she was a student looking for a way to end a pregnancy in a country where abortion was a crime."
   ],
   [
    "ebook-1084",
    "Lattanzi tells the story of trying to have a child, including the thoughts she was most ashamed to say out loud."
   ],
   [
    "ebook-683",
    "Frizzell looks back on the years when every choice about work, love and where to live seemed to hide the same question about having a baby."
   ],
   [
    "ebook-554",
    "Manguso kept a diary for twenty-five years out of fear of losing time, until having a son changed what she needed to remember."
   ],
   [
    "ebook-1382",
    "Reading Ferrante, Lispector and Ernaux, Cavarero looks at the unsettling side of the maternal body that philosophy has preferred to ignore."
   ]
  ]
 },
 "lives": {
  "title": "Self-portraits through others",
  "intro": "A writer sets out to tell the story of a poet, novelist or artist who has died. Somewhere along the way, a self-portrait emerges. A few writers here make the same discovery in their own family archives.",
  "entries": [
   [
    "51498568",
    "As Ní Ghríofa searches for the poet Eibhlín Dubh Ní Chonaill, the hours of her own domestic life become a second story."
   ],
   [
    "53492676",
    "A box of love letters draws Shapland into Carson McCullers’s life and changes how she understands her own queer identity."
   ],
   [
    "222682315",
    "Tracing Elena Garro through conflicting accounts, Barrera also lets us watch her own attachments and doubts take shape."
   ],
   [
    "physical-115",
    "Ballestra’s portrait of Joyce Lussu grows out of the encounter between an established writer and a much younger one finding her way."
   ],
   [
    "25667449",
    "Laing follows artists including Edward Hopper and David Wojnarowicz through New York, gradually giving shape to her own loneliness."
   ],
   [
    "physical-544",
    "Mhairi moves to a Scottish island to write the life of its late poet, Grigor McWatt. Her journals tell the parallel story of trying to make a home there with her daughter."
   ],
   [
    "ebook-198",
    "Trying to write a short entry on Barbara Loden, Léger follows the trail of her film Wanda back to her own mother’s marriage."
   ],
   [
    "ebook-1783",
    "Following the traces of Egyptian novelist Enayat al-Zayyat through Cairo, Mersal revisits her own beginnings as a writer in the city."
   ],
   [
    "ebook-1903",
    "In remembering his friends Rocco Carbone and Pia Pera, Trevi sketches the young writer he was in their company."
   ],
   [
    "ebook-236",
    "Trevi’s years of apprenticeship in Rome come back through the photographer Arturo Patten, the poet Amelia Rosselli and the critic Cesare Garboli."
   ],
   [
    "digital-243",
    "Trying to write about Hervé Guibert’s diaries and fiction, Zambreno borrows his methods to record her own pregnancy and the daily interruptions of illness and care."
   ],
   [
    "ebook-1211",
    "The lives of women remembered as the wives of famous writers give Zambreno a language for the tensions between her own marriage and her work."
   ],
   [
    "ebook-1811",
    "Laing travels across America in the footsteps of six writers who drank, returning along the way to the alcoholism she grew up around."
   ],
   [
    "ebook-2375",
    "Mead has reread Middlemarch since she was a teenager, and following George Eliot’s life helps her take stock of her own."
   ],
   [
    "ebook-756",
    "Nersessian writes an essay for each of Keats’s great odes, and a love story of her own begins to show between the lines."
   ],
   [
    "ebook-2267",
    "Choosing paintings for a Munch exhibition, Knausgaard keeps coming back to his own doubts about what it takes to make something new."
   ],
   [
    "ebook-471",
    "Malcolm sets out to study the biographers of Sylvia Plath and ends up examining her own reasons for taking sides."
   ],
   [
    "ebook-977",
    "After a breakup, Laing walks the length of the Ouse, the river where Virginia Woolf drowned, with Woolf’s books for company."
   ],
   [
    "ebook-1297",
    "Miller looks to the life of the fish scientist David Starr Jordan for a way out of her own despair, then discovers what else he believed."
   ],
   [
    "49333965",
    "Barone investigates her father’s political past in Turin and revisits what it was like to grow up with so many gaps in his story."
   ],
   [
    "136786546",
    "Rivera Garza rebuilds her sister Liliana’s life from papers and conversations, returning to her own experience of being the sister who survived."
   ],
   [
    "101453",
    "Nelson pieces together her aunt Jane’s life through poems and documents, asking how a murder before her birth shaped her own fears."
   ],
   [
    "ebook-2369",
    "When a man goes on trial for her aunt Jane’s murder, Nelson returns to the family history she thought she’d finished writing."
   ],
   [
    "physical-186",
    "Carson gathers fragments of her estranged brother’s life. The spaces between them trace the limits of what a sister can know."
   ],
   [
    "physical-111",
    "An old family photograph with a figure cut out sends Auster back into his father’s past. By the second half of the book, he’s writing about the father he has become."
   ],
   [
    "physical-558",
    "After his father’s death, Mendelsohn revisits the semester they spent reading the Odyssey together. His father’s objections to the poem make him reconsider what he knew as a teacher and what he missed as a son."
   ],
   [
    "physical-515",
    "Manzini returns to her anarchist father’s life in exile and to the girl who could not always stand by him."
   ],
   [
    "ebook-1445",
    "Hunt reads the unfinished novel her father left behind, threading her memories of him through its pages."
   ],
   [
    "ebook-713",
    "Reading the journals of her father, the poet Steve Abbott, Alysia revisits the San Francisco childhood the two of them shared."
   ],
   [
    "physical-127",
    "Bechdel draws her conversations with her mother alongside her reading of the psychoanalyst Donald Winnicott, and puts her own years in therapy on the page."
   ],
   [
    "ebook-2232",
    "Offutt sorts through the hundreds of books his late father wrote, most of them pornography, and remembers growing up in the house where he wrote them."
   ],
   [
    "ebook-2755",
    "Clearing her aunt’s apartment, Stepanova begins a family history that keeps turning into a question about why she wants to write one."
   ],
   [
    "ebook-1699",
    "Petrowskaja travels after the traces of her scattered family, starting from a great-grandmother whose name nobody remembers for certain."
   ],
   [
    "ebook-746",
    "Almost twenty years after his father was murdered in Medellín, Abad writes down what it was like to be so loved by him."
   ],
   [
    "ebook-1605",
    "After decades of near silence, Faludi goes to Budapest to know the parent who has written to say she is now a woman."
   ],
   [
    "ebook-1780",
    "A stranger posts a honeymoon photograph of Ypi’s grandmother, and the search for the woman in it leads through archives across Europe."
   ],
   [
    "ebook-1256",
    "Aira imagines the German painter Rugendas crossing Argentina in the 1830s, until lightning on the pampas changes his face and the way he paints."
   ],
   [
    "ebook-1857",
    "While she cleans offices in Paris, Lucy Frost goes looking for the vanished river Bièvre and for a lost aunt, and comes close to a life in writing."
   ]
  ]
 },
 "blackness": {
  "title": "Blackness",
  "intro": "How race is seen, named and lived, by writers from Africa, Europe, the Caribbean and the United States.",
  "entries": [
   [
    "51484384",
    "In a letter to his nephew and a long essay, Baldwin asks what America would have to face about itself before it could be free."
   ],
   [
    "physical-304",
    "Ellison’s nameless narrator lives underground, unseen by people who look at him and find only their own ideas."
   ],
   [
    "physical-581",
    "Pecola prays for blue eyes, and Morrison shows who taught a little girl that she needed them."
   ],
   [
    "57640287",
    "Two childhood friends from Chicago meet again as adults, one of them living as a white woman whose husband has no idea."
   ],
   [
    "digital-235",
    "Writing during the Algerian war, Fanon looks at what colonial rule does to the mind, and at the cost of undoing it."
   ],
   [
    "20613761",
    "Rankine collects the small daily moments in which a Black person is overlooked, mistaken or corrected, and lets them pile up."
   ],
   [
    "395220",
    "Lorde grows up in Harlem with Grenadian parents and finds her way to poetry and to the women she loves."
   ],
   [
    "digital-228",
    "Essays and speeches in which Lorde insists that race, gender and sexuality cannot be taken one at a time."
   ],
   [
    "26876784",
    "Ifemelu only becomes Black when she leaves Nigeria for the United States, and starts a blog about it."
   ],
   [
    "54894313",
    "Twelve characters, most of them Black British women, whose lives touch across a century."
   ],
   [
    "ebook-1010",
    "After years of explaining racism to people who would not listen, Eddo-Lodge writes the book that says it once and properly."
   ],
   [
    "ebook-926",
    "Jefferson remembers a childhood in Chicago’s Black elite, where privilege came with very strict rules."
   ],
   [
    "ebook-2639",
    "Sharpe looks at how slavery still shapes the present, and at the care that people find inside it."
   ],
   [
    "ebook-1806",
    "Hartman searches the archives for young Black women who were recorded only as problems, and imagines the lives they wanted."
   ],
   [
    "ebook-1845",
    "Laymon writes to his mother about weight, lies, violence and everything they never said to each other."
   ],
   [
    "ebook-1266",
    "Two young Black artists fall in love in London, in a city where being looked at is not the same as being seen."
   ],
   [
    "physical-897",
    "Wilkerson compares the United States with India and Nazi Germany, and argues that the word for its racial order is caste."
   ],
   [
    "ebook-1528",
    "Malcolm X tells Alex Haley how he became himself, several times over."
   ],
   [
    "ebook-20",
    "Hurston interviews Cudjo Lewis, one of the last survivors of the last known slave ship to reach the United States."
   ],
   [
    "ebook-2253",
    "The women of the Combahee River Collective look back on the statement that changed Black feminism."
   ],
   [
    "ebook-2223",
    "Strings traces the fear of fatness back to the history of race and the slave trade."
   ],
   [
    "ebook-322",
    "Essays on beauty, money and knowledge by a sociologist who has often been told that she is too much."
   ],
   [
    "ebook-208",
    "Als writes about race, desire and friendship through portraits that run from Flannery O’Connor to Michael Jackson."
   ],
   [
    "52582112",
    "Kiros takes Othello apart to ask what has been done with Black bodies on the stage and on the page."
   ],
   [
    "55835966",
    "Shire’s poems hold Somali mothers and daughters, migration and the body, often in the same line."
   ],
   [
    "22237161",
    "A Black farmer in Los Angeles brings back segregation to put his town on the map, in a satire that spares no one."
   ],
   [
    "ebook-910",
    "Busby gathers more than two hundred women writers of African descent from all over the world."
   ]
  ]
 },
 "brigate-rosse": {
  "title": "Brigate rosse",
  "intro": "The Red Brigades and Italy’s armed Seventies, told by those who joined, by those who lost someone and by those born later.",
  "entries": [
   [
    "ebook-2602",
    "From prison, Mario Moretti answers the questions of Carla Mosca and Rossana Rossanda about the group that he led and about the killing of Moro."
   ],
   [
    "digital-217",
    "Braghetti owned the flat where Aldo Moro was held, and remembers the fifty-five days spent on the other side of the wall."
   ],
   [
    "physical-118",
    "Balzerani, one of the leaders of the Red Brigades, goes back over her life in a book that is neither confession nor defence."
   ],
   [
    "digital-008",
    "Gallinari tells how the son of an Emilian farming family became one of the best-known members of the Red Brigades."
   ],
   [
    "ebook-141",
    "A Genoa professor and Dante scholar explains how he ended up in the Red Brigades, and what he found there."
   ],
   [
    "49630353",
    "Iovane invents Jacopo Varega, a young Milanese worker drawn into the Red Brigades, who decides to tell his story to a television journalist."
   ],
   [
    "ebook-34",
    "Palermo, 1978. Three eleven-year-olds are so fascinated by the language of the Red Brigades that they form a cell of their own."
   ],
   [
    "digital-112",
    "The lives of militants who died with a weapon in their hands, among them Mara Cagol and Walter Alasia."
   ],
   [
    "ebook-1536",
    "Tobagi was three when a left-wing armed group killed her father, a journalist, and as an adult she goes looking for him in his papers."
   ],
   [
    "49333965",
    "After her father’s death Barone finds the records of his trial, and discovers a doctor accused of belonging to an armed group."
   ],
   [
    "ebook-1929",
    "Milan, 1981. A magistrate who investigates an armed cell tries to understand the people who may want him dead."
   ],
   [
    "physical-253",
    "The life of Carlo Rivolta, the young reporter who covered the movement of 1977 and was lost to heroin soon after."
   ],
   [
    "ebook-785",
    "Balestrini and Moroni collect the voices, leaflets and songs of the movements from 1968 to 1977, so that the decade is more than its violence."
   ],
   [
    "ebook-1182",
    "Zavoli’s great television inquiry on paper, with former militants, victims and politicians all asked to explain themselves."
   ],
   [
    "ebook-1117",
    "Gotor follows one generation from the hopes of the late Sixties to the end of the armed struggle."
   ],
   [
    "physical-257",
    "Deaglio tells the decade year by year, with its bombs, its trials and its everyday news."
   ],
   [
    "physical-256",
    "The next volume of Deaglio’s chronicle opens in 1978, the year of Moro."
   ]
  ]
 },
 "chicana": {
  "title": "Chicana",
  "intro": "Mexican American women writing between two countries and two languages, with a few companions from the same border.",
  "entries": [
   [
    "digital-023",
    "Moraga and Anzaldúa bring together radical women of colour in the anthology that gave many of them a first home in print."
   ],
   [
    "ebook-1900",
    "Esperanza grows up in a Chicago neighbourhood that she wants to leave, and promises to come back for the others."
   ],
   [
    "ebook-1480",
    "Stories set on both sides of the Texas border, where women rewrite the legends that they were raised on."
   ],
   [
    "ebook-2647",
    "Every summer the Reyes family drives from Chicago to Mexico City, and Lala unpicks the stories behind her grandmother’s shawl."
   ],
   [
    "34381333",
    "Gurba grows up queer and mixed-race in California and writes about sexual violence with a humour that leaves no one comfortable."
   ],
   [
    "ebook-2627",
    "Gurba’s stories are full of Mexican grandmothers, ghosts and women who refuse to rest in peace."
   ],
   [
    "digital-115",
    "Denver and the American West as seen by Latina women with Indigenous roots, whose families were there long before the border."
   ],
   [
    "ebook-1816",
    "Published in 1885, one of the first novels in English by a Mexican American woman follows a Californio family as it loses its land."
   ],
   [
    "ebook-1968",
    "Mona Mireles, a perfect student, graduates into the 2008 crash and goes back to her parents’ house in Tucson."
   ],
   [
    "ebook-2365",
    "Hernández leaves Guatemala for Los Angeles as a child, and in poems and prose learns what was lost along the way."
   ],
   [
    "ebook-1206",
    "A philosopher in dialogue with Anzaldúa, Lugones thinks about moving between worlds and about the friendships that make it possible."
   ],
   [
    "ebook-1537",
    "In New Mexico a boy learns about good and evil from Ultima, the healer who comes to live with his family."
   ],
   [
    "42181910",
    "Baca writes in the voice of a Salvadoran mother who crosses the border and will not be separated from her son."
   ],
   [
    "ebook-1016",
    "The grandson of a Mexican immigrant, Cantú works for the Border Patrol and cannot leave behind what he saw there."
   ]
  ]
 },
 "between-languages": {
  "title": "Between languages",
  "intro": "Books that turn on translation, or that could only have been written by thinking hard about the language they are in.",
  "entries": [
   [
    "227771562",
    "Teenage boys in Oslo tell their story in a slang that mixes Norwegian with the languages of home, and the Italian version has to invent one of its own."
   ],
   [
    "ebook-1585",
    "Eight-year-old Ainhoa narrates in the Spanish of Afro-Ecuadorian Esmeraldas, full of music, and Marta Rota Nuñez has to keep the beat in Italian."
   ],
   [
    "235926",
    "Weinberger lines up many translations of one short Chinese poem and shows how each of them is a different poem."
   ],
   [
    "46141216",
    "De la Torre translates the same poem of hers again and again, each time by a different rule."
   ],
   [
    "ebook-172",
    "Kate Briggs, who translates Barthes, thinks slowly and generously about what it means to write someone else’s book."
   ],
   [
    "ebook-898",
    "Daniel Hahn kept a diary while translating a novel by Diamela Eltit, with every doubt left in."
   ],
   [
    "55856548",
    "Barton moves to Japan and retells the experience through fifty Japanese words that imitate sounds and feelings."
   ],
   [
    "44009124",
    "The daughter of two deaf parents, raised between Brooklyn and Basilicata, Durastanti makes a family story out of misunderstandings."
   ],
   [
    "258086392",
    "Eleven essays by a writer who is also a translator, named after the words that look alike in two languages and mean different things."
   ],
   [
    "57467778",
    "Paolo Prescher cannot bear dirty words and leaves bilingual Bolzano to look for a clean language in Berlin."
   ],
   [
    "44097546",
    "The last two speakers of a Patagonian language live in the same village and have not spoken to each other for years."
   ],
   [
    "ebook-1661",
    "Giartosio tells his life through alphabets, spelling and the grammar that he had to learn in order to say who he was."
   ],
   [
    "ebook-2529",
    "Meneghello goes back to the village of Malo through its dialect, because some things only exist in the words for them."
   ],
   [
    "ebook-874",
    "Kristof flees Hungary for Switzerland and has to start again in French, which she calls an enemy language."
   ],
   [
    "ebook-1373",
    "Canetti remembers the languages of his childhood, and the harsh months in which his mother taught him German."
   ],
   [
    "ebook-1958",
    "A man found without a memory in wartime Trieste is taken for a Finn, and tries to build himself a self out of Finnish."
   ],
   [
    "ebook-2247",
    "In Beirut, Aaliya translates one book a year into Arabic and puts each one away in a box without showing anyone."
   ],
   [
    "ebook-2570",
    "Eight translators meet in a forest house to work on a great author’s new novel, and then the author disappears."
   ],
   [
    "198216855",
    "Tawada follows a solitary reader of Paul Celan through Berlin, in sentences that take their words apart."
   ],
   [
    "physical-197",
    "Cha moves between English, French, Korean and silence to tell of her mother, of martyrs and of exile."
   ],
   [
    "57945316",
    "At an imagined Oxford, magic runs on what is lost in translation, and the empire runs on the magic."
   ],
   [
    "ebook-2366",
    "Sibylla raises her brilliant son on Greek, Japanese and Kurosawa, in a novel that teaches you to read along."
   ],
   [
    "physical-642",
    "Perlin follows six speakers of endangered languages through New York, which may be the most multilingual city there has ever been."
   ],
   [
    "ebook-896",
    "Sedivy, a linguist who has lived in several languages, writes about how words enter a life and how they leave it."
   ],
   [
    "ebook-131",
    "A linguist gets off the plane in the wrong city, where he cannot understand a single word and no one understands him."
   ]
  ]
 },
 "illness": {
  "title": "Illness",
  "intro": "What happens to a life, and to a sentence, when the body or the mind stops cooperating.",
  "entries": [
   [
    "digital-176",
    "Woolf wonders why illness has never taken its place beside love and war among the great subjects of literature."
   ],
   [
    "ebook-2258",
    "Sontag argues against the stories that we tell about cancer and AIDS, and against the blame hidden inside them."
   ],
   [
    "ebook-156",
    "Lorde writes through breast cancer and a mastectomy, and refuses to pretend that nothing has changed."
   ],
   [
    "ebook-7",
    "Diagnosed at forty-one, Boyer looks at breast cancer as an illness, an industry and a way of being looked at."
   ],
   [
    "physical-905",
    "A Hong Kong novelist loses a breast and writes a book that wanders through medicine, translation and swimming."
   ],
   [
    "ebook-1679",
    "As she is dying, the philosopher Gillian Rose writes a short and fierce book about love, and about refusing easy comfort."
   ],
   [
    "36508441",
    "Gleeson maps her life through what her body has gone through, from bones and blood to motherhood and grief."
   ],
   [
    "ebook-8",
    "Hattrick and their mother share an illness that doctors struggle to explain, and the book asks who gets to be believed."
   ],
   [
    "40121993",
    "Wang writes from inside schizoaffective disorder, with a precision that undoes most of what is said about it."
   ],
   [
    "231472172",
    "Pierantozzi describes the daily life of a mind under medication, in a language as exact as a dictionary."
   ],
   [
    "45730454",
    "A fever that will not go away turns out to be HIV, and sends Bazzi back to his childhood on the edge of Milan."
   ],
   [
    "ebook-2213",
    "Mannocchi, a war reporter, is told that she has multiple sclerosis and turns her attention to her own body and family."
   ],
   [
    "ebook-1145",
    "A writer goes blind at a party in New York, and her need of other people’s eyes becomes frightening."
   ],
   [
    "physical-450",
    "The Hungarian humorist Karinthy hears trains that are not there, and tells the story of his brain tumour almost as a comedy."
   ],
   [
    "ebook-2721",
    "Zorn, from a rich and silent Zurich family, believes that his cancer comes from everything he was taught not to say."
   ],
   [
    "ebook-1815",
    "Berto tells of his father, his neurosis and his analysis in long breathless sentences that are also very funny."
   ],
   [
    "ebook-1280",
    "Dapunt’s poems stay beside a mother who is losing her memory, and find a strange grace there."
   ],
   [
    "ebook-2131",
    "Ernaux visits her mother, who has Alzheimer’s, and writes down what she sees without softening it."
   ],
   [
    "ebook-1332",
    "De Beauvoir sits with her dying mother and is surprised by the strength of what she feels."
   ],
   [
    "25399132",
    "Ivan Ilyich has lived exactly as he should, and only while dying begins to ask whether it was a life."
   ],
   [
    "57000160",
    "Casey gives a voice to the women who were photographed and displayed as hysterics in a Paris hospital."
   ],
   [
    "ebook-1176",
    "Six of the twelve Galvin children were diagnosed with schizophrenia, and Kolker follows both the family and the science."
   ],
   [
    "ebook-474",
    "Shilts reconstructs the first years of AIDS in the United States, when many people knew and too few acted."
   ],
   [
    "ebook-1486",
    "Mukherjee writes the history of cancer as a biography, from ancient Egypt to the trials of his own patients."
   ],
   [
    "digital-162",
    "Disabled writers talk about their lives in their own words, and not as anyone’s inspiration."
   ],
   [
    "ebook-357",
    "Olstein lives with migraine and looks for company in philosophy, television and the trial of Joan of Arc."
   ],
   [
    "ebook-2519",
    "Grealy had cancer of the jaw as a child, and writes about growing up with a face that people stared at."
   ]
  ]
 },
 "religion": {
  "title": "Religion",
  "intro": "Believing, losing faith, leaving a community or staying in one to argue.",
  "entries": [
   [
    "34849467",
    "An old pastor in Iowa writes to the young son whom he will not see grow up, and blesses almost everything he looks at."
   ],
   [
    "physical-748",
    "Augustine tells God the story of his own life, and more or less invents autobiography along the way."
   ],
   [
    "ebook-2587",
    "Notes on attention, affliction and God by a philosopher who came close to the Church and chose to stay on its doorstep."
   ],
   [
    "physical-158",
    "Buber retells stories of the Hasidic masters to say that everyone has to start from where they are."
   ],
   [
    "3858832",
    "Three brothers, a murdered father, and the question of whether anything is forbidden if God does not exist."
   ],
   [
    "ebook-353",
    "A Portuguese priest in seventeenth-century Japan has to choose between his faith and the people being tortured because of it."
   ],
   [
    "187181",
    "Two Jewish boys in Brooklyn, one of them Hasidic, become friends over a baseball injury and the Talmud."
   ],
   [
    "ebook-1214",
    "A rabbi’s daughter goes back to Orthodox London for his funeral, and to the woman whom she used to love."
   ],
   [
    "ebook-517",
    "Lamya H reads the stories of the Quran as a queer Muslim woman, and finds people there who look like her."
   ],
   [
    "54381002",
    "Daas is a Muslim, a lesbian and the youngest daughter, and repeats her name at every chapter until all of it fits."
   ],
   [
    "digital-204",
    "Coocoo prays at the mosque with her best friend Nouf and is in love with someone she should not love, in a novel in verse."
   ],
   [
    "ebook-2206",
    "Khadra grows up Muslim in Indiana, and has to work out which parts of her faith really belong to her."
   ],
   [
    "ebook-2363",
    "The women of a remote Mennonite colony have two days to decide whether to stay, to fight or to leave."
   ],
   [
    "ebook-428",
    "Nomi lives in a Mennonite town where half of her family has disappeared, and keeps herself going with jokes."
   ],
   [
    "35133922",
    "Westover grows up in a survivalist Mormon family in Idaho and first enters a classroom at seventeen."
   ],
   [
    "13549500",
    "Winterson’s adoptive mother was a Pentecostal waiting for the end of the world, and did not plan to have a daughter like her."
   ],
   [
    "ebook-2737",
    "Lockwood goes back to live with her father, who is a Catholic priest with a wife, five children and several guitars."
   ],
   [
    "ebook-1306",
    "On his fourteenth birthday John kneels in a Harlem church while the sins of his whole family come back."
   ],
   [
    "physical-613",
    "O’Connor sends grace to people who do not want it, usually with some violence."
   ],
   [
    "15792899",
    "Szybist’s poems return again and again to the Annunciation, and find it in the most ordinary places."
   ],
   [
    "ebook-4",
    "Murgia, a believer and a feminist, asks whether it is possible to be a queer Christian, and answers yes."
   ],
   [
    "ebook-2472",
    "Murgia looks at how the image of Mary has been used to teach women what they should be."
   ],
   [
    "ebook-2419",
    "Adriana Zarri lived as a hermit in the Piedmont countryside, and writes of a solitude with its door open."
   ],
   [
    "ebook-1429",
    "Ginzburg reconstructs the universe of a sixteenth-century miller who told the Inquisition that the world was born like cheese."
   ],
   [
    "digital-074",
    "De Martino studies magic in the villages of Lucania, as a way of holding on when life itself feels at risk."
   ],
   [
    "ebook-2162",
    "In a novel written in the Sixties, a priest returns to a Rome that the pope has abandoned for the countryside."
   ]
  ]
 },
 "sexuality": {
  "title": "Sexuality",
  "intro": "Desire, consent, pleasure and work, and how hard it is to talk about any of them honestly.",
  "entries": [
   [
    "56347680",
    "Srinivasan asks uncomfortable questions about desire and politics, and does not pretend to settle them."
   ],
   [
    "52514416",
    "Angel argues that women should not have to know exactly what they want before they are allowed to be safe."
   ],
   [
    "61889842",
    "Barton talks to nineteen people about pornography, and most of them have never said these things aloud before."
   ],
   [
    "42201100",
    "Taddeo spent eight years with three American women in order to write about what they wanted and what it cost them."
   ],
   [
    "40238708",
    "Wiener reports on swingers, egg donation and polygamy, always with her own body in the story."
   ],
   [
    "55824612",
    "Cuter starts from #MeToo to ask what has happened to desire, in an essay that is not afraid of contradiction."
   ],
   [
    "58678518",
    "Eve has a girlfriend whom she loves, posts a picture online, and finds herself in an affair that troubles her politics."
   ],
   [
    "41708558",
    "Valduga writes about sex in strict traditional metre, and the discipline only makes it more shameless."
   ],
   [
    "ebook-1218",
    "For two years Ernaux does nothing but wait for a married man, and describes it without apologising."
   ],
   [
    "6668351",
    "In colonial Indochina a girl of fifteen crosses the Mekong and begins an affair that Duras spent her life rewriting."
   ],
   [
    "ebook-2705",
    "Nin wrote these stories for a collector who told her to leave out the poetry, and she did not obey."
   ],
   [
    "1511451",
    "Tondelli’s first stories run on drugs, music and sex between boys, and were seized for obscenity soon after they came out."
   ],
   [
    "9701827",
    "Paterlini lets Italian teenage boys who love boys speak for themselves, in a country that was not listening."
   ],
   [
    "ebook-1031",
    "An American teacher in Sofia moves between tenderness and violence, and Greenwell follows every shift."
   ],
   [
    "physical-261",
    "Delany remembers the porn cinemas of old Times Square, and the contact between strangers that vanished with them."
   ],
   [
    "digital-233",
    "Rubin’s essays ask who draws the line between good sex and bad sex, and what it protects."
   ],
   [
    "digital-187",
    "Preciado takes testosterone without a prescription and writes a diary of the experiment and a theory of it at once."
   ],
   [
    "ebook-512",
    "Springora was fourteen when a famous writer of about fifty chose her, and at last she puts him inside a book."
   ],
   [
    "digital-047",
    "Carter reads the Marquis de Sade to ask what pornography could tell women about power."
   ],
   [
    "ebook-572",
    "Carson begins with Sappho’s word for love, bittersweet, and follows desire along the gap between two people."
   ],
   [
    "ebook-402",
    "Chris falls for a man named Dick and writes him letters until he hardly matters any more."
   ],
   [
    "ebook-1312",
    "Chen explains what the world looks like to asexual people, and how much everyone else takes for granted."
   ],
   [
    "ebook-974",
    "Sekyiamah interviews women from across Africa and its diaspora about sex, freedom and everything in between."
   ],
   [
    "ebook-2774",
    "Two sex workers look at what different laws really do to the people they claim to protect."
   ],
   [
    "digital-079",
    "Nagoski uses the science of arousal to reassure readers that they are normal."
   ],
   [
    "ebook-376",
    "A therapist wonders why closeness so often puts out desire, and how couples might keep both."
   ],
   [
    "ebook-674",
    "The classic guide to loving more than one person with honesty and good manners."
   ]
  ]
 }
};
let spotlightKey='motherhood';
const sectionURLs={library:'bookshelf',overview:'in-numbers',world:'origins',places:'sense-of-place',themes:'themes-and-moods',metadata:'library-details',archive:'archive'};
// Links shared under the earlier section names still open the right page.
const oldURLs={'world-and-words':'world','form-and-taste':'overview',taste:'overview'};
// Every page keeps its own search and filters; `carried` takes a selection along on purpose.
const filterKeys=['collection','copyLocation','copyOwner','year','genre','country','language','theme','mood','rating','search'],pageFilters={};
const readFilters=()=>Object.fromEntries(filterKeys.map(k=>[k,$(k).value]));
function writeFilters(values){for(const k of filterKeys)$(k).value=values[k]||''}
function selectSection(next,key=spotlightKey,carried){
 if(next!==tab){
  pageFilters[tab]=readFilters();
  writeFilters(carried||pageFilters[next]||{collection:next==='spotlights'?'all':'read'});
  timelinePick=null;
 }
 if(next==='spotlights')spotlightKey=key;
 tab=next;page=0;
}
function writeSection(home=false){
 const url=new URL(location.href);
 url.hash=home?'':tab==='spotlights'?spotlightKey:sectionURLs[tab];
 if(url.href!==location.href)history.pushState(null,'',url);
}
function navigateAtlas(next,key=spotlightKey,carried){
 selectSection(next,key,carried);writeSection();render();
 if(next==='metadata')refreshDetails();
 window.scrollTo({top:0,behavior:'smooth'});
}
function restoreSection(event){
 const hash=location.hash.slice(1);
 if(Object.hasOwn(spotlights,hash))selectSection('spotlights',hash);
 else if(hash==='spotlights')selectSection('spotlights','motherhood');
 else selectSection(Object.keys(sectionURLs).find(k=>sectionURLs[k]===hash||k===hash)||oldURLs[hash]||'library');
 render();
 if(tab==='metadata'&&event)refreshDetails();
}
window.addEventListener('hashchange',event=>{if(initial.length)restoreSection(event)});
if($('atlasHome'))$('atlasHome').onclick=()=>{
 selectSection('library');writeSection(true);
 sort='date-desc';libraryMode='covers';
 $('clear').click();
 window.scrollTo({top:0,behavior:'smooth'});
};
function spotEntries(rows,key){
 const byID=new Map(rows.map(b=>[b.inventoryId||b.id,b]));
 return spotlights[key].entries.map(([id,note])=>[byID.get(id),note]).filter(([book])=>book);
}
function spotlightPage(rows){
 const current=spotlights[spotlightKey];
 const tabs=Object.entries(spotlights).map(([key,s],i)=>{
  const n=spotEntries(rows,key).length;
  return '<button type="button" data-spotlight="'+key+'" aria-pressed="'+(key===spotlightKey)+'"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(s.title)+'</strong><small>'+n+(n===1?' book':' books')+'</small></button>';
 }).join('');
 const entries=spotEntries(rows,spotlightKey);
 let index=0;
 const content=entries.length ? '<div class="spot-grid">'+entries.map(([b,note])=>
  '<button class="spot-book" data-book="'+esc(b.id)+'">'+coverMarkup(b,index++)+'<span class="spot-body"><strong>'+esc(b.title)+'</strong><span class="spot-author">'+esc(b.author)+'</span><span class="spot-note">'+esc(note)+'</span>'+inventoryMark(b)+'</span></button>'
 ).join('')+'</div>' : '';
 return '<section class="spotlights"><div class="spot-choices">'+tabs+'</div><p class="spot-intro">'+esc(current.intro)+'</p>'+(content||empty('No books in this spotlight match my filters.'))+'</section>';
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-spotlight]');
 if(!btn)return;
 selectSection('spotlights',btn.dataset.spotlight);writeSection();render();
 q('[data-spotlight="'+spotlightKey+'"]').focus({preventScroll:true});
});

function render(){
 if(authorMapActive!==(tab==='world')){
   [placePick,otherPick]=[otherPick,placePick];
   [localPick,otherLocal]=[otherLocal,localPick];
   [placeView,otherView]=[otherView,placeView];
   authorMapActive=tab==='world';
 }
 document.body.dataset.view=tab;
 const allMatching=getFiltered();
 filtered=tab==='spotlights'?spotEntries(allMatching,spotlightKey).map(([b])=>b):allMatching;
 chartIndex=0;canvasJobs=[];const [heading,intro]=tabInfo[tab];$('pageTitle').innerHTML=esc(heading.replace(/\.$/,''));$('pageIntro').textContent=intro;$('pageIntro').hidden=!intro;let yrs=[...new Set(filtered.map(year).filter(y=>y!=='Undated'))].sort();$('period').textContent=yrs.length?yrs.length===1?yrs[0]:yrs[0]+'–'+(books.some(b=>hasRead(b)&&year(b)!=='Undated'&&year(b)>yrs.at(-1))?yrs.at(-1):'PRESENT'):'No dates';inventorySummary(filtered);q('.year-stamp').hidden=tab==='spotlights';q('.filterbar').hidden=$('searchBar').hidden=tab==='archive';$('search').placeholder=tab==='library'?'Search books by title or author':tab==='spotlights'?'Search this spotlight':'Search within this page';q('.filter-summary').hidden=tab==='archive';if(tab==='archive')$('period').textContent='2021–2024';qa('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));const beyond=filtered.length||tab==='metadata'?'':outsideResults();$('content').innerHTML=beyond||({spotlights:spotlightPage,overview:selectionOverview,world,places:placesPage,library,metadata,themes:themesPage,archive}[tab])(allMatching);
 if(beyond)$('showMatches').onclick=showMatches;if($('sort')){$('sort').value=sort;$('sort').onchange=e=>{sort=e.target.value;page=0;render()}}requestAnimationFrame(()=>canvasJobs.forEach(drawCanvas));initPlaces();initCovers($('content'))}
function openEditor(id,fresh){const b=fresh||books.find(x=>String(x.id)===String(id));if(!b)return;editing=b.id;editNew=!!fresh;q('#editor .kicker').textContent=fresh?'NEW BOOK':'BOOK RECORD';$('editSave').textContent=fresh?'Add book':'Save changes';$('removeBook').hidden=!!fresh||!b.id.startsWith('added-');$('goodreadsLink').hidden=b.id.startsWith('added-');editBase=structuredClone(b);say('editMsg','');$('editTitle').textContent=fresh?'Add a book':b.title;$('editAuthor').textContent=b.author;$('goodreadsLink').href=safeUrl(b.sourceUrl);const field=(label,key,type='text',val=b[key]??'')=>'<label>'+esc(label)+'<input id="edit-'+key+'" type="'+type+'" '+(type==='number'?'min="0" step="any"':'')+' value="'+esc(val)+'"></label>';const sel=(label,key,opts)=>'<label>'+esc(label)+'<select id="edit-'+key+'">'+opts.map(v=>'<option value="'+esc(v)+'" '+(v===b[key]?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
$('editFields').innerHTML=field('Title','title')+field('Author','author')+sel('Reading status','readingStatus',['Read','Unread'])+field('Date read','date','date')+field('Pages','pages','number')+field('My rating (0–5)','rating','number')+field('Original publication year','publication','number')+sel('Genre','genre',[...new Set([...genres,b.genre||'Unknown'])])+field('Author countries (separate with ; )','countries','text',(b.countries||[]).join('; '))+field('Original language','language')+field('Edition language','editionLanguage')+field('Translator(s), separate with ;','translator')+sel('Translation status','translation',['Unknown','Translated','Original language'])+field('Publisher','publisher')+field('Edition year','editionYear','number')+field('Cover image URL (optional override)','coverUrl');
showInventory(b);$('editTags').innerHTML=placeEditor(b)+tagEditor(b);b.places.forEach(addPlaceRow);$('addPlace').onclick=()=>addPlaceRow();$('editReview').value=b.review||'';$('editNote').value=b.metadataNote||'';$('editCover').innerHTML=fresh?'':coverMarkup(b,0);$('editAlso').innerHTML=alsoOwnedNote(b);$('contributors').textContent=b.id.startsWith('added-')?'':b.additional?'Goodreads additional contributors (not necessarily translators): '+b.additional:'No additional contributors listed in the export.';editTouched=false;$('editor').showModal();$('editor').scrollTop=0;initCovers($('editor'));sharpCover(b)}
// One record per work: the other language editions on my shelves are noted here.
function alsoOwnedNote(b){
 return (b.alsoOwned||[]).map(x=>'I also have it in '+(x.original?'the original '+esc(x.language):x.language===b.editionLanguage?'another '+esc(x.language)+' translation':esc(x.language)+' translation')+': <em>'+esc(x.title)+'</em>'+(x.owned?' ('+esc(x.owned)+')':'')+'.').join('<br>');
}
// Show a small saved cover near its real size, and swap in a large one when Open Library has this edition.
function sharpCover(b){
 const box=q('#editCover .cover'),img=box&&q('img',box);if(!img)return;
 const fit=()=>{const w=Math.min(280,Math.max(126,Math.round(img.naturalWidth*1.25)));if(w<280)box.style.cssText+=';width:'+w+'px;height:'+Math.round(w*1.5)+'px'};
 const check=()=>{
  if(!img.naturalWidth||img.naturalWidth>=280)return;
  fit();
  const isbn=String(b.isbn||'').replace(/[^0-9X]/gi,'');if(!isbn)return;
  const big=new Image();big.alt='';big.referrerPolicy='no-referrer';
  big.onload=()=>{if(big.naturalWidth>=280&&big.naturalWidth<big.naturalHeight&&img.isConnected){box.style.width=box.style.height='';img.replaceWith(big)}};
  big.src='https://covers.openlibrary.org/b/isbn/'+isbn+'-L.jpg?default=false';
 };
 if(img.complete)check();else img.addEventListener('load',check,{once:true});
}
$('editForm').onsubmit=async e=>{e?.preventDefault();if(saving||!editBase)return;const base=editBase,fresh=editNew,b=structuredClone(base);const value=k=>$('edit-'+k).value.trim(), n=k=>value(k)===''?null:Number(value(k));let rating=n('rating');if(rating!==null&&(rating<0||rating>5)){say('editMsg','Rating must be between 0 and 5.',1);return}if(!value('title')||!value('author')){say('editMsg','Title and author are required.',1);return}if(fresh&&books.some(x=>coverNorm(x.title)===coverNorm(value('title'))&&coverNorm(x.author)===coverNorm(value('author')))&&!confirm('This book is already in the diary. Add it a second time? To edit the existing one, cancel and search for it with Collection set to All books.'))return;const places=readPlaces();if(!places||!saveInventory(b))return;b.places=places;for(const k of ['title','author','date','genre','language','editionLanguage','translator','translation','publisher','coverUrl'])b[k]=value(k);b.countries=listify(value('countries'));b.pages=n('pages');b.rating=rating||null;b.publication=n('publication');b.editionYear=n('editionYear');b.review=$('editReview').value;b.metadataNote=$('editNote').value;saveTagEditor(b);bookTypography(b);
 if(!token)return signIn(()=>$('editForm').onsubmit());
 const button=q('button[type=submit]',$('editForm'));
 saving=button.disabled=true;say('editMsg','Saving…');
 try{
  await commitEdits((fresh?'Add: ':'Edit: ')+b.title,{[b.id]:fresh?b:changedFields(base,b)});
  filterOptions();render();if(editBase===base)$('editor').close();
  toast(fresh?'Added. '+(hasRead(b)?'The public site updates in a minute or two.':'Set Collection to All books to see unread books.'):'Saved. The public site updates in a minute or two.');
 }catch(err){
  const text='Not saved: '+err.message;
  if(editBase===base&&$('editor').open)say('editMsg',text+' Everything typed is still here, so try again.',1);else toast(text);
 }finally{saving=button.disabled=false}
};
$('close').onclick=()=>$('editor').close();
// A click that starts and ends on the backdrop closes the book, unless something typed would be lost.
let editTouched=false,pressedOutside=false;
const outsideEditor=e=>{const r=$('editor').getBoundingClientRect();return e.target===$('editor')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};
for(const type of ['input','change'])$('editForm').addEventListener(type,()=>{editTouched=true});
$('editForm').addEventListener('click',e=>{if(e.target.closest('#addCopy,#addPlace,.copy-row button,.place-row button'))editTouched=true});
$('editor').addEventListener('pointerdown',e=>{pressedOutside=outsideEditor(e)});
$('editor').addEventListener('click',e=>{if(pressedOutside&&outsideEditor(e)&&!saving&&(!editTouched||confirm('Close without saving your changes?')))$('editor').close()});
function downloadText(name,txt,type){let blob=new Blob([txt],{type}),url=URL.createObjectURL(blob);let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportCSV(){const keys=['id','title','author','readingStatus','owned','digitalFormat','copies','date','pages','rating','genre','countries','language','editionLanguage','translator','translation','publication','editionYear','publisher','binding','isbn','readCount','additional','review','metadataNote','sourceUrl','coverUrl','places','themes','moods'];const csvField=v=>{let str=Array.isArray(v)?v.join('; '):String(v??'');return '"'+str.replaceAll('"','""')+'"'};downloadText('reading_atlas.csv',[keys.join(','),...books.map(b=>keys.map(k=>csvField(k==='owned'?(b.copies.length||digitalOwned(b)?'Yes':'No'):k==='copies'?b.copies.map(c=>[c.title,c.location,c.owner].join(' · ')):k==='places'?b.places.map(([key,name])=>[name,placeLabel(key)].filter(Boolean).join(', ')):b[k])).join(','))].join('\r\n'),'text/csv;charset=utf-8')}
function exportJSON(){downloadText('reading_atlas_backup.json',JSON.stringify(books,null,2),'application/json')}
function parseCSV(txt){let rows=[],row=[],cell='',quoted=false;for(let i=0;i<txt.length;i++){let ch=txt[i];if(quoted){if(ch==='"'){if(txt[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=ch}else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}if(cell||row.length){row.push(cell);rows.push(row)}let head=rows.shift().map(s=>s.replace(/^\uFEFF/,'').trim());return rows.filter(r=>r.length===head.length).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]])))}
// Keep URLs intact, including apostrophes inside links in reviews.
function smartText(value){
 return typeof value==='string' ? value.replace(/https?:\/\/[^\s<>"]+|'/g,(match,i,str)=>{
   if(match!=="'")return match;
   return (!i||/[\s(“\[]/.test(str[i-1])) && /\p{L}/u.test(str[i+1]||'') && !/^(?:tis|twas|em|cause|til)\b/i.test(str.slice(i+1)) ? '‘' : '’';
 }) : value;
}
function bookTypography(b){
 for(const key of ['title','author','additional','translator','publisher','review','metadataNote','source','binding','shelves']){
   if(typeof b[key]==='string')b[key]=smartText(b[key]);
 }
 for(const c of b.copies||[])for(const key of ['title','owner','location','note'])if(c[key])c[key]=smartText(c[key]);
 if(b.places)b.places=b.places.map(([k,n])=>[k,smartText(n)]);
 return b;
}
function normalize(b){
 b=reconcileEditions(b);
 b={...b,readingStatus:hasRead(b)?'Read':'Unread',copies:(Array.isArray(b.copies)?b.copies:physicalCopies[b.id]||[]).map(c=>({...c}))};
 const inventoryKey=b.inventoryId||String(b.id);
 if(!b.digitalRevision50&&Object.hasOwn(digitalCatalog,inventoryKey)){
  b.digitalFormat=b.digitalFormat??digitalCatalog[inventoryKey];
  if(inventoryKey==='physical-536'||inventoryKey==='digital-222'){
   b.readingStatus='Read';b.readCount=Math.max(1,b.readCount||0);
  }
  b.digitalRevision50=true;
 }
 if(!b.ebookRevision52&&Object.hasOwn(ebookCatalog,inventoryKey)){
  b.digitalFormat=[...new Set([...formatsOf(b),...ebookCatalog[inventoryKey]])].join(' + ');
  b.ebookRevision52=true;
 }
 if((b.id==='physical-611'||b.inventoryId==='physical-611')&&!b.oatesTitle46){
  if(b.title==='Dark waters')b.title='Black Water';
  for(const copy of b.copies)if(copy.title==='Dark waters')copy.title='Black Water';
  b.oatesTitle46=true;
 }
 if(String(b.id)==='42201357'&&!b.folarinOgden){
  if(Array.isArray(b.places)&&!b.places.some(([k,n])=>k==='UT'&&n))b={...b,places:b.places.map(([k,n])=>k==='UT'?['UT','Ogden']:[k,n])};
  b={...b,folarinOgden:true};
 }
 if(String(b.id)==='42201357'&&!b.folarinUtah){
  const places=Array.isArray(b.places)?b.places:[];
  b={...b,folarinUtah:true,places:places.some(([key])=>key==='UT')?places:[...places,...placeSeeds[b.id]]};
 }
 if(newPlaceSeeds[b.id]&&!b.placePass28){
   b={...b,placePass28:true,places:b.places?.length?b.places:newPlaceSeeds[b.id]};
 }
 if(b.id==='6747385'&&Array.isArray(b.places))b={...b,places:b.places.flatMap(p=>p[0]==='Russia'&&p[1]==='Moscow and St Petersburg'?[['Russia','Moscow'],['Russia','St Petersburg']]:[p])};
 if(['91239751','57155092'].includes(String(b.id))&&!b.californiaSetting){
 const saved=Array.isArray(b.places)?b.places:[];
 b={...b,californiaSetting:1,places:saved.some(([key])=>key==='CA')?saved:[...saved,...placeSeeds[b.id]]};
 }
 b={...b,places:(Array.isArray(b.places)?b.places:placeSeeds[b.id]||[]).filter(p=>Array.isArray(p)&&placeKeys.includes(p[0])).map(([k,n])=>[k,String(n||'')])};return enrichSweep(bookTypography(normalizeAtlasTags(enrichBook({...b,id:String(b.id),title:String(b.title||''),author:String(b.author||''),review:String(b.review||''),date:String(b.date||''),countries:listify(b.countries),genre:normalizeGenre(b.genre),language:b.language||'Unknown',editionLanguage:b.editionLanguage||'',translator:b.translator||'',translation:b.translation||'Unknown',metadataStatus:b.metadataStatus||'Draft',sourceUrl:b.sourceUrl||(/^(physical|digital|ebook|added)-/.test(String(b.id))?'':'https://www.goodreads.com/book/show/'+b.id)}))))}
function csvBook(row,existing){const n=v=>v&&Number.isFinite(Number(v))?Number(v):null;const id=String(row['Book Id']);let raw={id,readingStatus:'Read',title:row.Title||'',author:row.Author||'',date:(row['Date Read']||'').replaceAll('/','-'),added:(row['Date Added']||'').replaceAll('/','-'),pages:n(row['Number of Pages']),rating:n(row['My Rating'])||null,publication:n(row['Original Publication Year']),editionYear:n(row['Year Published']),publisher:row.Publisher||'',binding:row.Binding||'',isbn:(row.ISBN13||row.ISBN||'').replace(/[^0-9X]/g,''),readCount:n(row['Read Count'])||1,additional:row['Additional Authors']||'',review:(row['My Review']||'').replace(/<br\s*\/?>/gi,'\n'),shelves:row.Bookshelves||'',sourceUrl:'https://www.goodreads.com/book/show/'+id};return normalize({...existing,...raw,genre:existing?.genre||(String(row.Bookshelves).includes('poetry')?'Poetry':'Unknown'),countries:existing?.countries||[],language:existing?.language||'Unknown',editionLanguage:existing?.editionLanguage||'',translator:existing?.translator||'',translation:existing?.translation||'Unknown'})}
$('import').onchange=async e=>{let file=e.target.files[0];if(!file)return;if(!token){e.target.value='';signIn(()=>toast('Signed in. Choose the file again to import it.'));return}try{let txt=await file.text(),data;if(file.name.toLowerCase().endsWith('.json')){data=JSON.parse(txt);if(!Array.isArray(data)||!data.length||!data.every(b=>b.id&&b.title&&b.author))throw Error('Not a Reading diary backup.');data=withInventory(data)}else{let parsed=parseCSV(txt);if(!parsed.length||!('Book Id' in parsed[0])||!('Exclusive Shelf' in parsed[0]))throw Error('Choose the original Goodreads library export or a Reading diary JSON backup.');let lookup=new Map(books.map(b=>[String(b.id),b]));data=parsed.filter(x=>x['Exclusive Shelf']==='read').map(x=>csvBook(x,lookup.get(String(x['Book Id']))));if(!data.length)throw Error('No Read-shelf books found.');data=mergeRead(data)}if(!confirm('Update this archive with '+data.length+' books? This changes the public site. Export a JSON backup first to keep a copy of the current records.'))return;toast('Saving…');await commitEdits('Import '+file.name,listChanges(data,books));filterOptions();page=0;render();toast('Imported '+data.length+' books.')}catch(err){toast('Import failed: '+err.message)}finally{e.target.value=''}};
document.addEventListener('click',e=>{const mc=e.target.closest('[data-map-country]');if(mc){const c=mc.dataset.mapCountry;if(tab==='places'){choosePlace(c);return}$('country').value=$('country').value===c?'':c;page=0;render();return}const pt=e.target.closest('[data-timeline]');if(pt){const val=pt.dataset.timeline;timelinePick=(val==='clear'||String(timelinePick)===val)?null:val;render();return}const lm=e.target.closest('[data-library-mode]');if(lm){libraryMode=lm.dataset.libraryMode;render();return}const b=e.target.closest('button[data-tab]');if(b){navigateAtlas(b.dataset.tab,spotlightKey,b.closest('nav')?undefined:readFilters());return}const pair=e.target.closest('[data-tag-pair]');if(pair&&pair.matches('.tag-cell')&&pair.dataset.tagTwoKey==='year'){showThemeYear(pair);return}if(pair){navigateAtlas('library',spotlightKey,{...readFilters(),[pair.dataset.tagPair]:pair.dataset.tagOne,[pair.dataset.tagTwoKey]:pair.dataset.tagTwo});return}const f=e.target.closest('[data-filter]');if(f){setFilter(f.dataset.filter,f.dataset.value);return}const book=e.target.closest('[data-book]');if(book){openEditor(book.dataset.book);return}const p=e.target.closest('[data-page]');if(p&&!p.disabled){page+=Number(p.dataset.page);render();q('.library-tools')?.scrollIntoView({behavior:'smooth'});return}if(e.target.closest('#importBtn'))$('import').click();if(e.target.closest('#exportCsv')||e.target.closest('#exportTop'))exportCSV();if(e.target.closest('#exportJson'))exportJSON()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-filter]')){e.preventDefault();setFilter(e.target.dataset.filter,e.target.dataset.value);return}if((e.key==='Enter'||e.key===' ')&&e.target.matches('svg [data-map-country]')){e.preventDefault();const c=e.target.dataset.mapCountry;if(tab==='places'){choosePlace(c);return}$('country').value=$('country').value===c?'':c;page=0;render();return}if((e.key==='Enter'||e.key===' ')&&e.target.matches('tr[data-book]')){e.preventDefault();openEditor(e.target.dataset.book)}});
for(const k of ['year','genre','country','language','rating','theme','mood'])$(k).onchange=()=>{page=0;render()};$('search').oninput=()=>{page=0;render()};$('clear').onclick=()=>{placePick=localPick='';$('collection').value=tab==='spotlights'?'all':'read';$('copyOwner').value=$('copyLocation').value='';for(const k of ['year','genre','country','language','rating','theme','mood','search'])$(k).value='';page=0;render()};let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>canvasJobs.forEach(drawCanvas),150)});
(async()=>{
 startOwner();
 try{
  const load=async f=>{const r=await fetch(f,{cache:'no-cache'});if(!r.ok)throw Error('Could not load '+f);return r.json()};
  const [data,edits]=await Promise.all([load('./books.json'),load('./edits.json').catch(()=>null)]);
  initial=[...data,...physicalTitles,...digitalTitles,...ebookTitles].map(normalize);
  siteEdits=edits||{};readLocalEdits();rebuildBooks();
  filterOptions();restoreSection();
  if(!edits&&!token)toast('The latest edits did not load. Reload the page to try again.');
 }catch(e){$('content').innerHTML=empty('Unable to load the archive. Please reload the page.');return}
 // The public copy can lag a few minutes behind a save; the owner always sees the newest one.
 if(token)try{siteEdits=(await pullEdits()).edits;rebuildBooks();filterOptions();render()}catch(e){toast(e.message)}
})();
