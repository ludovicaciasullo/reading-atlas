"use strict";
const themeTags=['Madri','Case e famiglie','Amoroso','Desiderio','Complicità','Indipendenza','Solitudini','Corpi','Lettino','Cicatrici','Memoria','Patrie e confini','Dissenso','Femminismi','Margini','Misteri','Libri e archivi','Esistenza','Luoghi e paesaggi','Conoscenza','Lavoro e denaro','Natura e altri animali'];
const moodTags=['Malinconico','Perturbante','Onirico','Feroce','Tenero','Ironico','Cerebrale','Documentario','Contemplativo'];
const tagDescriptions={
 'Lavoro e denaro':'Paid and unpaid work, economic insecurity, money and capitalism',
 'Natura e altri animali':'Animals, plants, ecosystems and our relationships with other forms of life',
 'Contemplativo':'Quiet, reflective writing that lingers on what the author observes',
 'Conoscenza':'How we acquire or test knowledge, from scientific discovery and mathematics to philosophical inquiry',
 'Luoghi e paesaggi':'Cities, landscapes and environments explored as subjects in their own right',
 'Madri':'Motherhood and mother–child relationships','Case e famiglie':'Home, family, domesticity and roots','Amoroso':'Romantic love and relationships','Desiderio':'Sexuality, eroticism and desire','Complicità':'Friendship, intimacy and solidarity','Indipendenza':'Emancipation, becoming oneself and autonomy','Solitudini':'Isolation and being alone','Corpi':'The body, illness, disability and ageing','Lettino':'Mental health, psychology and psychoanalysis','Cicatrici':'Trauma, grief, violence and survival','Memoria':'Recollection, memory and the past','Patrie e confini':'Migration, exile, diaspora, national identity and colonialism','Dissenso':'Political dissent, resistance and radical critiques of power','Femminismi':'Gender, patriarchy and feminist ideas','Margini':'Class, work, poverty, race, discrimination and social exclusion','Misteri':'Crime, investigations, secrets and unexplained events','Libri e archivi':'Reading, writing, translation, literary criticism and archival research','Esistenza':'Mortality, meaning, faith and philosophical questions',
 'Malinconico':'Sadness, longing, nostalgia and loss','Perturbante':'Uncanny, unsettling, sinister or disturbing','Onirico':'Dreamlike, surreal, magical or reality slipping out of place','Feroce':'Angry, confrontational, visceral or merciless','Tenero':'Intimate, affectionate, compassionate or emotionally delicate','Ironico':'Funny, satirical, absurd or mischievous','Cerebrale':'Intellectually demanding, analytical or conceptually intricate','Documentario':'A factual or explanatory voice, as in reportage, field guides and documentary accounts'
};
const tagCorrections={
 '25148276':{fields:{language:'English',genre:'Poetry'},note:'User correction: Original language English; genre Poetry.'},
 '53486582':{fields:{translator:''},note:'User correction: Leave translator blank.'},
 '58535898':{fields:{countries:['Kurdish']},note:'User correction: Author nationalities Kurdish.'}
};
// One-time library audit. Each pair is [previous default, new default].
// A user's changes to either dimension take precedence independently.
const libraryAudit41={
 "36537104":{"themes":[["Patrie e confini"],["Luoghi e paesaggi"]]},
 "214614":{"themes":[["Esistenza","Solitudini"],["Luoghi e paesaggi","Solitudini"]]},
 "198627799":{"themes":[["Margini","Patrie e confini"],["Luoghi e paesaggi","Patrie e confini"]]},
 "37549637":{"themes":[["Patrie e confini","Memoria"],["Luoghi e paesaggi","Memoria"]]},
 "28116739":{"themes":[["Esistenza"],["Conoscenza","Esistenza"]]},
 "59808605":{"themes":[["Lettino","Esistenza"],["Lettino","Conoscenza"]]},
 "44776662":{"themes":[["Case e famiglie","Corpi"],["Luoghi e paesaggi","Case e famiglie"]]},
 "30653587":{"themes":[["Memoria","Case e famiglie"],["Luoghi e paesaggi","Memoria"]]},
 "9737502":{"themes":[["Lettino","Corpi"],["Conoscenza","Corpi"]]},
 "31181970":{"themes":[["Amoroso","Patrie e confini"],["Amoroso","Luoghi e paesaggi"]]},
 "25667449":{"themes":[["Solitudini","Margini"],["Solitudini","Luoghi e paesaggi"]]},
 "59054545":{"themes":[["Memoria","Patrie e confini"],["Memoria","Luoghi e paesaggi"]]},
 "6668343":{"themes":[["Margini","Case e famiglie"],["Margini","Luoghi e paesaggi"]]},
 "54824582":{"themes":[["Memoria","Esistenza"],["Memoria","Luoghi e paesaggi"]]},
 "12041837":{"themes":[["Case e famiglie","Complicità"],["Case e famiglie","Luoghi e paesaggi"]]},
 "57483360":{"themes":[["Case e famiglie","Margini"],["Luoghi e paesaggi","Margini"]]},
 "13537891":{"themes":[["Margini","Indipendenza"],["Margini","Luoghi e paesaggi"]]},
 "58529774":{"themes":[["Case e famiglie","Memoria"],["Luoghi e paesaggi","Memoria"]]},
 "8526694":{"themes":[["Solitudini","Patrie e confini","Memoria"],["Luoghi e paesaggi","Patrie e confini"]]},
 "54824901":{"themes":[["Esistenza","Corpi"],["Luoghi e paesaggi","Esistenza"]]},
 "69711":{"themes":[["Patrie e confini","Dissenso"],["Patrie e confini","Dissenso","Luoghi e paesaggi"]]},
 "55307024":{"themes":[["Esistenza","Memoria"],["Luoghi e paesaggi","Memoria"]]},
 "54997327":{"themes":[["Esistenza"],["Conoscenza"]]},
 "9661206":{"themes":[["Libri e archivi","Memoria"],["Libri e archivi","Luoghi e paesaggi"]]},
 "52838617":{"themes":[["Memoria","Margini"],["Luoghi e paesaggi","Margini"]]},
 "78287":{"themes":[["Esistenza","Libri e archivi"],["Luoghi e paesaggi","Esistenza"]]},
 "9771623":{"themes":[["Patrie e confini","Case e famiglie"],["Luoghi e paesaggi","Libri e archivi"]]},
 "23490593":{"themes":[["Patrie e confini","Libri e archivi"],["Luoghi e paesaggi","Libri e archivi"]]},
 "3413108":{"themes":[["Misteri","Libri e archivi"],["Misteri","Conoscenza"]]},
 "9710307":{"themes":[["Libri e archivi","Esistenza"],["Conoscenza","Esistenza"]]},
 "59900070":{"themes":[["Complicità","Cicatrici","Memoria"],["Complicità","Cicatrici"]]},
 "58967170":{"themes":[["Memoria","Case e famiglie","Patrie e confini"],["Memoria","Patrie e confini"]]},
 "302998":{"themes":[["Indipendenza","Margini","Patrie e confini"],["Indipendenza","Patrie e confini"]]},
 "198160068":{"themes":[["Complicità","Patrie e confini","Memoria"],["Complicità","Patrie e confini"]]},
 "53439296":{"themes":[["Case e famiglie","Cicatrici","Memoria"],["Case e famiglie","Cicatrici"]]},
 "34849467":{"themes":[["Case e famiglie","Esistenza","Memoria"],["Case e famiglie","Esistenza"]]},
 "36700347":{"themes":[["Margini","Case e famiglie","Memoria"],["Margini","Case e famiglie"]]},
 "44546167":{"themes":[["Dissenso","Misteri","Memoria"],["Dissenso","Misteri"]]},
 "35950647":{"themes":[["Indipendenza","Dissenso","Complicità"],["Indipendenza","Dissenso"]]},
 "27864673":{"themes":[["Margini","Patrie e confini","Dissenso"],["Margini","Patrie e confini"]]},
 "395220":{"themes":[["Indipendenza","Femminismi","Memoria"],["Indipendenza","Femminismi"]]},
 "209720":{"themes":[["Complicità","Dissenso","Memoria"],["Complicità","Dissenso"]]},
 "3981544":{"themes":[["Complicità","Memoria","Dissenso"],["Complicità","Memoria"]]},
 "17260730":{"themes":[["Cicatrici","Amoroso","Memoria"],["Cicatrici","Amoroso"]]},
 "physical-59":{"themes":[["Libri e archivi","Luoghi e paesaggi"],["Luoghi e paesaggi","Conoscenza"]]},
 "physical-99":{"themes":[["Esistenza"],["Conoscenza","Esistenza"]]},
 "physical-117":{"themes":[["Libri e archivi"],["Libri e archivi","Conoscenza"]]},
 "physical-135":{"themes":[["Lettino"],["Lettino","Conoscenza"]]},
 "physical-148":{"themes":[["Dissenso","Esistenza"],["Conoscenza","Dissenso"]]},
 "physical-154":{"themes":[["Case e famiglie","Margini"],["Case e famiglie","Luoghi e paesaggi"]]},
 "physical-192":{"themes":[["Patrie e confini","Luoghi e paesaggi"],["Patrie e confini","Memoria"]]},
 "physical-202":{"themes":[["Libri e archivi"],["Libri e archivi","Conoscenza"]]},
 "physical-210":{"themes":[["Margini"],["Margini","Conoscenza"]]},
 "physical-273":{"themes":[["Patrie e confini","Luoghi e paesaggi"],["Conoscenza","Luoghi e paesaggi"]]},
 "physical-332":{"themes":[["Lettino","Memoria"],["Conoscenza","Memoria"]]},
 "physical-349":{"themes":[["Libri e archivi","Esistenza"],["Conoscenza","Esistenza"]]},
 "physical-377":{"themes":[["Lettino","Dissenso"],["Conoscenza","Lettino"]]},
 "physical-408":{"themes":[["Lettino"],["Conoscenza","Lettino"]]},
 "physical-420":{"themes":[["Lettino","Memoria"],["Conoscenza","Lettino"]]},
 "physical-423":{"themes":[["Margini"],["Margini","Conoscenza"]]},
 "physical-492":{"themes":[["Complicità","Lettino"],["Complicità","Conoscenza"]]},
 "physical-534":{"themes":[["Dissenso","Patrie e confini"],["Dissenso","Luoghi e paesaggi"]]},
 "physical-540":{"themes":[["Luoghi e paesaggi","Dissenso"],["Memoria","Dissenso"]]},
 "physical-550":{"themes":[["Esistenza","Luoghi e paesaggi"],["Conoscenza","Luoghi e paesaggi"]]},
 "physical-556":{"themes":[["Solitudini","Misteri"],["Solitudini","Esistenza"]]},
 "physical-634":{"themes":[["Memoria"],["Conoscenza","Memoria"]]},
 "physical-670":{"themes":[["Femminismi","Margini"],["Femminismi","Conoscenza"]]},
 "physical-715":{"themes":[["Margini","Memoria"],["Conoscenza","Memoria"]]},
 "physical-743":{"themes":[["Case e famiglie","Memoria"],["Conoscenza","Memoria"]]},
 "physical-791":{"themes":[["Margini"],["Margini","Conoscenza"]],"moods":[["Documentario"],["Cerebrale"]]},
 "physical-866":{"themes":[["Margini","Dissenso"],["Margini","Conoscenza"]]},
 "physical-869":{"themes":[["Dissenso","Luoghi e paesaggi"],["Dissenso"]]},
 "physical-870":{"themes":[["Esistenza"],["Conoscenza"]]},
 "physical-871":{"themes":[["Luoghi e paesaggi","Misteri"],["Luoghi e paesaggi","Conoscenza"]]},
 "physical-873":{"themes":[["Luoghi e paesaggi","Misteri"],["Luoghi e paesaggi","Conoscenza"]]},
 "physical-943":{"themes":[["Esistenza"],["Conoscenza"]]},
 "physical-956":{"themes":[["Luoghi e paesaggi"],["Conoscenza"]]},
 "physical-122":{"themes":[["Solitudini","Luoghi e paesaggi"],["Solitudini","Esistenza"]]},
 "physical-291":{"themes":[["Complicità","Dissenso"],["Complicità"]],"moods":[["Feroce"],["Ironico"]]},
 "physical-403":{"themes":[["Libri e archivi","Dissenso"],["Memoria","Dissenso"]]},
 "physical-449":{"themes":[["Dissenso"],["Esistenza","Dissenso"]]},
 "physical-455":{"themes":[["Complicità","Indipendenza"],["Complicità","Luoghi e paesaggi"]],"moods":[["Feroce"],["Malinconico"]]},
 "physical-728":{"moods":[["Feroce"],["Perturbante"]]},
 "physical-730":{"moods":[["Feroce"],["Malinconico"]]},
 "physical-800":{"themes":[["Cicatrici","Dissenso"],["Cicatrici","Margini"]],"moods":[["Documentario"],["Perturbante"]]},
 "physical-809":{"moods":[["Feroce"],["Ironico"]]},
 "physical-856":{"moods":[["Feroce"],["Ironico"]]}
};
function normalizeAtlasTags(b){
 if(Object.hasOwn(b,'themes'))b.themes=listify(b.themes).map(t=>t==='Furia'?'Dissenso':t);
 const seed=atlasTagSeeds[String(b.id)]||{themes:[],moods:[]};
 const normalizeTags=(values,vocab,cap)=>[...new Set(listify(values).filter(x=>vocab.includes(x)))].slice(0,cap);
 // Confirmed tag batch: apply once to fresh/default assignments, but keep any
 // independently edited browser values and never reset a later user edit.
 const reviewedPrior=atlasTagReviewUpdates[String(b.id)];
 if(reviewedPrior&&b.atlasTagReviewVersion!==1){
   const same=(a,c)=>JSON.stringify(listify(a))===JSON.stringify(c);
   if(!Object.hasOwn(b,'themes')||same(b.themes,reviewedPrior.themes))b.themes=[...seed.themes];
   if(!Object.hasOwn(b,'moods')||same(b.moods,reviewedPrior.moods))b.moods=[...seed.moods];
   if(same(b.themes,seed.themes)&&same(b.moods,seed.moods))b.tagStatus='Reviewed';
   b.atlasTagReviewVersion=1;
 }


 // Fill or revise only moods matching the previous defaults. Existing independent
 // edits are kept and these mood-only updates do not confirm unreviewed themes.
 const previousMood=atlasTagMoodUpdates[String(b.id)];
 if(previousMood&&b.atlasMoodRevision!==1){
   if(!Object.hasOwn(b,'moods')||JSON.stringify(listify(b.moods))===JSON.stringify(previousMood))b.moods=[...seed.moods];
   b.atlasMoodRevision=1;
 }

 // One-time coherence pass on default draft tags. Independently reviewed or
 // edited browser records are not overwritten; themes and moods migrate separately.
 const auditPrior=atlasTagAuditUpdates[String(b.id)];
 if(auditPrior&&b.atlasTagAuditRevision!==1){
   if(b.tagStatus!=='Reviewed'){
     const same=(a,c)=>JSON.stringify(listify(a))===JSON.stringify(c);
     if(!Object.hasOwn(b,'themes')||same(b.themes,auditPrior.themes))b.themes=[...seed.themes];
     if(!Object.hasOwn(b,'moods')||same(b.moods,auditPrior.moods))b.moods=[...seed.moods];
   }
   b.atlasTagAuditRevision=1;
 }
 const prior=priorDissensoThemes[String(b.id)];
 if(prior&&b.dissensoRevision!==1){
   if(b.tagStatus!=='Reviewed'&&JSON.stringify(b.themes)===JSON.stringify(prior))b.themes=[...seed.themes];
   b.dissensoRevision=1;
 }
 b.themes=normalizeTags(Object.hasOwn(b,'themes')?b.themes:seed.themes,themeTags,3);
 b.moods=normalizeTags(Object.hasOwn(b,'moods')?b.moods:seed.moods,moodTags,2);
 b.tagStatus=b.tagStatus==='Reviewed'?'Reviewed':b.themes.length||b.moods.length?'Draft':'Untagged';
 // Apply the three requested metadata corrections once to preexisting browser records.
 // Existing saved edits and notes are otherwise unchanged, and subsequent edits win.
 const correction=tagCorrections[String(b.id)];
 if(correction&&b.readingAtlasCorrectionVersion!==1){
   for(const [field,value] of Object.entries(correction.fields))b[field]=Array.isArray(value)?[...value]:value;
   if(!String(b.metadataNote||'').includes(correction.note))b.metadataNote=[b.metadataNote,correction.note].filter(Boolean).join('\n\n');
   b.readingAtlasCorrectionVersion=1;
 }
 // User-confirmed literary form correction, also applied to preexisting browser records.
 if(String(b.id)==='50801504'&&b.atlasCorpsFormRevision!==1){
   b.genre='Literary non-fiction';
   const note='User correction: Literary non-fiction; a collection of interviews interwoven with personal experience, rather than a novel.';
   if(!String(b.metadataNote||'').includes(note))b.metadataNote=[b.metadataNote,note].filter(Boolean).join('\n\n');
   b.atlasCorpsFormRevision=1;
 }
 const change=libraryAudit41[String(b.id)];
 if(change&&!b.libraryAudit41){
   if(b.tagStatus!=='Reviewed'){
     for(const [field,[before,after]] of Object.entries(change)){
       if(JSON.stringify(b[field])===JSON.stringify(before))b[field]=[...after];
     }
   }
   b.libraryAudit41=true;
 }
 // Approved additions for Mancuso and Labatut, including previously saved records.
 if(['42840001','56822252'].includes(String(b.id))&&!b.conoscenza42){
   if(!b.themes.includes('Conoscenza')&&b.themes.length<3)b.themes=[...b.themes,'Conoscenza'];
   b.conoscenza42=true;
 }
 return b;
}
function tagEditor(b){
 const selectTag=(label,key,items,value)=>'<label>'+esc(label)+'<select id="edit-'+key+'">'+selectOpts(items,'Not assigned').replace('value="'+esc(value||'')+'"','value="'+esc(value||'')+'" selected')+'</select></label>';
 return '<fieldset class="tag-editor"><legend>Themes &amp; moods</legend><p class="muted">Choose a primary theme and mood, with optional secondary tags.</p><div class="edit-grid">'+
 selectTag('Primary theme','theme0',themeTags,b.themes[0])+selectTag('Secondary theme','theme1',themeTags,b.themes[1])+selectTag('Secondary theme','theme2',themeTags,b.themes[2])+
 selectTag('Primary mood','mood0',moodTags,b.moods[0])+selectTag('Secondary mood','mood1',moodTags,b.moods[1])+
 '</div></fieldset>';
}
function saveTagEditor(b){
 const list=(prefix,n)=>[...new Set(Array.from({length:n},(_,i)=>$('edit-'+prefix+i).value).filter(Boolean))];
 b.themes=list('theme',3);b.moods=list('mood',2);
}
function tagChips(b){return [...b.themes,...b.moods].map(t=>'<span class="book-tag '+(moodTags.includes(t)?'mood-tag':'')+'">'+esc(t)+'</span>').join('')}
const archiveRows=[
 [2024,'https://docs.google.com/document/d/1ROOwYa2Yd1c9Tvt3qDp8IMZO4IkbiytjvOBv_sl4z4I/edit','https://public.flourish.studio/visualisation/21082374/'],
 [2023,'https://docs.google.com/document/d/1pfGKodbPpJfqdJgPfIHJjbigoyPwmzJnDqRn1ZcD_eY/edit','https://public.flourish.studio/visualisation/16374900/'],
 [2022,'https://docs.google.com/document/d/1mYFeYJSUPyrhlVh_wwSPdd9yeJDoawNlnF08r_IpWdc/edit','https://public.flourish.studio/visualisation/12316166/'],
 [2021,'https://docs.google.com/document/d/19NJMq6W1YI0SrZGZXkAREe6ybkjot2cacqzS9Wnceng/edit','https://public.flourish.studio/visualisation/8257257/']
];
function archive(){return '<div class="archive-grid">'+archiveRows.map(([year,doc,chart])=>'<article class="card archive-card"><h2>'+year+'</h2><p class="desc">Original annual reading classification</p><div class="archive-links"><a class="outline" href="'+doc+'" target="_blank" rel="noopener">Category notes · Google Docs</a><a class="outline" href="'+chart+'" target="_blank" rel="noopener">Reading visualization · Flourish</a></div></article>').join('')+'</div>'}
const tagCount=(arr,key,tag)=>arr.filter(b=>b[key].includes(tag)).length;
const tagFilterOptions=(vocab,all)=>selectOpts(vocab,all)+'<option value="untagged:">Not assigned</option><optgroup label="Primary only">'+vocab.map(t=>'<option value="primary:'+esc(t)+'">'+esc(t)+' (primary)</option>').join('')+'</optgroup>';
const matchesTag=(values,filter)=>!filter||(filter==='untagged:'?!values.length:filter.startsWith('primary:')?values[0]===filter.slice(8):values.includes(filter));
function tagMatrix(rows,cols,data,label,attrs,total){
 const annual=cols.every(c=>/^\d{4}$/.test(c));
 const values=rows.map(r=>cols.map(c=>{
  const n=data(r,c),base=total(r,c);
  return {n,base,share:base?n/base:0};
 }));
 const max=Math.max(0.001,...values.flat().map(v=>v.share));
 const cell=(r,c,{n,base,share})=>{
  const percent=!base?'—':share>0&&share<0.0005?'&lt;0.1%':Number((share*100).toFixed(1))+'%';
  const info=esc(r+' · '+c+' · '+(base?n+' of '+base+' books ('+percent.replace('&lt;','<')+')':'No books with this theme in the selection'));
  const alpha=share?0.12+0.88*share/max:0;
  const bg=share?'rgba(83,101,77,'+alpha.toFixed(3)+')':'#ebe7dc';
  return '<td><button class="tag-cell" '+attrs(r,c)+' '+(base&&(annual||n)?'':'disabled')+' style="background:'+bg+';color:'+(alpha>.64?'white':'var(--ink)')+'" title="'+info+'" aria-label="'+info+'">'+percent+'</button></td>';
 };
 return '<div class="tag-matrix-scroll"><table class="tag-matrix"><thead><tr><th scope="col">'+esc(label)+'</th>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr><th scope="row" title="'+esc(tagDescriptions[r]||r)+'">'+esc(r)+'</th>'+cols.map((c,j)=>cell(r,c,values[i][j])).join('')+'</tr>').join('')+'</tbody></table></div>';
}
const dataTagPair=(one,v1,two,v2)=>'data-tag-pair="'+esc(one)+'" data-tag-one="'+esc(v1)+'" data-tag-two-key="'+esc(two)+'" data-tag-two="'+esc(v2)+'"';
const moodColors=['#707e96','#993d4a','#887d9e','#b46e52','#9a8360','#c7a153','#516049','#317b83','#8dbbe0'];
function moodPortrait(arr,yrs){
 const values=yrs.map(y=>{const rs=arr.filter(b=>year(b)===y),n=rs.filter(b=>b.moods.length).length;return {y,n,all:rs.length,counts:moodTags.map(m=>rs.filter(b=>b.moods[0]===m).length)}});
 return '<div class="mood-portrait">'+values.map(({y,n,all,counts})=>'<div class="mood-year"><button class="year-button" data-filter="year" data-value="'+esc(y)+'">'+esc(y)+'</button><div class="mood-stacked">'+counts.map((v,i)=>v?'<button '+dataTagPair('year',y,'mood','primary:'+moodTags[i])+' class="mood-segment" style="width:'+(100*v/n).toFixed(3)+'%;background:'+moodColors[i]+'" title="'+esc(moodTags[i]+': '+v+' books with this primary mood')+'" aria-label="'+esc(y+' '+moodTags[i]+': '+v+' books')+'"></button>':'').join('')+(n?'':'<span class="mood-none">No moods tagged</span>')+'</div><span class="mood-coverage">'+n+'/'+all+'</span></div>').join('')+'</div><div class="chart-legend">'+moodTags.map((m,i)=>'<button class="legend-tag" data-filter="mood" data-value="'+esc(m)+'"><i class="swatch" style="background:'+moodColors[i]+'"></i>'+esc(m)+'</button>').join('')+'</div>';
}
// Theme clusters: group themes that share more books than their size alone predicts
// (greedy modularity), lay out each group, then pack the groups without overlap.
// The site's chart colours. A group keeps the colour of the themes it usually holds, so filters don't repaint it.
const clusterInks=['#a34d55','#607d8b','#6f8664','#c19b50','#887b9a','#b46e52'],clusterGrey='#a3a39d';
const themeHome={Amoroso:0,Desiderio:0,Femminismi:0,Indipendenza:0,'Complicità':0,Memoria:1,'Case e famiglie':1,'Libri e archivi':1,'Patrie e confini':1,Madri:1,Cicatrici:1,Margini:3,Dissenso:3,'Lavoro e denaro':3,Esistenza:2,Conoscenza:2,Solitudini:2,'Natura e altri animali':2,'Luoghi e paesaggi':2,Lettino:2,Corpi:2,Misteri:2};
let clusterPartners=new Map();
const bookCount=n=>n.toLocaleString('en-US')+(n===1?' book':' books');
function themeClusters(nodes,links){
 const total=links.reduce((s,l)=>s+l.n,0);let groups=nodes.map(x=>[x]);
 if(!total)return groups;
 const degree=new Map(nodes.map(x=>[x,0]));links.forEach(l=>{degree.set(l.a,degree.get(l.a)+l.n);degree.set(l.b,degree.get(l.b)+l.n)});
 const sum=g=>g.reduce((s,x)=>s+degree.get(x),0);
 for(;;){
  let best=null,gain=1e-9;
  for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
   const shared=links.reduce((s,l)=>s+((groups[i].includes(l.a)&&groups[j].includes(l.b))||(groups[i].includes(l.b)&&groups[j].includes(l.a))?l.n:0),0);
   const g=shared/total-sum(groups[i])*sum(groups[j])/(2*total*total);
   if(g>gain){gain=g;best=[i,j]}
  }
  if(!best)return groups.sort((a,b)=>b.length-a.length);
  groups[best[0]]=groups[best[0]].concat(groups[best[1]]);groups.splice(best[1],1);
 }
}
// Push apart boxes (x,y centre; hw,hh half sizes) until none overlap.
function separate(items,gap,rounds){
 for(let k=0;k<rounds;k++){let moved=false;
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
   const a=items[i],b=items[j],dx=b.x-a.x||.01,dy=b.y-a.y||.01,ox=a.hw+b.hw+gap-Math.abs(dx),oy=a.hh+b.hh+gap-Math.abs(dy);
   if(ox>0&&oy>0){moved=true;if(ox<oy){const m=ox/2*Math.sign(dx);a.x-=m;b.x+=m}else{const m=oy/2*Math.sign(dy);a.y-=m;b.y+=m}}
  }
  if(!moved)return;
 }
}
function settle(items,pull,squash,gap){
 items.forEach((x,i)=>{const t=i*2.4;x.x=Math.cos(t)*60*Math.sqrt(i);x.y=Math.sin(t)*60*Math.sqrt(i)});
 for(let step=0;step<260;step++){
  const cool=1-step/260;
  for(const [a,b,s] of pull){const dx=(b.x-a.x)*.05*s*cool,dy=(b.y-a.y)*.05*s*cool;a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy}
  items.forEach(x=>{x.x*=1-.02*cool;x.y*=1-.02*squash*cool});
  separate(items,gap,2);
 }
 separate(items,gap,600);
}
// Try the groups in different positions around an ellipse; keep the compact one with the shortest ties.
function arrange(groups,ties,phone){
 const gap=phone?14:26,target=1.75,fixed=groups.slice(6),orders=[];
 const permute=(rest,done)=>rest.length?rest.forEach((x,i)=>permute(rest.toSpliced(i,1),[...done,x])):orders.push(done);
 permute(groups.slice(1,6),[groups[0]]);
 let best=null;
 for(const order of orders){
  const ring=order.concat(fixed);
  if(phone){let y=0;ring.forEach(g=>{g.x=0;g.y=y+g.hh;y+=2*g.hh+gap})}
  else ring.forEach((g,i)=>{const t=Math.PI*(1.25+2*i/ring.length);g.x=Math.cos(t)*620;g.y=Math.sin(t)*330});
  if(!phone)for(let k=0;k<70;k++){ring.forEach(g=>{g.x*=.95;g.y*=.95});separate(ring,gap,4)}
  if(!phone)separate(ring,gap,400);
  const e=extent(ring),shape=phone?1:Math.max(e.w/e.h/target,target*e.h/e.w);
  const score=Math.sqrt(e.w*e.h)*shape+.35*ties.reduce((s,[a,b,n])=>s+n*Math.hypot(a.x-b.x,a.y-b.y),0);
  if(!best||score<best.score)best={score,at:ring.map(g=>[g,g.x,g.y])};
 }
 best.at.forEach(([g,x,y])=>{g.x=x;g.y=y});
}
function extent(items){
 const l=Math.min(...items.map(x=>x.x-x.hw)),r=Math.max(...items.map(x=>x.x+x.hw)),t=Math.min(...items.map(x=>x.y-x.hh)),b=Math.max(...items.map(x=>x.y+x.hh));
 return {cx:(l+r)/2,cy:(t+b)/2,w:r-l,h:b-t};
}
function themeNetwork(arr){
 const nodes=themeTags.map(t=>({label:t,count:tagCount(arr,'themes',t)})).filter(x=>x.count);
 if(!nodes.length)return empty('No themes in this selection.');
 const phone=matchMedia('(max-width:760px)').matches,max=Math.max(...nodes.map(x=>x.count));
 nodes.forEach(x=>{x.r=7+17*Math.sqrt(x.count/max);x.hw=Math.max(x.r,x.label.length*4.1);x.hh=x.r+17});
 const links=[];
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j],n=arr.filter(x=>x.themes.includes(a.label)&&x.themes.includes(b.label)).length;if(n)links.push({a,b,n})}
 links.sort((a,b)=>b.n-a.n);
 const partners=x=>links.filter(l=>l.a===x||l.b===x).map(l=>[l.a===x?l.b:l.a,l.n]);
 clusterPartners=new Map(nodes.map(x=>[x.label,{count:x.count,with:partners(x).map(([y,n])=>[y.label,n])}]));
 const linkMax=links[0]?.n||1;
 const groups=themeClusters(nodes,links).map(items=>{
  const inside=links.filter(l=>items.includes(l.a)&&items.includes(l.b));
  settle(items,inside.map(l=>[l.a,l.b,l.n/linkMax]),phone?.7:1.4,16);
  const e=extent(items);items.forEach(x=>{x.x-=e.cx;x.y-=e.cy});
  return {items,x:0,y:0,hw:e.w/2+20,hh:e.h/2+18};
 });
 const taken=new Set();
 groups.flatMap(g=>g.items.length>1?clusterInks.map((_,i)=>({g,i,v:g.items.reduce((s,x)=>s+(themeHome[x.label]===i?x.count:0),0)})):[]).sort((a,b)=>b.v-a.v).forEach(({g,i})=>{if(!g.ink&&!taken.has(i)){taken.add(i);g.ink=clusterInks[i]}});
 const ties=[];
 for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){const n=links.reduce((s,l)=>s+((groups[i].items.includes(l.a)&&groups[j].items.includes(l.b))||(groups[j].items.includes(l.a)&&groups[i].items.includes(l.b))?l.n:0),0);if(n)ties.push([groups[i],groups[j],n])}
 const tieMax=Math.max(1,...ties.map(t=>t[2]));
 arrange(groups,ties.map(([a,b,n])=>[a,b,n/tieMax]),phone);
 groups.forEach(g=>g.items.forEach(x=>{x.x+=g.x;x.y+=g.y;x.group=g}));
 // Within a group, every theme's two strongest links and then the strongest overall.
 // Links between groups are drawn faintly: every theme's two strongest links overall are always there.
 const own=x=>links.filter(l=>(l.a===x||l.b===x)&&l.a.group===l.b.group),shown=new Set(nodes.flatMap(x=>own(x).slice(0,2)));
 for(const l of links){if(shown.size>=30)break;if(l.a.group===l.b.group)shown.add(l)}
 for(const x of nodes)links.filter(l=>l.a===x||l.b===x).slice(0,3).forEach(l=>shown.add(l));
 const e=extent(groups),w=Math.max(e.w+8,phone?360:860),h=e.h+8;
 const lines=[...shown].sort((a,b)=>a.n-b.n).map(({a,b,n})=>{const same=a.group===b.group;return '<line data-a="'+esc(a.label)+'" data-b="'+esc(b.label)+'" x1="'+a.x.toFixed(1)+'" y1="'+(a.y-15).toFixed(1)+'" x2="'+b.x.toFixed(1)+'" y2="'+(b.y-15).toFixed(1)+'" class="'+(same?'inside':'across')+'" data-link style="'+(same?'stroke:'+(a.group.ink||clusterGrey)+';':'')+'--w:'+(same?.9+2.8*n/linkMax:.8+1.8*n/linkMax).toFixed(2)+'px"/><line class="link-hit" data-n="'+n+'" x1="'+a.x.toFixed(1)+'" y1="'+(a.y-15).toFixed(1)+'" x2="'+b.x.toFixed(1)+'" y2="'+(b.y-15).toFixed(1)+'"/>'}).join('');
 const marks=nodes.map(x=>'<g role="button" tabindex="0" class="network-node" data-filter="theme" data-value="'+esc(x.label)+'" data-theme-node="'+esc(x.label)+'" aria-label="'+esc(x.label+': '+bookCount(x.count)+'. '+partnerText(x.label))+'"><rect x="'+(x.x-x.hw).toFixed(1)+'" y="'+(x.y-x.hh).toFixed(1)+'" width="'+(2*x.hw).toFixed(1)+'" height="'+(2*x.hh).toFixed(1)+'" fill="transparent"/><circle cx="'+x.x.toFixed(1)+'" cy="'+(x.y-15).toFixed(1)+'" r="'+x.r.toFixed(1)+'" style="fill:'+(x.group.ink||clusterGrey)+'"/><text x="'+x.x.toFixed(1)+'" y="'+(x.y-15+x.r+16).toFixed(1)+'" text-anchor="middle">'+esc(x.label)+'</text><text class="node-count" x="'+x.x.toFixed(1)+'" y="'+(x.y-15+x.r+30).toFixed(1)+'" text-anchor="middle">'+x.count+'</text></g>').join('');
 const rows=groups.flatMap(g=>[...g.items].sort((a,b)=>b.count-a.count)).map(x=>'<tr><th scope="row">'+esc(x.label)+'</th><td>'+x.count+'</td><td>'+(partners(x).slice(0,3).map(([y,n])=>esc(y.label)+' ('+n+')').join(', ')||'—')+'</td></tr>').join('');
 return '<svg class="tag-network" viewBox="'+[e.cx-w/2,e.cy-h/2,w,h].map(v=>v.toFixed(1)).join(' ')+'" role="group" aria-label="Themes grouped by how often they appear in the same book. Select a theme to filter the library.">'+lines+marks+'</svg><p class="network-note" data-network-note>'+networkHint+'</p><details class="network-list"><summary>See it as a list</summary><table><thead><tr><th scope="col">Theme</th><th scope="col">Books</th><th scope="col">Most often with</th></tr></thead><tbody>'+rows+'</tbody></table></details>';
}
const networkHint='Bigger circles mean more books; thicker lines mean more books in common. Point at a theme or a line to follow it, or select a theme to see its books.';
function partnerText(t){const p=clusterPartners.get(t);return p?.with.length?'Most often with '+p.with.slice(0,4).map(([y,n])=>y+' ('+n+')').join(', ')+'.':'Never paired with another theme here.'}
function focusTheme(target){
 const node=target?.closest?.('[data-theme-node]'),svg=q('.tag-network');if(!svg)return;
 const hit=target?.classList?.contains('link-hit')?target:null,link=hit?.previousElementSibling;
 svg.querySelectorAll('.hot').forEach(l=>l.classList.remove('hot'));
 if(link){link.classList.add('hot');svg.classList.remove('focused');svg.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));q('[data-network-note]').innerHTML='<strong>'+esc(link.dataset.a)+' + '+esc(link.dataset.b)+'</strong> · '+bookCount(Number(hit.dataset.n))+' in common.';return}
 const note=q('[data-network-note]'),t=node?.dataset.themeNode;
 svg.classList.toggle('focused',!!t);
 const near=new Set([t]);
 svg.querySelectorAll('[data-link]').forEach(l=>{const on=!!t&&(l.dataset.a===t||l.dataset.b===t);l.classList.toggle('on',on);if(on)near.add(l.dataset.a).add(l.dataset.b)});
 svg.querySelectorAll('[data-theme-node]').forEach(g=>g.classList.toggle('on',!!t&&near.has(g.dataset.themeNode)));
 if(t)note.innerHTML='<strong>'+esc(t)+'</strong> · '+bookCount(clusterPartners.get(t).count)+'. '+esc(partnerText(t));else note.textContent=networkHint;
}
document.addEventListener('pointerover',e=>{if(e.target.closest?.('.tag-network')||q('.tag-network.focused, .tag-network .hot'))focusTheme(e.target)});
document.addEventListener('focusin',e=>{if(e.target.closest?.('[data-theme-node]')||q('.tag-network.focused'))focusTheme(e.target)});
function themePhases(arr,yrs){
 return '<div class="phase-list">'+yrs.map(y=>{let rs=arr.filter(b=>year(b)===y),set=rs.filter(b=>b.themes.length),rank=themeTags.map(t=>[t,set.filter(b=>b.themes[0]===t).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||themeTags.indexOf(a[0])-themeTags.indexOf(b[0])).slice(0,3);return '<div class="phase-row"><strong>'+esc(y)+'</strong><div class="phase-tags">'+(rank.length?rank.map(([t,n])=>'<button '+dataTagPair('year',y,'theme','primary:'+t)+' class="phase-tag">'+esc(t)+' <b>'+n+'</b></button>').join(''):'<span class="muted">No primary themes</span>')+'</div></div>'}).join('')+'</div>';
}
function themeRatings(arr,key,tags,filterKey,color){
 const ds=tags.map(t=>{const rs=arr.filter(b=>b[key].includes(t)&&b.rating>0);return [t,meanRating(rs),rs.length+' rated books']}).filter(x=>x[1]!==null).sort((a,b)=>b[1]-a[1]);
 return bars(ds,filterKey,color,5,n=>n.toFixed(2));
}
function themesPage(arr){
 const yrs=yearly(arr).map(x=>x[0]).filter(y=>y!=='Undated');
 const dictionary='<details class="tag-dictionary"><summary>Browse all '+(themeTags.length+moodTags.length)+' tag definitions</summary><div class="tag-vocabulary"><div><h3>Themes</h3>'+themeTags.map(t=>'<button class="tag-definition" data-filter="theme" data-value="'+esc(t)+'"><strong>'+esc(t)+'</strong><span>'+esc(tagDescriptions[t])+'</span></button>').join('')+'</div><div><h3>Moods</h3>'+moodTags.map(t=>'<button class="tag-definition" data-filter="mood" data-value="'+esc(t)+'"><strong>'+esc(t)+'</strong><span>'+esc(tagDescriptions[t])+'</span></button>').join('')+'</div></div></details>';
 const counts=themeTags.map(t=>[t,tagCount(arr,'themes',t)]).sort((a,b)=>b[1]-a[1]),mcounts=moodTags.map(t=>[t,tagCount(arr,'moods',t)]).sort((a,b)=>b[1]-a[1]);
 return dictionary+'<div class="grid">'+
 (yrs.length?card('Thematic heatmap','Share of each year’s books with each theme. Books can have multiple themes.',tagMatrix(themeTags,yrs,(t,y)=>tagCount(arr.filter(b=>year(b)===y),'themes',t),'Theme',(t,y)=>dataTagPair('theme',t,'year',y),(_,y)=>arr.filter(b=>year(b)===y).length),'full'):'')+
 (yrs.length?card('Yearly emotional portrait','Distribution of primary moods among mood-tagged books. Coverage shown as tagged / total.',moodPortrait(arr,yrs),'wide'):'')+
 card('Mood distribution','Counts include primary and secondary mood tags.',bars(mcounts,'mood',t=>moodColors[moodTags.indexOf(t)]),'narrow')+
 card('Theme clusters','Themes that often share a book sit together.',themeNetwork(arr),'full')+
 card('Theme × mood matrix','Share of each theme’s books with each mood. Books can have multiple moods.',tagMatrix(themeTags,moodTags,(t,m)=>arr.filter(b=>b.themes.includes(t)&&b.moods.includes(m)).length,'Theme',(t,m)=>dataTagPair('theme',t,'mood',m),t=>tagCount(arr,'themes',t)),'full')+
 card('Ratings by theme','Average personal rating of rated books with the tag, on a five-star scale.',themeRatings(arr,'themes',themeTags,'theme',palette[0]))+
 card('Ratings by mood','Average personal rating of rated books with the tag.',themeRatings(arr,'moods',moodTags,'mood',t=>moodColors[moodTags.indexOf(t)]))+
 (yrs.length?card('Thematic phases','Three most frequent primary themes per year.',themePhases(arr,yrs),'full'):'')+'</div>'+
 section('Explore tagged books','<button class="small outline" data-tab="library">Open bookshelf</button>')+'<div class="book-strip">'+(arr.length?arr.slice(0,24).map(bookCard).join(''):empty())+'</div>';
}

function showThemeYear(cell){
 const {tagOne:theme,tagTwo:yr}=cell.dataset;
 const rows=filtered.filter(b=>year(b)===yr&&b.themes.includes(theme));
 showBookList(theme+' · '+yr,rows);
}
function showBookList(heading,rows){
 const panel=document.createElement('dialog');
 panel.className='year-books';
 panel.setAttribute('aria-labelledby','yearBooksTitle');
 panel.innerHTML='<div class="dialog-head"><h2 id="yearBooksTitle">'+esc(heading)+'</h2><button type="button" aria-label="Close">✕</button></div>'+
 (rows.length?'<p>'+rows.length+(rows.length===1?' book':' books')+'</p>'+rows.map(b=>'<button class="year-title" data-book="'+esc(b.id)+'"><strong>'+esc(b.title)+'</strong><span>'+esc(b.author)+'</span></button>').join(''):'<p>No books match this theme and year in the current selection.</p>');
 panel.addEventListener('click',e=>{if(e.target.closest('button')||e.target===panel)panel.close()});
 panel.addEventListener('close',()=>panel.remove(),{once:true});
 document.body.append(panel);
 panel.showModal();
}
