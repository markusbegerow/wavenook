'use strict';

const soundCloudOrigin='https://w.soundcloud.com';

// Keep the Widget API client local to the extension. The player runs in its own iframe.
function connectSoundCloudWidget(frame,events){
  const pending=new Map();
  let ready=false,played=false;

  function send(method,value=null){
    frame.contentWindow.postMessage(JSON.stringify({method,value}),soundCloudOrigin);
  }

  function request(method,callback){
    if(!pending.has(method))pending.set(method,[]);
    pending.get(method).push(callback);
    send(method);
  }

  function receive(event){
    if(event.source!==frame.contentWindow||event.origin!==soundCloudOrigin||typeof event.data!=='string')return;
    let message;
    try{message=JSON.parse(event.data);}catch{return;}
    if(typeof message?.method!=='string')return;
    const {method,value}=message;

    if(method==='ready'){
      if(ready)return;
      ready=true;
      for(const name of Object.keys(events)){
        if(name!=='ready')send('addEventListener',name);
      }
      events.ready();
      return;
    }
    if(!ready)return;

    const callbacks=pending.get(method);
    if(callbacks?.length){
      const callback=callbacks.shift();
      if(!callbacks.length)pending.delete(method);
      callback(value);
      return;
    }

    if(!Object.hasOwn(events,method))return;
    if(method==='play')played=true;
    if(method==='playProgress'&&!played){
      played=true;
      events.play?.(value);
    }
    events[method](value);
  }

  window.addEventListener('message',receive);
  return {
    send,
    request,
    disconnect(){
      window.removeEventListener('message',receive);
      pending.clear();
    }
  };
}
