const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const CP=require('../extension/common.js');
test('worker creates one hidden player, switches to visible fallback and stops',async()=>{let cs=[],state=null,listener,creates=0;const calls=[];const chrome={storage:{local:{get:async()=>({miniResume:{}})}},runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,getContexts:async()=>cs,sendMessage:async m=>{calls.push(m.command);if(m.command==='load')state={url:m.payload.url,phase:'ready'};return {ok:true,state};},onMessage:{addListener:l=>listener=l}},offscreen:{createDocument:async()=>{creates++;cs=[{contextType:'OFFSCREEN_DOCUMENT'}];},closeDocument:async()=>{cs=[];state=null;}},tabs:{create:async()=>{cs=[{contextType:'TAB',tabId:1}];},update:async()=>{},remove:async()=>{cs=[];state=null;}}};const ctx={chrome,CP,importScripts:()=>{},setTimeout,Promise};vm.runInNewContext(fs.readFileSync(require.resolve('../extension/background.js'),'utf8'),ctx);const send=(command,payload={})=>new Promise(resolve=>listener({to:'worker',command,payload},{id:'test'},resolve));assert.equal((await send('status')).state,null);const url='https://soundcloud.com/a/sets/b';assert.equal((await send('load',{url})).state.url,url);await send('load',{url});assert.equal(creates,1);await send('visible',{url});assert.equal(cs[0].contextType,'TAB');await send('stop');assert.equal(cs.length,0);assert.equal((await send('status')).state,null);assert.ok(calls.includes('load'));});

// Model Chrome closing the offscreen document, while local storage survives.
function persistenceHarness(initial={}){
 let contexts=[],state=null,listener;let stored=structuredClone(initial);const loads=[];
 const chrome={storage:{local:{get:async()=>({miniResume:structuredClone(stored)}),set:async data=>{stored=structuredClone(data.miniResume);}}},runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,getContexts:async()=>contexts,sendMessage:async m=>{
  if(!contexts.length)throw Error('Host closed');
  if(m.command==='load'){loads.push(m.payload);state={url:m.payload.url,trackUrl:m.payload.resume?.trackUrl||m.payload.url,position:m.payload.resume?.position||0,phase:'playing',playing:true};}
  if(m.command==='pause')state={...state,phase:'paused',playing:false};
  return {ok:true,state};
 },onMessage:{addListener:l=>listener=l}},offscreen:{createDocument:async()=>{contexts=[{contextType:'OFFSCREEN_DOCUMENT'}];}}};
 function boot(){vm.runInNewContext(fs.readFileSync(require.resolve('../extension/background.js'),'utf8'),{chrome,CP,importScripts:()=>{},setTimeout});}boot();
 return {loads,dispose:()=>{contexts=[];state=null;},boot,setPosition:p=>{state.position=p;},read:()=>stored,send:(command,payload={},url='chrome-extension://test/popup.html')=>new Promise(resolve=>listener({to:'worker',command,payload},{id:'test',url},resolve))};
}
test('pause persists before acknowledgment; popup reopening and browser restart restore last position automatically',async()=>{
 const h=persistenceHarness(),url='https://soundcloud.com/a/track';
 await h.send('load',{url});h.setPosition(123456);
 assert.equal((await h.send('pause',{url})).ok,true);assert.equal(h.read()[url].position,123456);
 h.dispose();h.boot();const saved=(await h.send('status',{url})).state;
 assert.equal(saved.restored,true);assert.equal(saved.phase,'paused');assert.equal(saved.position,123456);
 assert.equal((await h.send('load',{url})).ok,true);assert.equal(h.loads.at(-1).resume.position,123456);
});
test('play recovers when host disappears after popup status; restart ignores and clears checkpoint',async()=>{
 const url='https://soundcloud.com/a/track';const h=persistenceHarness({[url]:{trackUrl:url,position:999,updated:1}});
 await h.send('load',{url});await h.send('status',{url});h.dispose();
 assert.equal((await h.send('play',{url})).ok,true);assert.equal(h.loads.at(-1).resume.position,999);
 assert.equal((await h.send('load',{url,restart:true})).ok,true);assert.equal(h.loads.at(-1).resume,null);assert.equal(h.read()[url],undefined);
});
