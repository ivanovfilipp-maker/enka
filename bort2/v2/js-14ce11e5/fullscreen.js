// The browser grants fullscreen only during a user gesture. Always let the normal
// game handler run, even if the host (e.g. an in-app browser) denies the request.
export function setupFullscreen({APP,touch}){
  const button=document.getElementById('fs'),root=document.documentElement;
  if(APP){button.hidden=false;return ()=>APP.full()}

  const android=navigator.userAgentData?.platform==='Android'||/Android/i.test(navigator.userAgent);
  const installedFull=android&&matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement;
  const standalone=android&&matchMedia('(display-mode: standalone)').matches;
  const supported=typeof root.requestFullscreen==='function'&&document.fullscreenEnabled!==false;
  const active=()=>!!document.fullscreenElement;
  button.hidden=installedFull||!supported||(touch&&!android);

  // Remember a deliberate exit or denial across chapter reloads in this tab only.
  const key='bort2.fullscreenOff';
  let off=false,busy=false,entered=active(),lockTried=false,shown=false,notice,timeout;
  if(android)try{off=sessionStorage.getItem(key)==='1'}catch{}
  function remember(value){
    if(!android)return;
    off=value;
    try{if(off)sessionStorage.setItem(key,'1');else sessionStorage.removeItem(key)}catch{}
  }

  function hint(message){
    if(!notice){
      notice=document.createElement('div');
      notice.id='screenHint';notice.setAttribute('role','status');
      notice.style.cssText='position:fixed;z-index:8;pointer-events:none;left:50%;transform:translateX(-50%);bottom:calc(18% + var(--sb));max-width:calc(94vw - var(--sl) - var(--sr));width:max-content;text-align:center;font-size:14px;font-weight:600;line-height:1.35;background:#0b0d0ded;color:var(--ink);border-left:3px solid var(--pink);padding:9px 14px;border-radius:3px';
      document.body.append(notice);
    }
    notice.textContent=message;notice.hidden=false;
    clearTimeout(timeout);
    timeout=setTimeout(()=>{notice.hidden=true},3600);
  }
  function suggest(){
    if(!shown&&innerHeight>innerWidth&&!document.hidden){
      shown=true;
      hint('Для широкого обзора поверните телефон горизонтально');
    }
  }
  async function orient(){
    if(!android||lockTried)return;
    if(!screen.orientation?.lock||!(installedFull||standalone||active())){suggest();return}
    lockTried=true;
    try{await screen.orientation.lock('landscape')}catch{suggest()}
  }

  function sync(){
    const now=active();
    button.textContent=now?'Свернуть экран':'На весь экран';
    if(android&&entered&&!now){
      // Browsers can also exit when a tab is hidden. That is not a user refusal.
      if(!document.hidden)remember(true);
      if(lockTried)try{screen.orientation?.unlock?.()}catch{}
      lockTried=false;
    }
    entered=now;
  }
  document.addEventListener('fullscreenchange',sync);
  sync();

  async function enter(manual){
    if(busy)return;
    if(installedFull||active()||!supported)return orient();
    busy=true;
    try{
      await root.requestFullscreen({navigationUI:'hide'});
      remember(false);
      sync();
      orient();
    }catch{
      remember(true);
      if(manual)hint('Браузер не разрешил открыть игру на весь экран');
      else if(android)orient();
    }finally{busy=false}
  }
  if(android){
    addEventListener('resize',()=>{if(notice&&innerWidth>innerHeight)notice.hidden=true});
    for(const id of ['go','new','res','quit','again','re']){
      document.getElementById(id).addEventListener('click',event=>{
        if(!event.isTrusted||off||document.hidden)return;
        if(id==='res'&&document.getElementById('set').dataset.m)return;
        enter(false);
      },true);
    }
  }
  return async function toggle(){
    if(busy)return;
    if(!active())return enter(true);
    busy=true;
    try{await document.exitFullscreen();sync()}catch{}finally{busy=false}
  };
}

