const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
const CP=require('../extension/common.js');const B=require('../extension/backup.js');
const url='https://soundcloud.com/artist';const playlist=url+'/sets/favorites';const track=url+'/track';
const entry=(url,name='Meine Musik')=>({url,name});
const doc=items=>JSON.stringify({format:B.FORMAT,version:B.VERSION,items});
function ids(){let n=0;return ()=>`new-${++n}`;}
test('export round trip preserves names, all source types and ordering; excludes IDs and settings',()=>{
 const items=[{...entry(url,'Kanal 🎵'),id:'1'},{...entry(playlist,'Playlist'),id:'2'},{...entry(track,'Titel'),id:'3'}];
 const text=B.serialize(items,new Date('2026-12-11T00:00:00Z'));const d=JSON.parse(text);
 assert.equal(d.exportedAt,'2026-12-11T00:00:00.000Z');assert.deepEqual(B.parse(text),items.map(({id,...rest})=>rest));assert.equal(d.items[0].id,undefined);
});
test('merge preserves current names, order, IDs, selected item and settings; normalized duplicates skipped',()=>{
 const current={items:[{...entry(url,'Local'),id:'old'}],selected:'old',volume:42,shuffle:true,repeat:true,extra:'keep'};
 const result=B.merge(current,B.parse(doc([entry('https://www.soundcloud.com/artist/tracks?utm_source=x','Duplicate'),entry(playlist),entry(playlist),entry(track)])),ids());
 assert.equal(result.added,2);assert.equal(result.skipped,2);assert.deepEqual(result.prefs.items[0],current.items[0]);assert.deepEqual(result.prefs.items.slice(1).map(x=>x.url),[playlist,track]);
 for(const k of ['selected','volume','shuffle','repeat','extra'])assert.equal(result.prefs[k],current[k]);assert.equal(current.items.length,1);
 assert.equal(B.merge(result.prefs,B.parse(doc([entry(url),entry(playlist),entry(track)])),ids()).added,0);
});
test('empty library imports select first source; empty backup does not remove existing entries',()=>{
 const r=B.merge(undefined,B.parse(doc([entry(url)])),ids());assert.equal(r.prefs.selected,r.prefs.items[0].id);assert.equal(r.prefs.volume,75);
 assert.deepEqual(B.merge(r.prefs,B.parse(doc([])),ids()).prefs,r.prefs);
});
test('valid private link tokens are retained, short links supported and BOM accepted',()=>{
 const privateUrl=track+'?secret_token=s-example';const short='https://on.soundcloud.com/example';
 assert.deepEqual(B.parse('\uFEFF'+doc([entry(privateUrl),entry(short)])),[entry(privateUrl),entry(short)]);
});
test('malformed, unsupported, oversized or non-SoundCloud files rejected entirely',()=>{
 for(const text of ['{','null','[]',JSON.stringify({format:B.FORMAT,version:2,items:[]}),doc([entry(url),entry('https://soundcloud.com.evil.example/a')]),doc([entry('javascript:alert(1)')]),doc([entry(url, {})]),doc([entry(url,' ')]),doc([null]),doc(Array.from({length:B.MAX_ITEMS+1},()=>entry(url))),' '.repeat(B.MAX_BYTES+1)]) assert.throws(()=>B.parse(text));
});
test('import does not trust input IDs, extra fields or object prototype properties',()=>{
 const raw=`{"format":"${B.FORMAT}","version":1,"items":[{"url":"${url}","name":"<script>test</script>","id":"injected","__proto__":{"polluted":true}}]}`;
 const r=B.merge(undefined,B.parse(raw),ids());assert.deepEqual(r.prefs.items,[{url,name:'<script>test</script>',id:'new-1'}]);assert.equal({}.polluted,undefined);
});
test('worker serializes concurrent imports and targeted preference updates; leaves resume store untouched',async()=>{
 let listener;let id=0;let stored={cloudplayer:{items:[{...entry(url),id:'old'}],selected:'old',volume:42},miniResume:{[url]:{position:1234}}};let writes=0;
 const chrome={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:l=>listener=l}},storage:{local:{get:async()=>structuredClone(stored),set:async data=>{await new Promise(r=>setImmediate(r));stored={...stored,...structuredClone(data)};writes++;}}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../extension/background.js'),'utf8'),{chrome,CP,CPBackup:B,crypto:{randomUUID:()=>`id-${++id}`},importScripts:()=>{},setTimeout});
 const send=(command,payload)=>new Promise(resolve=>listener({to:'worker',command,payload},{id:'test',url:'chrome-extension://test/backup.html'},resolve));
 const r=await Promise.all([send('libraryImport',{text:doc([entry(playlist)])}),send('prefsUpdate',{action:'volume',value:55}),send('libraryImport',{text:doc([entry(playlist),entry(track)])}),send('prefsUpdate',{action:'rename',id:'old',name:'Neu'})]);
 assert.ok(r.every(x=>x.ok));assert.equal(r[0].state.added,1);assert.equal(r[2].state.skipped,1);assert.equal(stored.cloudplayer.items.length,3);assert.equal(stored.cloudplayer.items[0].name,'Neu');assert.equal(stored.cloudplayer.volume,55);assert.equal(stored.miniResume[url].position,1234);
 const before=writes;assert.equal((await send('libraryImport',{text:doc([entry(url),entry('https://example.com/a')])})).ok,false);assert.equal(writes,before);
 assert.equal((await send('libraryImport',{text:doc([entry(url)])})).state.added,0);assert.equal(writes,before);
});
test('failed storage write is reported and leaves original library intact',async()=>{
 let listener;const original={items:[{...entry(url),id:'old'}],selected:'old'};
 const chrome={runtime:{id:'test',getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:l=>listener=l}},storage:{local:{get:async()=>({cloudplayer:structuredClone(original)}),set:async()=>{throw Error('quota exceeded');}}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../extension/background.js'),'utf8'),{chrome,CP,CPBackup:B,crypto:{randomUUID:()=>`id-1`},importScripts:()=>{},setTimeout});
 const r=await new Promise(resolve=>listener({to:'worker',command:'libraryImport',payload:{text:doc([entry(track)])}},{id:'test'},resolve));
 assert.equal(r.ok,false);assert.equal(original.items.length,1);
});

test('WaveNook exports its own format and imports legacy Mini-SoundCloud backups',()=>{
 const items=[entry(url,'Legacy')];
 const legacy=JSON.stringify({format:'mini-soundcloud-library',version:1,items});
 assert.deepEqual(B.parse(legacy),items);
 assert.equal(JSON.parse(B.serialize(items)).format,'wavenook-library');
 assert.throws(()=>B.parse(JSON.stringify({format:'unrelated-library',version:1,items})));
});
