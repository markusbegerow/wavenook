'use strict';
const t = CPI18n.localizePage(document, CPI18n.selectLanguage(navigator.languages));
const $=id=>document.getElementById(id);let queueKey='',prefs={...CP.defaults},state=null,busy=false,polling=false,seeking=false,volChange=false,volumeTimer=null,noticeTimer=null;
const fullView = new URLSearchParams(location.search).get('view') === 'full';
document.documentElement.classList.toggle('full-view', fullView);
$('expand').hidden = fullView;
$('expand').addEventListener('click', () => chrome.tabs.create({url: chrome.runtime.getURL('popup.html?view=full')}).catch(reportError));
async function save(change){
  const next=await request('prefsUpdate',change);
  prefs.items=next.items;prefs.selected=next.selected;
}
function notice(message){clearTimeout(noticeTimer);$('message').textContent=message;$('message').hidden=!message;if(message)noticeTimer=setTimeout(()=>{$('message').hidden=true;},7500);}
function reportError(error) {
  const message = t(error?.message);
  if (!message) console.error(error);
  notice(message || t('operationFailed'));
}
function chosen(){return prefs.items.find(x=>x.id===prefs.selected);}
function payload(item){return {url:item.url,volume:prefs.volume,shuffle:prefs.shuffle,repeat:prefs.repeat,autoplay:true};}
async function request(command, payload = {}) {
  const response = await chrome.runtime.sendMessage({to: 'worker', command, payload});
  if (!response?.ok) throw Error(response?.error || 'playerUnavailable');
  return response.state;
}
const iconHref = name => `icons/popup.svg#${name}`;
function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const symbol = document.createElementNS(namespace, 'use');
  svg.classList.add('glyph');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  symbol.setAttribute('href', iconHref(name));
  svg.append(symbol);
  return svg;
}

function renderList() {
  const root = $('items');
  root.replaceChildren();
  $('count').textContent = prefs.items.length;
  if (!prefs.items.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = t('emptyLibrary');
    root.append(empty);
    return;
  }

  for (const item of prefs.items) {
    const row = document.createElement('div');
    row.className = 'item' + (item.id === prefs.selected ? ' selected' : '');

    const pick = document.createElement('button');
    pick.className = 'pick';
    pick.title = item.url;
    const name = document.createElement('span');
    name.textContent = item.name;
    pick.append(icon(CP.kind(item.url)), name);
    pick.addEventListener('click', () => selectAndPlay(item));

    const edit = document.createElement('button');
    edit.className = 'mini';
    edit.append(icon('edit'));
    edit.title = t('rename');
    edit.setAttribute('aria-label', t('renameItem', item.name));
    edit.addEventListener('click', () => perform(async () => {
      const value = prompt(t('renamePrompt'), item.name);
      if (value === null || !value.trim()) return;
      await save({action:'rename',id:item.id,name:value.trim().slice(0,100)});
      renderList();
    }));

    const remove = document.createElement('button');
    remove.className = 'mini';
    remove.append(icon('remove'));
    remove.title = t('remove');
    remove.setAttribute('aria-label', t('removeItem', item.name));
    remove.addEventListener('click', () => perform(async () => {
      if (state?.url === item.url) state = await request('stop');
      await save({action:'remove',id:item.id});
      renderList();
    }));

    row.append(pick, edit, remove);
    root.append(row);
  }
}
const playButton = $('play');
const playSymbol = playButton.querySelector('use');
function render(){const item=chosen(),active=state&&state.url===item?.url?state:null;const phase=active?.phase||'idle';const playing=!!active?.playing;
  $('title').textContent = active?.title || item?.name || t('yourMusic');
  $('artist').textContent = active?.artist || (item ? 'SoundCloud · ' + item.name : t('addSource'));
  $('status').textContent = t(active?.checkpointError?'checkpointFailed':active?.error) || t('status_' + phase) || t('status_idle');
  $('dot').className = playing ? 'playing' : active?.error ? 'error' : '';
  const playLabel = t(playing ? 'pause' : 'play');
  if (playButton.title !== playLabel) {
    playSymbol.setAttribute('href', iconHref(playing ? 'pause' : 'play'));
    playButton.title = playLabel;
    playButton.setAttribute('aria-label', playLabel);
  }
  playButton.disabled = !item || busy || phase === 'loading';
  for(const id of ['next','prev'])$(id).disabled=busy||!active||active.restored||!['ready','playing','paused','ended'].includes(phase);
  $('visible').disabled=!item||busy;$('restart').hidden=!item;$('restart').querySelector('span').textContent=t(item&&CP.kind(item.url)==='profile'?'newestFirst':'restartTrack');$('restart').disabled=busy;$('resume').hidden=!item;$('resume').disabled=busy;
  const warning = CPI18n.formatWarnings(t, active?.warnings);
  $('warning').textContent = warning;
  $('warning').hidden = !warning;
  renderQueue(active);$('stop').disabled=!state||state.restored||busy;$('seek').disabled=!active?.duration||active.restored||busy;
  if(!seeking)$('seek').value=active?.duration?Math.round(active.position/active.duration*1000):0;
  $('elapsed').textContent=CP.formatTime(active?.position);$('duration').textContent=CP.formatTime(active?.duration);
  if(!volChange)$('volume').value=prefs.volume;$('volumeLabel').textContent=prefs.volume+'%';
  $('shuffle').setAttribute('aria-pressed',String(prefs.shuffle));$('repeat').setAttribute('aria-pressed',String(prefs.repeat));$('source').hidden=!item;if(item)$('source').href=item.url;
}
function renderQueue(active) {
  const tracks = active?.tracks || [];
  $('queuePanel').hidden = !tracks.length;
  $('queueLabel').textContent = t(tracks.length === 1 ? 'queueSingle' : 'queueMultiple', tracks.length);
  const key = JSON.stringify([active?.url, active?.index, tracks.map(track => [track.url, track.title])]);
  if (key === queueKey) return;
  queueKey = key;
  const root = $('tracks');
  root.replaceChildren();
  tracks.forEach((track, index) => {
    const current = index === active.index;
    const button = document.createElement('button');
    button.className = current ? 'track current' : 'track';
    button.title = track.title;
    const marker = document.createElement('span');
    marker.className = 'track-marker';
    if (current) {
      button.setAttribute('aria-current', 'true');
      marker.append(icon('play'));
    } else {
      marker.textContent = String(index + 1).padStart(2, '0');
    }
    const label = document.createElement('span');
    label.textContent = track.title;
    button.append(marker, label);
    button.addEventListener('click', () => perform(async () => {
      state = await request('skip', {index});
    }));
    root.append(button);
  });
}
async function perform(fn){if(busy)return;busy=true;render();try{await fn();}catch(e){reportError(e);}finally{busy=false;render();}}
async function selectAndPlay(item){return perform(async()=>{await save({action:'select',id:item.id});renderList();state=await request('load',payload(item));});}
$('addForm').addEventListener('submit', event => {
  event.preventDefault();
  perform(async () => {
    let url;
    try {
      url = CP.normalizeUrl($('url').value);
    } catch {
      notice(t('invalidLink'));
      return;
    }
    if (prefs.items.some(item => item.url === url)) {
      notice(t('linkExists'));
      return;
    }
    const name = $('name').value.trim().slice(0, 100) || CP.nameFromUrl(url, t('soundCloudLink')).trim().slice(0,100) || t('soundCloudLink');
    await save({action:'add',item:{url,name}});
    $('url').value = '';
    $('name').value = '';
    renderList();
    notice(t('linkSaved'));
  });
});
playButton.addEventListener('click',()=>perform(async()=>{const item=chosen();if(!item)return;if(state?.url!==item.url||state.restored||['error','ended','idle'].includes(state.phase)){state=await request('load',payload(item));}else state=await request(state.playing?'pause':'play',payload(item));}));
for(const id of ['next','prev','stop'])$(id).addEventListener('click',()=>perform(async()=>{state=await request(id);}));
$('restart').addEventListener('click',()=>perform(async()=>{const item=chosen();if(item)state=await request('load',{...payload(item),restart:true});}));
$('resume').addEventListener('click',()=>perform(async()=>{const item=chosen();if(!item)return;const data=await chrome.storage.local.get('miniResume');const resume=data.miniResume?.[item.url];if(!resume){notice(t('noResume'));return;}state=await request('load',{...payload(item),resume});}));
$('visible').addEventListener('click',()=>perform(async()=>{const item=chosen();if(item)state=await request('visible',{...payload(item),autoplay:false});}));
for(const id of ['shuffle','repeat'])$(id).addEventListener('click',()=>perform(async()=>{prefs[id]=!prefs[id];await save({action:id,value:prefs[id]});if(state)state=await request('modes',{shuffle:prefs.shuffle,repeat:prefs.repeat});}));
$('volume').addEventListener('input',()=>{volChange=true;prefs.volume=Number($('volume').value);$('volumeLabel').textContent=prefs.volume+'%';clearTimeout(volumeTimer);volumeTimer=setTimeout(async()=>{try{await save({action:'volume',value:prefs.volume});if(state)await request('volume',{value:prefs.volume});}catch(e){reportError(e);}finally{volChange=false;}},100);});
$('volume').addEventListener('change',()=>{clearTimeout(volumeTimer);volChange=false;save({action:'volume',value:prefs.volume}).catch(reportError);if(state)request('volume',{value:prefs.volume}).catch(reportError);});
$('seek').addEventListener('input',()=>{seeking=true;const d=state?.duration||0;$('elapsed').textContent=CP.formatTime(d*Number($('seek').value)/1000);});$('seek').addEventListener('change',()=>{const value=(state?.duration||0)*Number($('seek').value)/1000;seeking=false;perform(async()=>{state=await request('seek',{value});});});
$('backup').addEventListener('click',()=>chrome.tabs.create({url:chrome.runtime.getURL('backup.html')}).catch(reportError));
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area!=='local'||!changes.cloudplayer)return;
  const next=changes.cloudplayer.newValue||CP.defaults;
  const items=Array.isArray(next.items)?next.items:[],selected=next.selected||'';
  if(JSON.stringify(items)!==JSON.stringify(prefs.items)||selected!==prefs.selected){prefs.items=items;prefs.selected=selected;renderList();}
  if(!volChange)prefs.volume=next.volume??CP.defaults.volume;
  prefs.shuffle=next.shuffle??CP.defaults.shuffle;
  prefs.repeat=next.repeat??CP.defaults.repeat;
  render();
});
$('info').addEventListener('click',()=>$('about').showModal());$('closeInfo').addEventListener('click',()=>$('about').close());
async function poll(){if(busy||polling)return;polling=true;try{const next=await request('status',{url:chosen()?.url});if(!busy){state=next;render();}}catch(e){reportError(e);}finally{polling=false;}}
(async()=>{try{const data=await chrome.storage.local.get('cloudplayer');prefs={...CP.defaults,...data.cloudplayer};prefs.items=Array.isArray(prefs.items)?prefs.items:[];renderList();render();await poll();setInterval(poll,850);}catch(e){reportError(e);}})();
