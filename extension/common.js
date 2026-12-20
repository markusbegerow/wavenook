/* Shared pure helpers. */
(function(root){
'use strict';
const defaults={items:[],selected:'',volume:75,shuffle:false,repeat:false};
const reserved=new Set(['discover','stream','search','charts','you','upload','settings','stations','popular','terms-of-use','pages','jobs','imprint','signin','signup','people','tracks','sets','likes','reposts']);
function normalizeUrl(value){
 const raw=String(value||'').trim();const u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
 if(!['https:','http:'].includes(u.protocol)||!['soundcloud.com','www.soundcloud.com','m.soundcloud.com','on.soundcloud.com'].includes(u.hostname)||u.username||u.password||u.port)throw Error('Bitte eine gültige SoundCloud-Adresse eingeben.');
 const p=u.pathname.split('/').filter(Boolean);if(!p.length)throw Error('Bitte ein Profil, einen Titel oder eine Playlist eingeben.');
 if(u.hostname!=='on.soundcloud.com'){
  if(reserved.has(p[0].toLowerCase())||p.length>3||(p.length===3&&p[1]!=='sets')||(p.length===2&&['sets','likes','reposts','albums','popular-tracks','followers','following','comments'].includes(p[1])))throw Error('Bitte ein Profil, einen Titel oder eine Playlist eingeben.');
  u.hostname='soundcloud.com';if(p.length===2&&p[1]==='tracks')p.pop();u.pathname='/'+p.join('/');
 }
 u.protocol='https:';u.hash='';for(const k of [...u.searchParams.keys()])if(k.startsWith('utm_')||['si','in','ref'].includes(k))u.searchParams.delete(k);return u.href;
}
function kind(url){const u=new URL(url),p=u.pathname.split('/').filter(Boolean);return u.hostname==='on.soundcloud.com'?'unknown':p.length===1?'profile':p[1]==='sets'?'playlist':'track';}
function nameFromUrl(url,shortLinkName='SoundCloud-Link'){const u=new URL(url);const p=u.pathname.split('/').filter(Boolean);if(u.hostname==='on.soundcloud.com')return shortLinkName;try{return decodeURIComponent(p[p.length-1]).replace(/[-_]+/g,' ');}catch{return p[p.length-1];}}
function formatTime(ms){const n=Math.max(0,Math.floor((Number(ms)||0)/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function clamp(n,min,max){n=Number(n);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min;}
function randomNext(index,count,random=Math.random){if(count<2)return 0;const n=Math.floor(random()*(count-1));return n>=index?n+1:n;}
function profileQueue(url,sounds){
 const owner=new URL(url).pathname.split('/').filter(Boolean)[0].toLowerCase();const seen=new Set();const tracks=[];let omitted=0;
 for(const s of Array.isArray(sounds)?sounds:[]){let link;try{link=normalizeUrl(s?.permalink_url);if(kind(link)!=='track')throw Error();}catch{omitted++;continue;}
  if(new URL(link).pathname.split('/')[1].toLowerCase()!==owner)continue;
  if(seen.has(link))continue;seen.add(link);
  const published=Date.parse(s.published_at||s.created_at||'');
  tracks.push({url:link,title:String(s.title||nameFromUrl(link)),artist:String(s.user?.username||owner),date:Number.isFinite(published)?published:null,duration:Number(s.duration)||0});
 }
 const sorted=tracks.every(t=>t.date!==null);if(sorted)tracks.sort((a,b)=>b.date-a.date);
 return {tracks,sorted,omitted};
}
function nextIndex(index,count,{shuffle=false,repeat=false,delta=1}={}){if(!count)return -1;if(delta<0)return Math.max(0,index-1);if(shuffle&&count>1)return randomNext(index,count);return index+1<count?index+1:repeat?0:-1;}
root.CP={defaults,normalizeUrl,kind,nameFromUrl,formatTime,clamp,randomNext,profileQueue,nextIndex};if(typeof module!=='undefined')module.exports=root.CP;
})(globalThis);
