'use strict';
importScripts('common.js','backup.js');
const hostUrl=chrome.runtime.getURL('player.html');
let queue=Promise.resolve();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function contexts(){return chrome.runtime.getContexts({documentUrls:[hostUrl],contextTypes:['TAB','OFFSCREEN_DOCUMENT']});}
async function send(command,payload={},retry=false){
  let error;
  for(let i=0;i<(retry?25:1);i++){
    try{const r=await chrome.runtime.sendMessage({to:'host',command,payload});if(r?.ok)return r.state;error=Error(r?.error||'playerNotResponding');}catch{error=Error('playerNotResponding');}
    if(retry)await sleep(100);
  }throw error;
}
async function ensureHost(){
  if(!(await contexts()).length)await chrome.offscreen.createDocument({url:'player.html',reasons:['AUDIO_PLAYBACK'],justification:'Play the user-selected SoundCloud audio while the toolbar popup is closed.'});
}
async function status(){if(!(await contexts()).length)return null;try{return await send('status');}catch{return null;}}
async function savedResume(url){
  url=CP.normalizeUrl(url);
  const {miniResume={}}=await chrome.storage.local.get('miniResume');
  const entry=miniResume[url];
  if(!entry||!Number.isFinite(entry.position)||entry.position<0)return null;
  try{const trackUrl=CP.normalizeUrl(entry.trackUrl);if(CP.kind(trackUrl)!=='track')return null;return {...entry,trackUrl};}catch{return null;}
}
async function loadPayload(payload){
  const url=CP.normalizeUrl(payload.url);
  const {restart,...rest}=payload;
  if(restart)return {...rest,url,resume:null};
  return {...rest,url,resume:await savedResume(url)};
}
async function selectedStatus(payload){
  const active=await status();
  if(active||!payload.url)return active;
  const url=CP.normalizeUrl(payload.url),resume=await savedResume(url);
  if(!resume)return null;
  return {...resume,url,kind:CP.kind(url),phase:'paused',playing:false,restored:true};
}
async function visible(payload){
  const existing=await contexts();
  const tab=existing.find(c=>c.contextType==='TAB');
  if(tab){await chrome.tabs.update(tab.tabId,{active:true});const current=await status();if(current?.url===payload.url&&current.phase!=='error')return current;return send('load',payload,true);}
  if(existing.some(c=>c.contextType==='OFFSCREEN_DOCUMENT'))await chrome.offscreen.closeDocument();
  await chrome.tabs.create({url:hostUrl,active:true});return send('load',payload,true);
}
async function saveCheckpoint({url,trackUrl,position,duration,title,artist,completed}){
  url=CP.normalizeUrl(url);
  trackUrl=CP.normalizeUrl(trackUrl);
  if(!['profile','track','playlist','unknown'].includes(CP.kind(url))||CP.kind(trackUrl)!=='track'||!Number.isFinite(position)||position<0){
    throw Error('Ungültige Wiedergabeposition.');
  }
  const {miniResume={}}=await chrome.storage.local.get('miniResume');
  if(completed)delete miniResume[url];
  else miniResume[url]={trackUrl,position,updated:Date.now(),
    ...(Number.isFinite(duration)&&duration>0?{duration}:{}),
    ...(typeof title==='string'?{title:title.slice(0,500)}:{}),
    ...(typeof artist==='string'?{artist:artist.slice(0,500)}:{})};
  const keys=Object.keys(miniResume).sort((a,b)=>miniResume[b].updated-miniResume[a].updated);
  for(const key of keys.slice(100))delete miniResume[key];
  await chrome.storage.local.set({miniResume});
  return null;
}
async function handle(command,payload){
  if(command==='libraryImport'||command==='prefsUpdate'){
    const {cloudplayer}=await chrome.storage.local.get('cloudplayer');
    const makeId=()=>crypto.randomUUID();
    if(command==='libraryImport'){
      const result=CPBackup.merge(cloudplayer,CPBackup.parse(payload.text),makeId);
      if(result.added)await chrome.storage.local.set({cloudplayer:result.prefs});
      return {added:result.added,skipped:result.skipped};
    }
    const prefs=CPBackup.update(cloudplayer,payload,makeId);
    await chrome.storage.local.set({cloudplayer:prefs});return prefs;
  }
  if(command==='checkpoint')return saveCheckpoint(payload);
  if(command==='status')return selectedStatus(payload);
  if(command==='visible')return visible(await loadPayload(payload));
  if(command==='stop'){
    const cs=await contexts();
    if(cs.some(c=>c.contextType==='OFFSCREEN_DOCUMENT'))await chrome.offscreen.closeDocument();
    for(const c of cs.filter(c=>c.contextType==='TAB'))await chrome.tabs.remove(c.tabId).catch(()=>{});
    return null;
  }
  if(command==='load'){
    const next=await loadPayload(payload);
    await ensureHost();
    const result=await send(command,next,true);
    if(payload.restart){const {miniResume={}}=await chrome.storage.local.get('miniResume');delete miniResume[next.url];await chrome.storage.local.set({miniResume});}
    return result;
  }
  // Resolve the race between a status poll and Chrome disposing the offscreen document.
  if(command==='play'&&payload.url){
    const current=await status();
    if(!current||current.url!==payload.url||['error','ended','idle'].includes(current.phase)){
      const next=await loadPayload(payload);await ensureHost();return send('load',next,true);
    }
  }
  if(command==='play'&&payload.url){
    try{return await send(command,payload);}catch(error){
      if((await contexts()).length)throw error;
      const next=await loadPayload(payload);await ensureHost();return send('load',next,true);
    }
  }
  if(!(await contexts()).length)return null;
  if(command==='pause'){
    const current=await send(command,payload);
    // Save the last known position before acknowledging Pause. The bridge's later
    // exact snapshot is queued after this write and supersedes it.
    if(current?.trackUrl&&current.checkpointReady!==false&&['playing','paused'].includes(current.phase))await saveCheckpoint(current);
    return current;
  }
  return send(command,payload);
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
  if(m?.to!=='worker'||s.id!==chrome.runtime.id)return false;
  if(m.command==='checkpoint'&&s.url!==hostUrl){
    reply({ok:false,error:'Nur der Player kann eine Wiedergabeposition speichern.'});
    return false;
  }
  const run=queue.then(()=>handle(m.command,m.payload||{}));queue=run.catch(()=>{});
  run.then(state=>reply({ok:true,state}),e=>reply({ok:false,error:String(e.message||e)}));return true;
});
