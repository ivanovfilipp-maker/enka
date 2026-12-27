// The menu stays usable while the player reads these instructions or ignores them.
function setupLaunchHelp(){
  const ua=navigator.userAgent;
  const apple=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=navigator.userAgentData?.platform==='Android'||/Android/i.test(ua);
  const instagram=/Instagram/i.test(ua);
  const installed=navigator.standalone||matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches;
  if(window.BORT||installed||(!apple&&!android&&!instagram))return;

  const byId=id=>document.getElementById(id);
  const menu=byId('menu'),help=byId('launch'),toggle=byId('launchToggle'),info=byId('launchInfo');
  const text=byId('launchText'),copy=byId('launchCopy'),url=byId('launchURL'),status=byId('launchStatus');
  const kind=instagram?'instagram':apple?'ios':'android';
  const seenKey='bort2.help.'+kind;
  let seen=false,install;
  try{seen=localStorage.getItem(seenKey)==='1'}catch{}
  const remember=()=>{try{localStorage.setItem(seenKey,'1')}catch{}};
  function expand(show){
    toggle.setAttribute('aria-expanded',String(show));
    info.hidden=!show;
    if(!show){url.hidden=true;status.textContent='';copy.hidden=!instagram}
  }
  function removeHelp(){
    install=null;
    help.hidden=true;
    delete menu.dataset.help;
  }
  menu.dataset.help=kind;
  const installApple='Safari → «Поделиться» → «На экран Домой». Включите «Открыть как веб-приложение», если есть, и нажмите «Добавить».';
  byId('installNote').hidden=kind!=='android';
  help.hidden=false;
  if(instagram){
    toggle.textContent='Из Instagram в браузер';
    text.textContent='••• → «Открыть во внешнем браузере». '+(apple?'Safari → «Поделиться» → «На экран Домой» → «Добавить».':'Можно играть и здесь.');
    copy.hidden=false;
    // The published page has a <base href="v2/">. Share only the actual page, without tracking parameters.
    url.value=location.origin+location.pathname.replace(/\/index\.html$/i,'/');
    function selectURL(){url.select();url.setSelectionRange(0,url.value.length)}
    url.onclick=selectURL;
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(url.value);
        url.hidden=true;
        status.textContent='Ссылка скопирована';
      }catch{
        status.textContent='Скопируйте адрес из поля';
        url.hidden=false;url.focus();selectURL();
      }
      copy.hidden=true;
    };
  }else if(apple){
    toggle.textContent='Установить на '+(/iPad/i.test(ua)||navigator.platform==='MacIntel'?'iPad':'iPhone');
    text.textContent=installApple+' Запускайте игру со значка.';
  }else{
    toggle.textContent='Установить игру';
    text.textContent=/SamsungBrowser/i.test(ua)
      ?'Нажмите значок установки в адресной строке Samsung Internet. Если его нет, откройте игру в Chrome.'
      :'В Chrome откройте меню ⋮ → «Установить и создать ярлык» или «Добавить на главный экран». Выберите «Установить».';
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault();
      install=event;
      toggle.textContent='Установить игру';
      toggle.dataset.install='';
      expand(false);
      toggle.removeAttribute('aria-expanded');
    });
    window.addEventListener('appinstalled',removeHelp);
  }
  expand(!seen&&(apple||instagram));
  toggle.onclick=async()=>{
    if(!install){
      if(!info.hidden)remember();
      expand(info.hidden);
      return;
    }
    // A deferred install prompt can only be used once, directly from a tap.
    const prompt=install;
    install=null;
    toggle.disabled=true;
    try{
      await prompt.prompt();
      if((await prompt.userChoice).outcome==='accepted')removeHelp();
    }catch{expand(true)}
    finally{
      toggle.disabled=false;
      delete toggle.dataset.install;
      toggle.textContent='Установить игру';
      toggle.setAttribute('aria-expanded',String(!info.hidden));
    }
  };
  if(apple||instagram){
    for(const id of ['go','new','chs'])byId(id).addEventListener('click',remember,{once:true});
  }
}
setupLaunchHelp();
