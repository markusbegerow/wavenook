const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const CP=require('../extension/common.js');
const CPI18n=require('../extension/i18n.js');

const playerUrl='chrome-extension://test/player.html';
const extensionOrigin='chrome-extension://test';
const profile='https://soundcloud.com/markusbegerow';
const track=profile+'/mix-november-2026-1';
const other='https://soundcloud.com/other';
const legacyUrl='https://soundcloud.com/legacy';
const legacyEntry={trackUrl:legacyUrl+'/track',position:1200,updated:1};

function workerWithStorage(initial){
 let listener;
 let stored={miniResume:structuredClone(initial)};
 const writes=[];
 const runtime={
  id:'test',
  getURL:path=>'chrome-extension://test/'+path,
  onMessage:{addListener:callback=>{listener=callback;}}
 };
 const storage={local:{
  get:async()=>structuredClone(stored),
  set:async data=>{
   await new Promise(resolve=>setImmediate(resolve));
   stored=structuredClone(data);
   writes.push(stored);
  }
 }};
 const chrome={runtime,storage};
 vm.runInNewContext(fs.readFileSync(require.resolve('../extension/background.js'),'utf8'),{
  chrome,CP,importScripts:()=>{},setTimeout
 });
 return {
  send:(message,url=playerUrl)=>new Promise(resolve=>listener(message,{id:'test',url},resolve)),
  read:()=>storage.local.get('miniResume'),
  writes
 };
}

function player(worker,{visible=false}={}){
 let listener,receive,frame;
 const messages=[];
 const status={};
 const runtime={
  id:'test',
  getURL:path=>'chrome-extension://test/'+path,
  sendMessage:message=>{
   const reply=worker.send(message);
   messages.push(reply);
   return reply;
  },
  onMessage:{addListener:callback=>{listener=callback;}}
 };
 const chrome=visible?{runtime,storage:{local:{
  get:()=>assert.fail('The worker handles storage'),
  set:()=>assert.fail('The worker handles storage')
 }}}:{runtime};
 const document={
  documentElement:{},
  querySelectorAll:()=>[],
  querySelector:selector=>selector==='#frame'?{append:element=>{frame=element;}}:status,
  createElement:()=>({contentWindow:{postMessage(){}},remove(){}})
 };
 vm.runInNewContext(fs.readFileSync(require.resolve('../extension/player.js'),'utf8'),{
  chrome,CP,CPI18n,document,navigator:{languages:['fr-FR','es-MX']},location:{origin:extensionOrigin},window:{addEventListener:(_,callback)=>{receive=callback;}},
  setTimeout:()=>1,clearTimeout:()=>{}
 });
 return {
  load:url=>listener({to:'host',command:'load',payload:{url}},{id:'test'},r=>assert.ok(r.ok)),
  update:(state,origin=extensionOrigin)=>receive({source:frame.contentWindow,origin,data:{channel:'cloudplayer-bridge',type:'state',state:{checkpointReady:true,...state}}}),
  messages,
  status:()=>status.textContent
 };
}

test('both players send checkpoints to the worker and overlapping writes retain both profiles',async()=>{
 const worker=workerWithStorage({[legacyUrl]:legacyEntry});
 const hidden=player(worker);
 const visible=player(worker,{visible:true});
 hidden.load(profile);
 visible.load(other);
 hidden.update({url:profile,trackUrl:track,kind:'profile',phase:'playing',position:0},'null');
 assert.equal(hidden.messages.length,0);
 hidden.update({url:profile,trackUrl:track,kind:'profile',phase:'playing',position:4321});
 hidden.update({url:profile,trackUrl:track,kind:'profile',phase:'playing',position:4500});
 visible.update({url:other,trackUrl:other+'/track',kind:'profile',phase:'paused',position:1234});
 assert.equal(hidden.messages.length,1);
 assert.equal(visible.messages.length,1);
 assert.ok((await Promise.all([...hidden.messages,...visible.messages])).every(reply=>reply.ok));
 const {miniResume}=await worker.read();
 assert.equal(worker.writes.length,2);
 assert.deepEqual(miniResume[legacyUrl],legacyEntry);
 assert.equal(miniResume[profile].trackUrl,track);
 assert.equal(miniResume[profile].position,4321);
 assert.equal(miniResume[other].position,1234);
});

test('the visible player translates bridge warnings and errors in the browser preference',()=>{
 const visible=player(null,{visible:true});
 visible.load(profile);
 assert.equal(visible.status(),'Cargando SoundCloud …');
 visible.update({url:profile,phase:'ready',warnings:[{key:'missingDates'},{key:'omittedSingle',args:[1]}]});
 assert.equal(visible.status(),'Faltan algunas fechas de publicación. Las pistas se muestran en el orden de SoundCloud. Se omitió 1 entrada sin un enlace válido a una pista.');
 visible.update({url:profile,phase:'ready',error:'autoplayUnconfirmed'});
 assert.match(visible.status(),/«Abrir reproductor»/);
 visible.update({url:profile,phase:'error',error:'soundCloudPlaybackFailed'});
 assert.match(visible.status(),/error de reproducción/);
});

test('checkpoint validation rejects other documents and invalid positions and keeps the 100-entry limit',async()=>{
 const entries=Object.fromEntries(Array.from({length:100},(_,i)=>[
  `https://soundcloud.com/artist-${i}`,{...legacyEntry,updated:i}
 ]));
 const worker=workerWithStorage(entries);
 const message={to:'worker',command:'checkpoint',payload:{url:profile,trackUrl:track,position:0}};
 assert.equal((await worker.send(message,'chrome-extension://test/popup.html')).ok,false);
 assert.equal((await worker.send({...message,payload:{...message.payload,position:-1}})).ok,false);
 assert.equal((await worker.send({...message,payload:{...message.payload,trackUrl:'https://example.com/track'}})).ok,false);
 assert.equal(worker.writes.length,0);
 assert.equal((await worker.send(message)).ok,true);
 const {miniResume}=await worker.read();
 assert.equal(Object.keys(miniResume).length,100);
 assert.equal(miniResume['https://soundcloud.com/artist-0'],undefined);
 assert.equal(miniResume[profile].position,0);
});


test('pause and final position bypass the five-second playing checkpoint throttle',async()=>{
 const worker=workerWithStorage({});const host=player(worker);host.load(profile);
 host.update({url:profile,trackUrl:track,kind:'profile',phase:'playing',position:4000});
 host.update({url:profile,trackUrl:track,kind:'profile',phase:'paused',position:4300});
 host.update({url:profile,trackUrl:track,kind:'profile',phase:'paused',position:4678});
 assert.equal(host.messages.length,3);assert.ok((await Promise.all(host.messages)).every(r=>r.ok));
 assert.equal((await worker.read()).miniResume[profile].position,4678);
});
test('playlist checkpoints persist and completed sources no longer resume at the end',async()=>{
 const worker=workerWithStorage({});const host=player(worker);const url=profile+'/sets/mixes';host.load(url);
 host.update({url,trackUrl:track,kind:'playlist',phase:'paused',position:6789,duration:9000});
 await Promise.all(host.messages);assert.equal((await worker.read()).miniResume[url].position,6789);
 host.update({url,trackUrl:track,kind:'playlist',phase:'ended',position:9000});
 await Promise.all(host.messages);assert.equal((await worker.read()).miniResume[url],undefined);
});
