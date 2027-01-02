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
let html='<div class="stats">'+stat(fmt(arr.length),'Books read','Unique shelf records')+stat(fmt(sum(pg)),'Pages read',pg.length+' books with page counts')+stat(r===null?'—':r.toFixed(2),'Average rating',arr.filter(x=>x.rating).length+' rated books')+stat(fmt(ct.size),'Author countries','Some authors belong to more than one')+stat(fmt(lg.size),'Original languages','Draft classifications')+'</div>';
html+='<div class="grid">'+card('Books through the years','Completed books by recorded date read.',hist(yr,'year',palette[0]),'wide')+card('What I read','',genreDonut(gs),'narrow')+card('Reading calendar','Books finished each month.',heatmap(arr),'wide')+card('My ratings','',hist(count(arr,b=>b.rating?String(b.rating):'Unrated').sort((a,b)=>(Number(a[0])||0)-(Number(b[0])||0)),'rating',palette[1]),'narrow')+card('Accumulated reading','Cumulative count across the selected reading years.',canvasChart('line',yr.map(([y,n])=>[y,cum+=n]),{label:'Cumulative books read by year'}))+card('Most-read authors','',bars(count(arr,b=>b.author).slice(0,11),null,palette[0]))+card('Page volume by year','Sum of edition page counts; titles with unknown pages are excluded.',hist(yr.map(([y])=>[y,sum(pages(arr.filter(b=>year(b)===y)))]),'year',palette[2]),'wide')+card('At a glance','',stat(fmt(authorCount),'Distinct authors','Unique author names in Goodreads')+stat(pg.length?Math.round(avg(pg)):'—','Mean book length','Pages per book with a known count')+stat(fmt(reviewed),'Written reviews',pct(reviewed,arr.length)+'% of books'),'narrow')+card('Do longer books get higher ratings?','Each point is a book with known pages and a personal rating. Click a point to open the record.',canvasChart('scatter',arr.filter(x=>x.rating&&x.pages).map(b=>[b.pages,b.rating,b.title,gColor(b.genre),b.id]),{label:'Scatterplot of book pages versus personal star ratings',xMax:Math.ceil(Math.max(...pg,1)/100)*100}),'wide')+card('Average rating by genre','Only rated books; 5-star scale.',genreGroupedBars(arr,books=>[meanRating(books),books.filter(b=>b.rating).length+' rated'],5,v=>v.toFixed(2)),'narrow')+card('Original publication period','',publicationTimeline(arr),'wide')+card('Rating over time','Average of ratings given to books finished that year; excludes unrated.',bars(yr.map(([y])=>[y,meanRating(arr.filter(x=>year(x)===y))]).filter(x=>x[1]!==null),'year',palette[1],5,v=>v.toFixed(2)),'narrow')+card('Book length distribution','Edition page counts; missing counts excluded.',hist(lengthBins(arr),null,palette[2]))+card('Mean length by genre','Average page count among books with known length.',genreGroupedBars(arr,books=>[avg(pages(books))],null,v=>fmt(Math.round(v))))+'</div>';
let recent=[...arr].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);html+=section('Recently finished','<button class="small outline" data-tab="library">See all books</button>')+(recent.length?'<div class="book-strip">'+recent.map(bookCard).join('')+'</div>':empty());
const high=[...arr].filter(x=>x.rating>=4.5).sort((a,b)=>b.rating-a.rating||b.date.localeCompare(a.date)).slice(0,20),long=[...arr].filter(b=>b.pages).sort((a,b)=>b.pages-a.pages).slice(0,10);
if(high.length)html+=section('Five-star shelf')+'<div class="book-strip">'+high.map(bookCard).join('')+'</div>';
if(long.length)html+=section('Longest reads')+'<div class="book-strip">'+long.map(bookCard).join('')+'</div>';
let reviews=recent.filter(b=>b.review.trim());if(reviews.length<3)reviews=[...arr].filter(b=>b.review.trim()).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);html+=section('In my own words','<button class="small outline" data-tab="library">Read reviews</button>')+reviewCards(reviews.slice(0,6));return html}
function reviewCards(rows){return rows.length?'<div class="review-list">'+rows.map(b=>'<button class="review-card" data-book="'+esc(b.id)+'"><h3>'+esc(b.title)+'</h3><span class="meta">'+esc(b.author)+' · '+esc(stars(b.rating))+'</span><p>'+esc(b.review)+'</p></button>').join('')+'</div>':empty('No written reviews in this selection.')}
function countryTiles(ds){let max=ds[0]?.[1]||1;return '<div class="tile-map">'+ds.map(([c,n])=>'<button class="country-tile" '+attr('country',c)+' style="background:rgba(83,101,77,'+(0.08+n/max*.4).toFixed(2)+')"><small>'+esc(c)+'</small><strong>'+fmt(n)+'</strong></button>').join('')+'</div><p class="map-legend">Each book appears under every country its author belongs to, so counts may add up to more than the number of books.</p>'}
// A bilingual book counts once for each of its languages; anthologies in many languages don't add one.
function languagesOf(b,key='language'){return (b[key]||'Unknown').split(' / ')}
const oneLanguage=l=>l!=='Unknown'&&l!=='Multiple languages';
function world(arr){const ct=count(arr,b=>b.countries?.length?b.countries:['Unknown']),langs=count(arr,b=>languagesOf(b)),trans=count(arr,b=>b.translation||'Unknown'),tp=arr.filter(x=>x.translation==='Translated'),tr=count(tp.filter(x=>x.translator),b=>listify(b.translator)),orig=count(tp,b=>languagesOf(b)),edition=count(arr,b=>languagesOf(b,'editionLanguage')),unique=ct.filter(x=>x[0]!=='Unknown').length;return '<div class="stats geo-stats">'+stat(fmt(unique),'Author countries','')+stat(fmt(langs.filter(x=>oneLanguage(x[0])).length),'Original languages','')+stat(fmt(tp.length),'Translated editions','')+stat(fmt(tr.length),'Named translators','')+'</div><div class="grid">'+authorMap(arr,ct)+card('Reading across the world','Author countries, ranked by number of books. Select to explore.',bars(ct.slice(0,15),'country',palette[0]))+card('Languages of origin','Original language of the work, independent of reading edition.',bars(langs,'language',palette[3]))+card('Reading in translation','Translated vs original-language editions; unknowns remain separate.',donut(trans,null,l=>({'Translated':palette[1],'Original language':palette[0],'Unknown':palette[6]}[l]||palette[2])))+card('Edition languages','Language of the specific edition read (draft where inferred).',bars(edition,null,palette[3]))+card('Where translations come from','Original language of translated books.',bars(orig,'language',palette[1]))+card('Translators I have read','',bars(tr.slice(0,18),null,palette[1]))+card('Country diversity over time','Distinct known countries associated with books completed in each year.',hist(yearly(arr).map(([y])=>[y,new Set(arr.filter(x=>year(x)===y).flatMap(x=>x.countries||[])).size]),'year',palette[0]))+card('Language diversity over time','Distinct known original languages by year.',hist(yearly(arr).map(([y])=>[y,new Set(arr.filter(x=>year(x)===y).flatMap(x=>languagesOf(x)).filter(oneLanguage)).size]),'year',palette[3]))+'</div>'}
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
 "motherhood":{"title":"Motherhood in non-fiction","intro":"The private experience of becoming a mother, the work of care and the freedom to say no.","books":["physical-563", "22929741", "physical-894", "49616722", "51498568", "physical-484", "36508441", "physical-68", "physical-798", "physical-511", "physical-817", "ebook-540", "ebook-466", "ebook-2760", "ebook-578", "ebook-1003", "ebook-115", "ebook-2842", "ebook-2151", "ebook-2811", "ebook-1038", "48759583", "ebook-1084", "ebook-683", "ebook-554", "ebook-1382", "50388649", "ebook-715", "ebook-458", "digital-006", "digital-120", "ebook-202701-6"]},
 "lives":{"title":"Self-portraits through others","intro":"A writer sets out to tell the story of a poet, novelist or artist who has died. Somewhere along the way, a self-portrait emerges. A few writers here make the same discovery in their own family archives.","books":["51498568", "53492676", "222682315", "physical-115", "25667449", "physical-544", "ebook-198", "ebook-1783", "ebook-1903", "ebook-236", "digital-243", "ebook-1211", "ebook-1811", "ebook-2375", "ebook-756", "ebook-2267", "ebook-471", "ebook-977", "ebook-1297", "49333965", "136786546", "101453", "ebook-2369", "physical-186", "physical-111", "physical-558", "physical-515", "ebook-1445", "ebook-713", "physical-127", "ebook-2232", "ebook-2755", "ebook-1699", "ebook-746", "ebook-1605", "ebook-1780", "ebook-1256", "ebook-1857", "ebook-633", "207912330", "ebook-696", "58967170", "208030475", "22394469", "ebook-1338", "ebook-2170", "ebook-202701-8", "ebook-202701-10"]},
 "blackness":{"title":"Blackness","intro":"How race is seen, named and lived, by writers from Africa, Europe, the Caribbean and the United States.","books":["51484384", "physical-304", "physical-581", "57640287", "digital-235", "20613761", "395220", "digital-228", "26876784", "54894313", "ebook-1010", "ebook-926", "ebook-2639", "ebook-1806", "ebook-1845", "ebook-1266", "physical-897", "ebook-1528", "ebook-20", "ebook-2253", "ebook-2223", "ebook-322", "ebook-208", "52582112", "55835966", "22237161", "ebook-910", "physical-583", "37415", "ebook-2800", "ebook-1685", "ebook-799", "6792458", "69711", "42201357", "ebook-456", "digital-239", "ebook-202701-3", "ebook-2788"]},
 "brigate-rosse":{"title":"Brigate rosse","intro":"The Red Brigades and Italy’s armed Seventies, told by those who joined, by those who lost someone and by those born later.","books":["ebook-2602", "digital-217", "physical-118", "digital-008", "ebook-141", "49630353", "ebook-34", "digital-112", "ebook-1536", "49333965", "ebook-1929", "physical-253", "ebook-785", "ebook-1182", "ebook-1117", "physical-257", "physical-256", "24485907", "4057610", "44546167", "ebook-1895", "ebook-973"]},
 "chicana":{"title":"Chicana","intro":"Mexican American women writing between two countries and two languages, with a few companions from the same border.","books":["digital-023", "ebook-1900", "ebook-1480", "ebook-2647", "34381333", "ebook-2627", "digital-115", "ebook-1816", "ebook-1968", "ebook-2365", "ebook-1206", "ebook-1537", "42181910", "ebook-1016", "13124956", "physical-501", "physical-502", "ebook-1330", "ebook-202701-12"]},
 "between-languages":{"title":"Between languages","intro":"Books that turn on translation, or that could only have been written by thinking hard about the language they are in.","books":["227771562", "ebook-1585", "235926", "46141216", "ebook-172", "ebook-898", "55856548", "44009124", "258086392", "57467778", "44097546", "ebook-1661", "ebook-2529", "ebook-874", "ebook-1373", "ebook-1958", "ebook-2247", "ebook-2570", "198216855", "physical-197", "57945316", "ebook-2366", "physical-642", "ebook-896", "ebook-131", "ebook-1319", "198242739", "ebook-1676", "ebook-2458", "ebook-275", "physical-301", "ebook-2835", "ebook-797", "ebook-1171", "41880609", "ebook-202701-8", "55856522"]},
 "illness":{"title":"Illness","intro":"What happens to a life, and to a sentence, when the body or the mind stops cooperating.","books":["digital-176", "ebook-2258", "ebook-156", "ebook-7", "physical-905", "ebook-1679", "36508441", "ebook-8", "40121993", "231472172", "45730454", "ebook-2213", "ebook-1145", "physical-450", "ebook-2721", "ebook-1815", "ebook-1280", "ebook-2131", "ebook-1332", "25399132", "57000160", "ebook-1176", "ebook-474", "ebook-1486", "digital-162", "ebook-357", "ebook-2519", "59808605", "165940214", "51720703", "ebook-87", "ebook-2266", "ebook-1793", "ebook-1543", "7703038", "ebook-202701-11", "ebook-202701-14", "ebook-202701-15", "124949367", "49110165"]},
 "religion":{"title":"Religion","intro":"Believing, losing faith, leaving a community or staying in one to argue.","books":["34849467", "physical-748", "ebook-2587", "physical-158", "3858832", "ebook-353", "187181", "ebook-1214", "ebook-517", "54381002", "digital-204", "ebook-2206", "ebook-2363", "ebook-428", "35133922", "13549500", "ebook-2737", "ebook-1306", "physical-613", "15792899", "ebook-4", "ebook-2472", "ebook-2419", "ebook-1429", "digital-074", "ebook-2162", "ebook-73", "ebook-1524", "ebook-2099", "ebook-136", "48642694", "physical-739", "ebook-202701-5"]},
 "sexuality":{"title":"Sexuality","intro":"Desire, consent, pleasure and work, and how hard it is to talk about any of them honestly.","books":["56347680", "52514416", "61889842", "42201100", "40238708", "55824612", "58678518", "41708558", "ebook-1218", "6668351", "ebook-2705", "1511451", "9701827", "ebook-1031", "physical-261", "digital-233", "digital-187", "ebook-512", "digital-047", "ebook-572", "ebook-402", "ebook-1312", "ebook-974", "ebook-2774", "digital-079", "ebook-376", "ebook-674", "ebook-1988", "physical-444", "ebook-1093", "9652737", "9654384", "ebook-202701-2"]}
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
 if(next==='spotlights'){spotlightKey=key;writeFilters({collection:'all'})}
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
 return spotlights[key].books.map(id=>byID.get(id)).filter(Boolean);
}
function spotlightPage(rows){
 const current=spotlights[spotlightKey];
 const tabs=Object.entries(spotlights).map(([key,s],i)=>{
  const n=spotEntries(rows,key).length;
  return '<button type="button" data-spotlight="'+key+'" aria-pressed="'+(key===spotlightKey)+'"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(s.title)+'</strong><small>'+n+(n===1?' book':' books')+'</small></button>';
 }).join('');
 const entries=spotEntries(rows,spotlightKey);
 const content=entries.length?'<div class="shelf-grid">'+entries.map(bookCard).join('')+'</div>':'';
 return '<section class="spotlights"><div class="spot-choices">'+tabs+'</div><p class="spot-intro">'+esc(current.intro)+'</p>'+(content||empty('No books in this spotlight yet.'))+'</section>';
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
 filtered=tab==='spotlights'?spotEntries(allMatching,spotlightKey):allMatching;
 chartIndex=0;canvasJobs=[];const [heading,intro]=tabInfo[tab];$('pageTitle').innerHTML=esc(heading.replace(/\.$/,''));$('pageIntro').textContent=intro;$('pageIntro').hidden=!intro;let yrs=[...new Set(filtered.map(year).filter(y=>y!=='Undated'))].sort();$('period').textContent=yrs.length?yrs.length===1?yrs[0]:yrs[0]+'–'+(books.some(b=>hasRead(b)&&year(b)!=='Undated'&&year(b)>yrs.at(-1))?yrs.at(-1):'PRESENT'):'No dates';inventorySummary(filtered);q('.year-stamp').hidden=tab==='spotlights';q('.filterbar').hidden=$('searchBar').hidden=tab==='archive'||tab==='spotlights';$('search').placeholder=tab==='library'?'Search books by title or author':'Search within this page';q('.filter-summary').hidden=tab==='archive'||tab==='spotlights';if(tab==='archive')$('period').textContent='2021–2024';qa('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));const beyond=filtered.length||tab==='metadata'?'':outsideResults();$('content').innerHTML=beyond||({spotlights:spotlightPage,overview:selectionOverview,world,places:placesPage,library,metadata,themes:themesPage,archive}[tab])(allMatching);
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
