const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const CP=require('../extension/common.js');
const CPI18n=require('../extension/i18n.js');
const extensionOrigin='chrome-extension://test';
const widgetOrigin='https://w.soundcloud.com';
const profile='https://soundcloud.com/markusbegerow';
const sampleSounds=[{permalink_url:profile+'/old',title:'Old',created_at:'2025-01-01',duration:10000},{permalink_url:profile+'/new',title:'New',created_at:'2026-01-01',duration:20000},{permalink_url:'https://soundcloud.com/other/repost',title:'Other',created_at:'2026-02-01'}];

function harness({deferPosition=false,deferSeek=false,sounds=sampleSounds}={}){
 let current,timers=0;
 const states=[],widgets=[],listeners=new Set();
 const parent={postMessage:(message,target)=>{
  assert.equal(target,extensionOrigin);
  if(message.type==='state')states.push(structuredClone(message.state));
 }};
 const dispatch=event=>{for(const receive of [...listeners])receive(event);};

 function append(frame){
  const positions=[],commands=[],registered=new Set();
  const params=new URL(frame.src).searchParams;
  const w={
   frame,url:params.get('url'),startTrack:Number(params.get('start_track')||0),positions,commands,
   message:(method,value,origin=widgetOrigin,source=frame.contentWindow)=>dispatch({source,origin,data:JSON.stringify({method,value})}),
   fire:(method,value)=>{
    assert.ok(method==='ready'||registered.has(method),`Missing widget subscription for ${method}`);
    w.message(method,value);
   }
  };
  frame.contentWindow.postMessage=(data,target)=>{
   assert.equal(target,widgetOrigin);
   const {method,value}=JSON.parse(data);
   commands.push({method,value});
   const sound=CP.kind(w.url)==='playlist'?sounds[w.startTrack]:sounds.find(entry=>entry.permalink_url===w.url);
   switch(method){
    case 'addEventListener':registered.add(value);break;
    case 'play':w.fire('play');break;
    case 'pause':w.fire('pause');break;
    case 'seekTo':
     w.seek=value;
     if(!deferSeek)w.fire('seek',{currentPosition:value});
     break;
    case 'getSounds':w.message(method,sounds);break;
    case 'getCurrentSound':w.message(method,sound);break;
    case 'getCurrentSoundIndex':w.message(method,w.startTrack);break;
    case 'getDuration':w.message(method,sound?.duration||0);break;
    case 'getPosition':{
     const position=w.seek||0;
     if(deferPosition)positions.push(()=>w.message(method,position));else w.message(method,position);
     break;
    }
   }
  };
  widgets.push(w);current=w;return w;
 }
 const ctx=vm.createContext({
  CP,CPI18n,parent,URL,URLSearchParams,Date,navigator:{languages:['de-AT']},location:{origin:extensionOrigin},
  window:{addEventListener:(_,f)=>listeners.add(f),removeEventListener:(_,f)=>listeners.delete(f)},
  document:{documentElement:{},querySelectorAll:()=>[],createElement:()=>({contentWindow:{},remove(){}}),body:{append}},
  setTimeout:()=>++timers,clearTimeout:()=>{}
 });
 for(const name of ['widget.js','bridge.js']){
  vm.runInContext(fs.readFileSync(require.resolve('../extension/'+name),'utf8'),ctx);
 }
 return {
  profile,send:(command,payload={},origin=extensionOrigin)=>dispatch({source:parent,origin,data:{channel:'cloudplayer-host',command,payload}}),
  current:()=>current,state:()=>states.at(-1),states,widgets
 };
}
test('profile discovers, plays newest, advances to older and stops',()=>{const h=harness();h.send('load',{url:h.profile,volume:75});h.current().fire('ready');assert.equal(h.current().url,h.profile+'/new');h.current().fire('ready');assert.equal(h.state().title,'New');assert.equal(h.state().playing,true);const old=h.current();old.fire('finish');assert.equal(h.current().url,h.profile+'/old');h.current().fire('ready');assert.equal(h.state().index,1);h.current().fire('finish');assert.equal(h.state().phase,'ended');assert.equal(h.widgets.length,3);});
test('profile resumes the selected track and timestamp',()=>{const h=harness();h.send('load',{url:h.profile,volume:75,resume:{trackUrl:h.profile+'/old',position:4321}});h.current().fire('ready');h.current().fire('ready');assert.equal(h.current().url,h.profile+'/old');assert.equal(h.current().seek,4321);assert.equal(h.state().position,4321);});

test('widget retains its web origin and the bridge accepts messages only from the expected windows and origins',()=>{
 const manifest=require('../extension/manifest.json');
 const bridgeHtml=fs.readFileSync(require.resolve('../extension/bridge.html'),'utf8');
 assert.ok(!manifest.sandbox?.pages?.includes('bridge.html'));
 assert.match(manifest.content_security_policy.extension_pages,/script-src 'self';/);
 assert.match(manifest.content_security_policy.extension_pages,/frame-src 'self' https:\/\/w\.soundcloud\.com;/);
 assert.match(bridgeHtml,/<script src="widget\.js" defer>/);

 const h=harness();
 h.send('load',{url:profile,volume:75},'null');
 assert.equal(h.widgets.length,0);
 h.send('load',{url:profile,volume:75});
 const widget=h.current();
 assert.equal(widget.frame.sandbox,undefined);
 assert.equal(new URL(widget.frame.src).origin,widgetOrigin);
 widget.message('ready',null,'null');
 widget.message('ready',null,widgetOrigin,{});
 assert.equal(widget.commands.length,0);
 assert.equal(h.state().phase,'loading');
 widget.fire('ready');
 assert.ok(widget.commands.some(command=>command.method==='getSounds'));
 assert.equal(h.current().url,profile+'/new');
});

test('a visible single-track widget can start manually and report progress, pause, and errors',()=>{
 const h=harness();
 h.send('load',{url:profile+'/new',volume:35,autoplay:false});
 const w=h.current();
 w.fire('ready');
 assert.equal(h.state().phase,'ready');
 assert.equal(h.state().title,'New');
 assert.deepEqual(w.commands.find(command=>command.method==='setVolume'),{method:'setVolume',value:35});
 assert.ok(!w.commands.some(command=>command.method==='play'));

 w.fire('playProgress',{currentPosition:1000});
 assert.equal(h.state().phase,'playing');
 assert.equal(h.state().position,1000);
 h.send('pause');
 assert.equal(h.state().phase,'paused');
 w.fire('error');
 assert.equal(h.state().phase,'error');
 assert.equal(h.state().error,'soundCloudPlaybackFailed');
});

test('profile warnings include message keys and the number of skipped entries',()=>{
 const h=harness({sounds:[{permalink_url:profile+'/track'},{}]});
 h.send('load',{url:profile});
 h.current().fire('ready');
 assert.deepEqual(h.state().warnings,[{key:'missingDates'},{key:'omittedSingle',args:[1]}]);
});

test('playing updates carry the resumed position even before the widget confirms the seek',()=>{
 const h=harness({deferPosition:true,deferSeek:true});
 h.send('load',{url:h.profile,volume:75,resume:{trackUrl:h.profile+'/old',position:4321}});
 h.current().fire('ready');
 const w=h.current();
 w.fire('ready');
 assert.equal(w.seek,4321);
 assert.equal(w.positions.length,0);
 assert.ok(h.states.some(state=>state.phase==='playing'));
 assert.ok(h.states.filter(state=>state.phase==='playing').every(state=>state.position===4321));
 w.fire('seek',{currentPosition:4321});
 assert.equal(h.state().position,4321);
});

test('pending position responses cannot undo a seek, playback progress, or track change',()=>{
 const h=harness({deferPosition:true});
 h.send('load',{url:h.profile,volume:75});
 h.current().fire('ready');
 const w=h.current();
 w.fire('ready');
 assert.equal(w.positions.length,1);
 h.send('seek',{value:4321});
 w.positions.shift()();
 assert.equal(h.state().position,4321);

 w.fire('pause');
 w.fire('playProgress',{currentPosition:4800});
 w.positions.shift()();
 assert.equal(h.state().position,4800);

 w.fire('play');
 w.fire('finish');
 const next=h.current();
 next.fire('ready');
 w.positions.shift()();
 assert.equal(h.state().trackUrl,h.profile+'/old');
 assert.equal(h.state().position,0);
 assert.equal(next.positions.length,1);
});


test('pause asks for the final position even with an older getter in flight',()=>{
 const h=harness({deferPosition:true});h.send('load',{url:profile+'/new',volume:75});
 const w=h.current();w.fire('ready');w.fire('playProgress',{currentPosition:4100});
 w.seek=4678;h.send('pause');assert.equal(h.state().phase,'paused');
 assert.equal(w.positions.length,2);w.positions.shift()();assert.equal(h.state().position,4100);
 w.positions.shift()();assert.equal(h.state().position,4678);
});
test('pause event position is saved even before the asynchronous getter answers',()=>{
 const h=harness({deferPosition:true});h.send('load',{url:profile+'/new',volume:75});
 const w=h.current();w.fire('ready');w.fire('pause',{currentPosition:5432});
 assert.equal(h.state().position,5432);assert.equal(h.state().phase,'paused');
});
test('native playlist resumes the matching track at its current index, then seeks',()=>{
 const h=harness();const url=profile+'/sets/mixes';
 h.send('load',{url,volume:75,resume:{trackUrl:profile+'/new',position:6789}});
 h.current().fire('ready');const w=h.current();assert.equal(w.startTrack,1);
 w.fire('ready');assert.equal(h.state().trackUrl,profile+'/new');assert.equal(h.state().index,1);
 assert.equal(w.seek,6789);assert.equal(h.state().playing,true);
});
test('playlist with missing saved track starts normally without seeking into a different track',()=>{
 const h=harness();h.send('load',{url:profile+'/sets/mixes',resume:{trackUrl:profile+'/deleted',position:6000}});
 h.current().fire('ready');const w=h.current();w.fire('ready');
 assert.equal(w.startTrack,0);assert.equal(w.seek,undefined);assert.equal(h.state().trackUrl,profile+'/old');
});
