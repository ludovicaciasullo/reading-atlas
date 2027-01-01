"use strict";
/* Permanent edits. Everything changed on the site lives in edits.json in the repository:
   { "<book id>": { "<field>": value } }, holding only the fields that differ from the catalog.
   Change these if the repository is renamed or moved. */
const REPO={owner:'ludovicaciasullo',name:'reading-atlas',branch:'main',file:'docs/edits.json'};
const API='https://api.github.com/repos/'+REPO.owner+'/'+REPO.name;
const KEY='reading-atlas-key', oldStorageKey='reading-atlas-books-v1', oldStorageBackup='reading-atlas-books-v1-before-site-saving';
let token='',siteEdits={},localEdits={},afterSignIn=null;
try{token=localStorage.getItem(KEY)||''}catch{}

/* ---------- comparing and merging ---------- */
const blankless=v=>v===undefined||v===''||Array.isArray(v)&&!v.length?null:v;
// Copies can list their details in any order.
const inOrder=(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v;
const sameValue=(a,b)=>JSON.stringify(blankless(a),inOrder)===JSON.stringify(blankless(b),inOrder);
function changedFields(before,after){
 const out={};
 for(const k of new Set([...Object.keys(before),...Object.keys(after)]))if(!sameValue(before[k],after[k]))out[k]=after[k]??null;
 return out;
}
// Lay new changes over existing edits; a field put back to its catalog value stops being an edit.
function mergeEdits(edits,changes){
 const catalog=new Map(initial.map(b=>[b.id,b])),out={...edits};
 for(const [id,fields] of Object.entries(changes)){
  if(!fields){delete out[id];continue} // an added book being removed
  const base=catalog.get(id),next={...out[id],...fields};
  if(base)for(const k of Object.keys(next))if(sameValue(next[k],base[k]))delete next[k];
  if(Object.keys(next).length)out[id]=next;else delete out[id];
 }
 return out;
}
// Differences between a full list of books (an old browser copy or an import) and a reference list.
function listChanges(list,reference){
 const known=new Map(reference.map(b=>[b.id,b])),out={};
 for(const b of list){
  const base=known.get(b.id),fields=base?changedFields(base,b):{...b};
  if(Object.keys(fields).length)out[b.id]=fields;
 }
 return out;
}
function rebuildBooks(){
 // Edits already on the site win over an older copy left in this browser.
 const edits={...localEdits};
 for(const [id,fields] of Object.entries(siteEdits))edits[id]={...edits[id],...fields};
 const known=new Set(initial.map(b=>b.id));
 const added=Object.entries(edits).filter(([id,b])=>!known.has(id)&&b.title&&b.author).map(([id,b])=>normalize({...b,id}));
 const replaced=new Set(added.map(b=>b.inventoryId).filter(Boolean));
 books=[...initial.filter(b=>!replaced.has(b.id)).map(b=>Object.hasOwn(edits,b.id)?{...b,...edits[b.id]}:b),...added.filter(b=>!replaced.has(b.id))].filter(b=>!b.mergedInto); // a duplicate merged into another record stays hidden
}

/* ---------- GitHub ---------- */
const encodeText=t=>{const b=new TextEncoder().encode(t);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)};
const decodeText=t=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function gh(path,opt={},key=token){
 let r;
 try{r=await fetch(API+path,{...opt,cache:'no-store',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+key,'X-GitHub-Api-Version':'2022-11-28'}})}
 catch{throw Object.assign(Error('GitHub could not be reached. Check the connection.'),{status:0})}
 if(!r.ok)throw Object.assign(Error({401:'GitHub did not accept this key. It may have expired; sign in again with a new one.',403:'This key cannot save here. It needs “Contents: Read and write” for the reading-atlas repository.',404:'GitHub cannot find the atlas with this key. Check that the key covers the reading-atlas repository.',409:'Another save happened at the same moment.'}[r.status]||'GitHub answered with error '+r.status+'.'),{status:r.status});
 return r.json();
}
async function pullEdits(key){
 const f=await gh('/contents/'+REPO.file+'?ref='+REPO.branch,{},key);
 // GitHub leaves the content out of files over 1 MB; the blob address still has it.
 const content=f.encoding==='base64'&&f.content?f.content:(await gh('/git/blobs/'+f.sha,{},key)).content;
 return {sha:f.sha,edits:JSON.parse(decodeText(content))};
}
async function commitEdits(message,changes){
 for(let n=0;;n++){
  const {sha,edits}=await pullEdits(),next=mergeEdits(edits,changes);
  const write=o=>{const rows=Object.keys(o).sort().map(id=>JSON.stringify(id)+':'+JSON.stringify(o[id]));return rows.length?'{\n'+rows.join(',\n')+'\n}\n':'{}\n'};
  if(write(next)!==write(edits)){
   try{await gh('/contents/'+REPO.file,{method:'PUT',body:JSON.stringify({message,sha,branch:REPO.branch,content:encodeText(write(next))})})}
   catch(e){if(e.status!==409||n>2)throw e;continue}
  }
  siteEdits=next;rebuildBooks();return;
 }
}

/* ---------- edits made before the site could save ---------- */
function readLocalEdits(){
 try{
  const saved=JSON.parse(localStorage.getItem(oldStorageKey)||'null');
  if(Array.isArray(saved)&&saved.length)localEdits=listChanges(withInventory(saved),initial);
 }catch{localEdits={}}
}
function retireLocalEdits(){
 localEdits={};
 try{
  const old=localStorage.getItem(oldStorageKey);if(!old)return;
  localStorage.removeItem(oldStorageKey);
  try{localStorage.setItem(oldStorageBackup,old)}catch{localStorage.setItem(oldStorageKey,old)}
 }catch{}
}

/* ---------- adding and removing books ---------- */
function newBook(){
 const d=new Date(),today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const id='added-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 openEditor(id,normalize({id,title:'',author:'',readingStatus:'Read',readCount:1,date:today,copies:[],places:[],themes:[],moods:[],source:'Added on the site'}));
}
async function removeBook(){
 const b=editBase;if(!b||saving||!confirm('Remove “'+b.title+'” from the atlas?'))return;
 if(!token)return signIn(removeBook);
 saving=$('removeBook').disabled=true;say('editMsg','Removing…');
 try{await commitEdits('Remove: '+b.title,{[b.id]:null});filterOptions();render();$('editor').close();toast('Removed from the atlas.')}
 catch(e){say('editMsg','Not removed: '+e.message,1)}
 finally{saving=$('removeBook').disabled=false}
}

/* ---------- owner sign-in ---------- */
function say(id,message,bad){$(id).textContent=message;$(id).classList.toggle('bad',!!bad)}
function showOwner(){$('owner').textContent=token?'Sign out':'Owner sign-in'}
function signIn(then){
 afterSignIn=then||null;$('ownerForm').reset();say('ownerMsg','');
 const n=Object.keys(localEdits).length;
 $('ownerLocal').hidden=!n;$('ownerLocalText').textContent='Also save the changes already made in this browser ('+fmt(n)+(n===1?' book)':' books)');
 $('ownerDialog').showModal();
}
async function useKey(){
 const key=$('ownerKey').value.trim();if(!key)return;
 $('ownerGo').disabled=true;say('ownerMsg','Checking with GitHub…');
 try{
  const p=await pullEdits(key);
  // Anyone can read a public repository, so test writing with a loose blob that changes nothing.
  await gh('/git/blobs',{method:'POST',body:JSON.stringify({content:'key check',encoding:'utf-8'})},key);
  token=key;siteEdits=p.edits;
  if(Object.keys(localEdits).length){
   if($('ownerLocalYes').checked){
    say('ownerMsg','Saving the changes from this browser…');
    // Where the site already has an edit to the same field, keep the site's.
    const mine={};
    for(const [id,fields] of Object.entries(localEdits)){
     const rest=Object.fromEntries(Object.entries(fields).filter(([k])=>!Object.hasOwn(siteEdits[id]||{},k)));
     if(Object.keys(rest).length)mine[id]=rest;
    }
    await commitEdits('Save earlier edits from a browser',mine);
   }
   retireLocalEdits();
  }
  try{localStorage.setItem(KEY,key)}catch{}
  rebuildBooks();showOwner();filterOptions();render();
  const go=afterSignIn;$('ownerDialog').close();
  if(go)go();else toast('Signed in on this browser.');
 }catch(e){token='';say('ownerMsg',e.message,1)}
 finally{$('ownerGo').disabled=false}
}
function startOwner(){
 $('addBook').onclick=()=>token?newBook():signIn(newBook);
 $('removeBook').onclick=removeBook;
 $('ownerForm').onsubmit=e=>{e.preventDefault();useKey()};
 $('ownerDialog').addEventListener('close',()=>{afterSignIn=null;$('ownerKey').value=''});
 $('ownerCancel').onclick=()=>$('ownerDialog').close();
 $('owner').onclick=()=>{
  if(!token)return signIn();
  token='';try{localStorage.removeItem(KEY)}catch{}showOwner();toast('Signed out of this browser.');
 };
 showOwner();
}
