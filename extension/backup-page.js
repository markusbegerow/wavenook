'use strict';
const t=CPI18n.localizePage(document,CPI18n.selectLanguage(navigator.languages));
const $=id=>document.getElementById(id);
let pending=null,reading=0,busy=false;
const show=(message,error=false)=>{const el=$('result');el.textContent=message;el.dataset.error=String(error);el.hidden=!message;};
function fail(error){console.error(error);show(t(error?.message)||t('operationFailed'),true);}
function controls(){ $('export').disabled=busy;$('file').disabled=busy;$('import').disabled=busy||pending===null; }
async function refresh(){const {cloudplayer}=await chrome.storage.local.get('cloudplayer');$('libraryCount').textContent=t('backupCount',CPBackup.preferences(cloudplayer).items.length);}
async function run(fn){if(busy)return;busy=true;controls();try{await fn();}catch(e){fail(e);}finally{busy=false;controls();}}
$('file').addEventListener('change',async()=>{
  const token=++reading;pending=null;controls();$('preview').textContent='';show('');
  const file=$('file').files[0];if(!file)return;
  try{
    if(file.size>CPBackup.MAX_BYTES)throw Error('backupTooLarge');
    const text=await file.text();if(token!==reading)return;
    const entries=CPBackup.parse(text);pending=text;$('preview').textContent=t('backupPreview',entries.length);
  }catch(e){if(token===reading)fail(e);}finally{if(token===reading)controls();}
});
$('export').addEventListener('click',()=>run(async()=>{
  const {cloudplayer}=await chrome.storage.local.get('cloudplayer');
  const text=CPBackup.serialize(CPBackup.preferences(cloudplayer).items);
  const url=URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='wavenook-library-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(link);try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
  show(t('backupDownloadStarted'));
}));
$('import').addEventListener('click',()=>run(async()=>{
  if(pending===null)return;
  const reply=await chrome.runtime.sendMessage({to:'worker',command:'libraryImport',payload:{text:pending}});
  if(!reply?.ok)throw Error(reply?.error||'operationFailed');
  const {added,skipped}=reply.state;pending=null;++reading;$('file').value='';$('preview').textContent='';
  show(t('backupImported',added,skipped));await refresh();
}));
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.cloudplayer)refresh().catch(fail);});
refresh().then(controls).catch(fail);
