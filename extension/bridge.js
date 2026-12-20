'use strict';
const t = CPI18n.localizePage(document, CPI18n.selectLanguage(navigator.languages));
let widget=null,frame=null,options=null,loaded=false,generation=0,loadTimer,playTimer,lastEmit=0,queue=[],profile=false,finished=false;
let metadataRevision=0,positionRevision=0,positionRequestPending=false,awaitingSeek=false;
let state={url:'',phase:'idle',playing:false,title:'',artist:'',trackUrl:'',duration:0,position:0,index:0,count:0,volume:75,shuffle:false,repeat:false,error:'',warnings:[],tracks:[],kind:''};
const emit=(checkpoint=false)=>parent.postMessage({channel:'cloudplayer-bridge',type:'state',state:{...state},checkpoint},location.origin);
function update(values){Object.assign(state,values);emit();}
function error(msg){clearTimeout(loadTimer);clearTimeout(playTimer);update({phase:'error',playing:false,error:msg});}
function start(){if(!loaded||!widget)return;clearTimeout(playTimer);widget.send('play');playTimer=setTimeout(()=>{if(!state.playing)update({phase:'ready',error:'autoplayUnconfirmed'});},6500);}
function seekTo(position){
 awaitingSeek=true;
 positionRevision++;
 state.position=position;
 widget.send('seekTo',position);
 emit(true);
}
function recordPosition(position){
 awaitingSeek=false;
 positionRevision++;
 state.position=Number(position)||0;
}
function refresh(g){const w=widget;if(!loaded||!w)return;const valid=()=>g===generation;
 const revisionAtRequest=positionRevision,metadata=++metadataRevision;
 const latest=()=>valid()&&metadata===metadataRevision;
 w.request('getCurrentSound',s=>{if(!latest()||!s)return;let trackUrl='';try{trackUrl=CP.normalizeUrl(s.permalink_url);}catch{}
  if(trackUrl&&state.trackUrl&&trackUrl!==state.trackUrl&&positionRevision===revisionAtRequest){positionRevision++;state.position=0;}
  update({title:String(s.title||state.title),artist:String(s.user?.username||state.artist),trackUrl:trackUrl||state.trackUrl,duration:Number(s.duration)||state.duration,checkpointReady:!!trackUrl});});
 if(!profile){w.request('getCurrentSoundIndex',i=>{if(latest())update({index:Number(i)||0});});w.request('getSounds',s=>{if(latest())update({count:Array.isArray(s)?s.length:0});});}
 w.request('getDuration',d=>{if(latest())update({duration:Number(d)||0});});
 // Seek and progress events can supersede an in-flight position snapshot.
 if(positionRequestPending||awaitingSeek)return;
 const revision=positionRevision;
 positionRequestPending=true;
 w.request('getPosition',p=>{
  if(!valid())return;
  positionRequestPending=false;
  if(revision===positionRevision&&Number.isFinite(p)&&p>=0)update({position:p});
 });
}
function detach(){clearTimeout(loadTimer);clearTimeout(playTimer);loaded=false;generation++;if(widget){widget.disconnect();widget=null;}if(frame){frame.remove();frame=null;}}
function mount(url,{discover=false,playlistDiscover=false,autoplay=false,position=0,startTrack=null,expectedTrack=null}={}){
 detach();const g=generation;finished=false;positionRequestPending=false;awaitingSeek=false;frame=document.createElement('iframe');frame.title=t('playerFrame');frame.allow='autoplay; encrypted-media';frame.referrerPolicy='strict-origin-when-cross-origin';
 const u=new URL('/player/',soundCloudOrigin);u.search=new URLSearchParams({url,auto_play:'false',color:'#ff6b35',show_user:'true',show_artwork:'true',show_comments:'false',show_reposts:'false',hide_related:'true',visual:'false'});if(startTrack!==null)u.searchParams.set('start_track',String(startTrack));frame.src=u.href;
 const w=widget=connectSoundCloudWidget(frame,{
 ready(){loaded=true;w.send('setVolume',state.volume);
  if(playlistDiscover){w.request('getSounds',sounds=>{
   if(g!==generation||state.phase==='error')return;
   const resume=options.resume;
   const index=Array.isArray(sounds)?sounds.findIndex(sound=>{try{return CP.normalizeUrl(sound.permalink_url)===resume.trackUrl;}catch{return false;}}):-1;
   mount(url,{autoplay,position:index>=0?resume.position:0,startTrack:index>=0?index:null,expectedTrack:index>=0?resume.trackUrl:null});
  });return;}
  if(discover){w.request('getSounds',s=>{if(g!==generation||state.phase==='error')return;clearTimeout(loadTimer);const result=CP.profileQueue(state.url,s);queue=result.tracks;
   if(!queue.length){error('noProfileTracks');return;}
   const warnings = [];
   if (!result.sorted) warnings.push({key: 'missingDates'});
   if (result.omitted) warnings.push({
    key: result.omitted === 1 ? 'omittedSingle' : 'omittedMultiple',
    args: [result.omitted]
   });
   const resume=options.resume;const i=resume?queue.findIndex(t=>t.url===resume.trackUrl):-1;
   update({tracks:queue,count:queue.length,warnings});playAt(i>=0?i:0,autoplay,i>=0?resume.position:0);
  });return;}
  const readyToPlay=resumePosition=>{
   if(g!==generation)return;
   clearTimeout(loadTimer);
   if(resumePosition>0)seekTo(resumePosition);
   update({phase:'ready',error:''});refresh(g);if(autoplay)start();
  };
  if(expectedTrack){
   // start_track preserves native playlist order; never seek into the wrong sound.
   w.request('getCurrentSound',sound=>{
    if(g!==generation||state.phase==='error')return;
    let actual='';try{actual=CP.normalizeUrl(sound?.permalink_url);}catch{}
    if(actual!==expectedTrack){mount(url,{autoplay});return;}
    readyToPlay(CP.clamp(position,0,Number(sound.duration)||Number.MAX_SAFE_INTEGER));
   });
  }else readyToPlay(position);
 },
 play(){if(discover||playlistDiscover){w.send('pause');return;}finished=false;positionRevision++;clearTimeout(playTimer);update({phase:'playing',playing:true,error:'',checkpointReady:profile?true:false});refresh(g);},
 pause(p){if(discover||playlistDiscover||finished)return;clearTimeout(playTimer);
  if(!awaitingSeek&&Number.isFinite(p?.currentPosition))recordPosition(p.currentPosition);
  update({phase:'paused',playing:false,error:state.error});
  // Ask for a new snapshot AFTER pause, even if an older getter is outstanding.
  // Revision guards prevent delayed responses from undoing a later seek or play.
  if(!awaitingSeek){const revision=++positionRevision;
   w.request('getPosition',value=>{if(g===generation&&state.phase==='paused'&&revision===positionRevision&&Number.isFinite(value)&&value>=0){recordPosition(value);emit(true);}});
  }
 },
 playProgress(p){if(discover||playlistDiscover||!p)return;recordPosition(p.currentPosition);if(state.phase==='paused'||Date.now()-lastEmit>500){lastEmit=Date.now();emit();}},
 seek(p){if(!discover&&!playlistDiscover&&p&&Number.isFinite(p.currentPosition)){recordPosition(p.currentPosition);emit(true);}},
 finish(){if(discover||playlistDiscover||finished)return;finished=true;clearTimeout(playTimer);if(profile){const n=CP.nextIndex(state.index,queue.length,state);if(n<0){update({phase:'ended',playing:false,position:state.duration});}else playAt(n,true);return;}
  if(state.shuffle&&state.count>1){update({checkpointReady:false});w.send('skip',CP.randomNext(state.index,state.count));start();}else if(state.index>=state.count-1){if(state.repeat){w.send('skip',0);seekTo(0);start();}else update({phase:'ended',playing:false});}else update({playing:false,checkpointReady:false});
 },
 error(){error('soundCloudPlaybackFailed');}
 });
 loadTimer=setTimeout(()=>{if(g===generation)error('soundCloudTimeout');},22000);
 document.body.append(frame);
}
function playAt(i,autoplay=true,position=0){const t=queue[i];if(!t)return;update({index:i,count:queue.length,title:t.title,artist:t.artist,trackUrl:t.url,duration:t.duration,position:0,playing:false,checkpointReady:false,phase:'loading',error:''});mount(t.url,{autoplay,position:CP.clamp(position,0,t.duration||Number.MAX_SAFE_INTEGER)});}
function step(delta){if(profile){if(!queue.length)return;if(delta<0&&state.index===0){if(loaded)seekTo(0);return;}const i=CP.nextIndex(state.index,queue.length,{...state,delta});if(i>=0)playAt(i);return;}
 if(!loaded)return;if(delta<0&&state.index===0)seekTo(0);else if(delta<0){update({checkpointReady:false});widget.send('prev');}else if(state.shuffle&&state.count>1){update({checkpointReady:false});widget.send('skip',CP.randomNext(state.index,state.count));}else if(state.index<state.count-1){update({checkpointReady:false});widget.send('next');}else if(state.repeat){update({checkpointReady:false});widget.send('skip',0);}else return;start();}
function load(p){
 if(options)return;
 options=p;
 const kind=CP.kind(p.url);
 profile=kind==='profile';
 update({url:p.url,kind,phase:'loading',volume:CP.clamp(p.volume,0,100),shuffle:!!p.shuffle,repeat:!!p.repeat});
 mount(p.url,{discover:profile,playlistDiscover:kind==='playlist'&&!!p.resume,autoplay:p.autoplay!==false,position:['track','unknown'].includes(kind)?p.resume?.position:0,expectedTrack:kind==='unknown'?p.resume?.trackUrl:null});
}
window.addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.channel!=='cloudplayer-host')return;const {command,payload:p={}}=e.data;
 if(command==='load'){load(p);return;}if(command==='volume'){state.volume=CP.clamp(p.value,0,100);if(loaded)widget.send('setVolume',state.volume);emit();return;}if(command==='modes'){update({shuffle:!!p.shuffle,repeat:!!p.repeat});return;}
 if(command==='next'){step(1);return;}if(command==='prev'){step(-1);return;}if(command==='skip'&&profile){if(Number.isInteger(p.index)&&queue[p.index])playAt(p.index);return;}if(!loaded)return;
 if(command==='play'){if(finished&&profile)playAt(state.index);else start();}else if(command==='pause'){clearTimeout(playTimer);widget.send('pause');}else if(command==='seek')seekTo(CP.clamp(p.value,0,state.duration||0));else if(command==='skip'){update({checkpointReady:false});widget.send('skip',CP.clamp(Math.trunc(p.index),0,Math.max(0,state.count-1)));start();}
});
parent.postMessage({channel:'cloudplayer-bridge',type:'hello'},location.origin);
