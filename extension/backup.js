/* Versioned, library-only JSON backups. No network access. */
(function(root){
'use strict';
const CP=typeof module!=='undefined'?require('./common.js'):root.CP;
const FORMAT='wavenook-library', LEGACY_FORMAT='mini-soundcloud-library', VERSION=1, MAX_BYTES=5*1024*1024, MAX_ITEMS=10000;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function entry(x){
  if(!record(x)||typeof x.url!=='string'||!x.url.trim()||typeof x.name!=='string'||!x.name.trim())throw Error('backupInvalidEntry');
  let url;try{url=CP.normalizeUrl(x.url);}catch{throw Error('backupInvalidEntry');}
  return {name:x.name.trim(),url};
}
function parse(text){
  if(typeof text!=='string')throw Error('backupInvalid');
  if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('backupTooLarge');
  let doc;try{doc=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw Error('backupInvalid');}
  if(!record(doc)||![FORMAT,LEGACY_FORMAT].includes(doc.format))throw Error('backupInvalid');
  if(doc.version!==VERSION)throw Error('backupVersion');
  if(!Array.isArray(doc.items))throw Error('backupInvalid');
  if(doc.items.length>MAX_ITEMS)throw Error('backupTooLarge');
  return doc.items.map(entry);
}
function serialize(items,now=new Date()){
  if(!Array.isArray(items)||items.length>MAX_ITEMS)throw Error('backupTooLarge');
  const text=JSON.stringify({format:FORMAT,version:VERSION,exportedAt:now.toISOString(),items:items.map(entry)},null,2)+'\n';
  if(new TextEncoder().encode(text).length>MAX_BYTES)throw Error('backupTooLarge');
  return text;
}
function preferences(stored){return {...CP.defaults,...stored,items:Array.isArray(stored?.items)?stored.items:[]};}
function merge(stored,entries,makeId){
  const prefs=preferences(stored),items=[...prefs.items],seen=new Set();
  for(const item of items){try{seen.add(CP.normalizeUrl(item.url));}catch{/* Preserve legacy entries unchanged. */}}
  let added=0,skipped=0;
  for(const item of entries){
    const clean=entry(item);
    if(seen.has(clean.url)){skipped++;continue;}
    seen.add(clean.url);items.push({...clean,id:makeId()});added++;
  }
  if(items.length>MAX_ITEMS)throw Error('backupTooLarge');
  return {prefs:{...prefs,items,selected:items.some(x=>x.id===prefs.selected)?prefs.selected:items[0]?.id||''},added,skipped};
}
function update(stored,change,makeId){
  const prefs=preferences(stored),items=[...prefs.items];
  const index=items.findIndex(x=>x.id===change.id);
  switch(change.action){
    case 'add':{
      const clean=entry(change.item);const result=merge(prefs,[clean],makeId);
      if(!result.added)throw Error('linkExists');return result.prefs;
    }
    case 'rename':
      if(index<0)throw Error('backupItemMissing');
      if(typeof change.name!=='string'||!change.name.trim()||change.name.length>100)throw Error('backupInvalidEntry');
      items[index]={...items[index],name:change.name.trim()};break;
    case 'remove':
      if(index>=0)items.splice(index,1);if(prefs.selected===change.id)prefs.selected=items[0]?.id||'';break;
    case 'select':
      if(index<0)throw Error('backupItemMissing');prefs.selected=change.id;break;
    case 'volume':
      if(typeof change.value!=='number'||!Number.isFinite(change.value))throw Error('operationFailed');
      prefs.volume=CP.clamp(change.value,0,100);break;
    case 'shuffle':case 'repeat':
      if(typeof change.value!=='boolean')throw Error('operationFailed');prefs[change.action]=change.value;break;
    default:throw Error('operationFailed');
  }
  return {...prefs,items};
}
const api={FORMAT,VERSION,MAX_BYTES,MAX_ITEMS,parse,serialize,merge,update,preferences};
if(typeof module!=='undefined')module.exports=api;else root.CPBackup=api;
})(globalThis);
