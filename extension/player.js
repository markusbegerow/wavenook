'use strict';
const t = CPI18n.localizePage(document, CPI18n.selectLanguage(navigator.languages));
let state={phase:'idle',url:'',title:'',artist:'',trackUrl:'',playing:false,position:0,duration:0,index:0,count:0,volume:75,shuffle:false,repeat:false,error:'',warnings:[]};
let lastCheckpoint=0,lastTrack='',lastPhase='',lastPosition=-1,lastSnapshot=null, retryTimer=null;
// The host survives popup closure. The worker serializes storage writes and acknowledges them.
function checkpoint(force=false){
  if(state.checkpointReady===false||!state.trackUrl||!['profile','track','playlist','unknown'].includes(state.kind)||!['playing','paused','ended'].includes(state.phase))return;
  const now=Date.now();
  const changed=state.trackUrl!==lastTrack||state.phase!==lastPhase;
  if(!force&&!changed&&(state.position===lastPosition||(state.phase==='playing'&&now-lastCheckpoint<5000)))return;
  lastCheckpoint=now;lastTrack=state.trackUrl;lastPhase=state.phase;lastPosition=state.position;
  const {url,trackUrl,position,duration,title,artist}=state;
  const snapshot={url,trackUrl,position,duration,title,artist,completed:state.phase==='ended'};
  lastSnapshot=snapshot;clearTimeout(retryTimer);
  persist(snapshot);
}
function persist(snapshot,attempt=0){
  chrome.runtime.sendMessage({to:'worker',command:'checkpoint',payload:snapshot}).then(reply=>{
    if(!reply?.ok)throw Error(reply?.error||'checkpoint failed');
    if(lastSnapshot===snapshot&&state.checkpointError){state.checkpointError=false;renderStatus();}
  }).catch(error=>{
    if(lastSnapshot!==snapshot)return;
    if(attempt<3){retryTimer=setTimeout(()=>{if(lastSnapshot===snapshot)persist(snapshot,attempt+1);},250*2**attempt);}
    else{console.error('WaveNook checkpoint failed',error);state.checkpointError=true;renderStatus();}
  });
}
let ready=false, pending=[],frame=null,bridgeTimer=null;
const statusEl=document.querySelector('#status'), source=document.querySelector('#source');
function renderStatus() {
  const phaseKey = state.phase === 'ready' ? 'playerReady' : 'status_' + state.phase;
  statusEl.textContent = t(state.checkpointError?'checkpointFailed':state.error) || CPI18n.formatWarnings(t, state.warnings) || t(phaseKey);
}
function post(command,payload){if(!ready){pending.push({command,payload});return;}frame.contentWindow.postMessage({channel:'cloudplayer-host',command,payload},location.origin);}
window.addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.channel!=='cloudplayer-bridge')return;
  if(e.data.type==='hello'){clearTimeout(bridgeTimer);ready=true;for(const m of pending)post(m.command,m.payload);pending=[];return;}
  if(e.data.type==='state'){
    const x=e.data.state;if(!x||x.url!==state.url)return;
    state={...state,...x};checkpoint(!!e.data.checkpoint);renderStatus();
  }
});
function handle(command,payload){
  if(command==='status')return state;
  if(command==='load'){
    const url=CP.normalizeUrl(payload.url);
    clearTimeout(retryTimer);lastSnapshot=null;lastCheckpoint=0;lastTrack='';lastPhase='';lastPosition=-1;state={...state,url,tracks:[],warnings:[],kind:CP.kind(url),checkpointReady:false,checkpointError:false,phase:'loading',title:'',artist:'',trackUrl:'',position:0,duration:0,index:0,count:0,playing:false,error:'',volume:CP.clamp(payload.volume??75,0,100),shuffle:!!payload.shuffle,repeat:!!payload.repeat};
    source.href=url;source.hidden=false;renderStatus();
    clearTimeout(bridgeTimer);pending=[];ready=false;if(frame)frame.remove();frame=document.createElement('iframe');frame.title=t('playerFrame');frame.allow='autoplay; encrypted-media';frame.src=chrome.runtime.getURL('bridge.html');document.querySelector('#frame').append(frame);
    post('load',{...payload,url,volume:state.volume});bridgeTimer=setTimeout(()=>{if(!ready){state.phase='error';state.error='playerInitFailed';renderStatus();}},12000);return state;
  }
  if(command==='volume')state.volume=CP.clamp(payload.value,0,100);
  if(command==='modes'){state.shuffle=!!payload.shuffle;state.repeat=!!payload.repeat;}
  if(frame)post(command,payload);return state;
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m?.to!=='host'||s.id!==chrome.runtime.id)return false;try{reply({ok:true,state:handle(m.command,m.payload||{})});}catch(e){reply({ok:false,error:e.message});}return false;});
