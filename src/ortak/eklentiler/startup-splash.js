/* Empire of Trade • Küresel ticaret açılışı + render perdesi */
(function(){
  'use strict';
  if(window.__eotStartupSplashLoaded)return;
  window.__eotStartupSplashLoaded=true;
  const nativeMode=new URLSearchParams(location.search).get('native')==='1';
  window.__EOT_NATIVE_WRAPPER__=nativeMode;
  if(nativeMode){
    window.EOTStartupSplash={progress(){},ready(){},failOpen(){}};
    return;
  }

  let target=8, shown=0, ready=false, removed=false, finishing=false;

  const style=document.createElement('style');
  style.id='eot-startup-splash-style';
  style.textContent=`
    html.eot-booting,html.eot-booting body{overflow:hidden!important;overscroll-behavior:none!important}
    html.eot-booting,html.eot-booting body,html.eot-booting body.eot-design-v1{background:#040c1b!important}
    html.eot-booting #app-root{visibility:hidden!important}
    #eotStartupSplash{position:fixed;inset:0;height:100%;height:100dvh;min-height:0;z-index:2147483646;overflow:hidden;isolation:isolate;background:#050e1c;color:#ecdfc1;font-family:system-ui,sans-serif;opacity:1;transition:opacity .35s ease}
    #eotStartupSplash *{box-sizing:border-box}
    #eotStartupSplash.eot-splash-out{opacity:0;pointer-events:none}
    #eotStartupSplash{background:repeating-linear-gradient(135deg,transparent 0 125px,#0877f91a 126px 128px,transparent 129px 250px),repeating-linear-gradient(45deg,transparent 0 125px,#0877f91a 126px 128px,transparent 129px 250px),radial-gradient(ellipse at 50% 0,#0065d5 0,#04266a 35%,#031531 75%)}
    /* One cover-sized artwork plane keeps the supplied logo, caption and gold frame aligned. */
    .eot-reference-stage{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%);overflow:hidden;pointer-events:none}
    .eot-reference-art{position:absolute;left:50%;top:50%;width:var(--eot-art-width,100%);height:auto;aspect-ratio:853/1844;transform:translate(-50%,-50%)}
    .eot-reference-art>.eot-reference-image{display:block;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .15s ease}
    .eot-reference-art.eot-art-loaded>.eot-reference-image{opacity:1}
    /* Display the official logo while the full-sized illustration is unavailable. */
    .eot-splash-backup{position:absolute;z-index:1;left:50%;top:39%;width:82%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;gap:14px}
    .eot-splash-backup img{display:block;width:54%;height:auto;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 12px 28px rgba(0,0,0,.5))}
    .eot-splash-backup strong{display:block;color:#f2d293;font-size:clamp(13px,4vw,21px);font-weight:900;line-height:1.2;letter-spacing:.11em;text-shadow:0 3px 14px #0009}
    .eot-reference-art.eot-art-loaded .eot-splash-backup{display:none}
    .eot-startup-track{z-index:2;position:absolute;left:14.6542%;top:71.6377%;width:70.9261%;height:2.2777%;border-radius:999px;overflow:hidden;background:linear-gradient(#020d25,#031c4e 75%,#005280);box-shadow:inset 0 1px 2px #80dfff;isolation:isolate}
    #eotLoadingFill{display:block;height:100%;width:calc(var(--progress,0)*100%);border-radius:999px;background:repeating-linear-gradient(130deg,transparent 0 13px,#b8ffff44 14px 25px),linear-gradient(#91ffff,#00c2ff 25%,#0877f9 65%,#15d6ff);box-shadow:0 0 10px #16e2ff,inset 0 1px 2px #fff;position:relative}
    #eotLoadingFill::after{content:'';position:absolute;right:0;top:5%;height:90%;width:3px;background:#ffffcc;box-shadow:0 0 8px 2px #e5fcff}
    .eot-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @media(prefers-reduced-motion:reduce){#eotStartupSplash,#eotStartupSplash *,#eotStartupSplash *::before{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(style);
  const canvasStyle=document.createElement('style');
  canvasStyle.id='eot-startup-canvas-style';
  document.head.appendChild(canvasStyle);
  document.documentElement.classList.add('eot-booting');

  function mount(){
    if(document.getElementById('eotStartupSplash'))return;
    const el=document.createElement('div');
    el.id='eotStartupSplash';
    // Use the reference unchanged; only the fill inside its gold loading frame is live.
    el.innerHTML=`<div class="eot-reference-stage" role="img" aria-label="Empire of Trade"><div class="eot-reference-art"><img class="eot-reference-image" id="eotSplashArtwork" src="./assets/splash-refined-v260.png" width="853" height="1844" alt="" loading="eager" fetchpriority="high"><div class="eot-splash-backup" aria-hidden="true"><img src="./assets/logo-v221-512.png" width="512" height="512" alt=""><strong>EMPIRE OF TRADE</strong></div><div class="eot-startup-track" aria-hidden="true"><i id="eotLoadingFill"></i></div></div><div class="eot-sr-only" role="status"><span id="eotSplashPhase">Yükleniyor…</span><span id="eotSplashPercent">%0</span></div></div>`;
    document.body.appendChild(el);
    const artwork=el.querySelector?.('#eotSplashArtwork');
    const artPlane=el.querySelector?.('.eot-reference-art');
    if(artwork&&artPlane){
      const reveal=()=>{if(artwork.naturalWidth>0)artPlane.classList.add('eot-art-loaded')};
      artwork.addEventListener('load',reveal,{once:true});
      // Cached resources may finish loading before the event listener exists.
      if(artwork.complete)reveal();
    }
    fitViewport();
  }

  // Installed iOS apps can report visualViewport.height without the bottom
  // safe area (WebKit #254868). In standalone, 100vh is the full cover canvas.
  // Ordinary Safari still needs VisualViewport to follow its toolbar/keyboard.
  function fitViewport(){
    if(finishing||removed)return;
    const el=document.getElementById('eotStartupSplash');
    if(!el)return;
    const standalone=!!(window.navigator&&window.navigator.standalone)||
      !!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||
      !!(window.matchMedia&&window.matchMedia('(display-mode: fullscreen)').matches);
    const viewport=window.visualViewport;
    let width,height;
    if(standalone){
      el.style.left='0px';el.style.top='0px';
      el.style.width='100vw';el.style.height='100vh';
      el.style.right='auto';el.style.bottom='auto';
      const box=el.getBoundingClientRect();
      width=box.width;height=box.height;
    }else{
      width=viewport?viewport.width:window.innerWidth;
      height=viewport?viewport.height:window.innerHeight;
      if(!(width>0&&height>0))return;
      el.style.left=(viewport?viewport.offsetLeft:0)+'px';
      el.style.top=(viewport?viewport.offsetTop:0)+'px';
      el.style.width=width+'px';el.style.height=height+'px';
      el.style.right='auto';el.style.bottom='auto';
    }
    if(!(width>0&&height>0))return;
    // Portrait phones retain full bleed. Wide windows show the complete artwork
    // at a height-limited size, so the logo and loading bar cannot be cropped.
    const portrait=width/height<=.65;
    const artWidth=portrait?Math.max(width,height*853/1844):Math.min(width,height*853/1844);
    const renderedWidth=portrait?Math.ceil(artWidth):Math.floor(artWidth);
    el.style.setProperty('--eot-art-width',renderedWidth+'px');
    if(standalone){
      // iOS can clip fixed layers above the home-indicator area even when their
      // rectangles are full height. Paint the same artwork on the root canvas:
      // it extends into the safe area rather than revealing the old solid color.
      // Use identical pixel coordinates, so this is one continuous composition.
      const artHeight=renderedWidth*1844/853;
      document.documentElement.classList.add('eot-splash-surface');
      canvasStyle.textContent=`
        html.eot-splash-surface{min-height:100vh!important;background:#031531 url("./assets/splash-refined-v260.png") no-repeat ${(width-renderedWidth)/2}px ${(height-artHeight)/2}px / ${renderedWidth}px ${artHeight}px!important}
        html.eot-splash-surface body,html.eot-splash-surface body.eot-design-v1{background:transparent!important}
        html.eot-booting.eot-splash-surface,html.eot-booting.eot-splash-surface body{min-height:100vh!important;overflow:visible!important;overscroll-behavior:none!important;touch-action:none!important}
      `;
    }

  }
  window.addEventListener('resize',fitViewport);
  window.addEventListener('orientationchange',fitViewport);
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',fitViewport);
    window.visualViewport.addEventListener('scroll',fitViewport);
  }
  function stopViewportTracking(){
    window.removeEventListener('resize',fitViewport);
    window.removeEventListener('orientationchange',fitViewport);
    if(window.visualViewport){
      window.visualViewport.removeEventListener('resize',fitViewport);
      window.visualViewport.removeEventListener('scroll',fitViewport);
    }
  }

  function removeSnapshotCover(){
    const el=document.getElementById('eotStartupSnapshotCover');
    if(el)el.remove();
  }

  function paint(v){
    const display=Math.max(0,Math.min(100,Number(v)||0));
    shown=Math.max(shown,display);
    const visible=Math.max(0,Math.min(100,Math.round(shown)));
    const phase=document.getElementById('eotSplashPhase');
    if(phase)phase.textContent=visible>=100?'Yüklendi':'Yükleniyor…';
    const fill=document.getElementById('eotLoadingFill');
    if(fill)fill.style.setProperty('--progress',String(shown/100));
    const pct=document.getElementById('eotSplashPercent');

    if(pct)pct.textContent='%'+visible;
  }

  function dismiss(){
    if(removed)return;
    removed=true;
    stopViewportTracking();
    document.documentElement.classList.remove('eot-booting');
    document.documentElement.classList.remove('eot-splash-surface');
    document.getElementById('eotStartupSplash')?.remove();
    style.remove();
    canvasStyle.remove();
  }

  function finish(){
    if(removed||finishing)return;
    finishing=true;
    // Cleanup must not depend on a Safari paint or transition event.
    setTimeout(dismiss,420);
    paint(100);
    const el=document.getElementById('eotStartupSplash');
    if(el){
      const box=el.getBoundingClientRect();
      el.style.width=box.width+'px';el.style.height=box.height+'px';
      el.style.minHeight='0';el.style.right='auto';el.style.bottom='auto';
      el.style.pointerEvents='none';el.setAttribute('aria-hidden','true');
      el.classList.add('eot-splash-out');
    }
    document.documentElement.classList.remove('eot-booting');
  }

  function recover(){
    dismiss();
    if(window.__EOT_NATIVE_READY__||document.getElementById('eotRetry'))return;
    const panel=document.createElement('div');
    panel.id='eotRetry';
    panel.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#041634;color:white;display:grid;place-content:center;text-align:center;padding:24px;font:16px system-ui';
    panel.innerHTML='<strong>Empire of Trade</strong><p>Yükleme tamamlanamadı. Bağlantını kontrol edip tekrar dene.</p><button type="button" style="padding:14px;border-radius:12px;background:#ffda79;color:#041634;font:bold 16px system-ui">Tekrar dene</button>';
    panel.querySelector('button').onclick=()=>location.reload();
    document.body.appendChild(panel);
  }

  // Wait for both the minimum display time and game readiness, in either order.
  const duration=2100;
  const started=performance.now();
  let elapsed=false;
  setTimeout(()=>{
    elapsed=true;
    if(ready)finish();
  },duration);

  function tick(){
    if(removed||finishing)return;
    const fraction=Math.min(1,(performance.now()-started)/duration);
    const limit=ready?100:94;
    paint(Math.min(limit,Math.max(target,8+(limit-8)*fraction)));
    if(!elapsed)requestAnimationFrame(tick);
  }

  window.EOTStartupSplash={
    progress(v){target=Math.max(target,Math.min(96,Math.round(Number(v)||0)))},
    ready(){document.getElementById('eotRetry')?.remove();ready=true;if(elapsed)finish()},
    recover,
    failOpen(){ready=true;target=100;finish()}
  };

  if(document.body) mount();
  else document.addEventListener('DOMContentLoaded',mount,{once:true});
  requestAnimationFrame(tick);

  // Returning to the game must not create or retain a second branded loader.
  // Clean up any legacy cover restored with a page snapshot, including bfcache.
  window.addEventListener('pageshow',removeSnapshotCover);
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')removeSnapshotCover();
  });

  // Herhangi bir beklenmeyen hata oyunu sonsuza kadar kapatmasın.
  const deadline=Date.now()+12000;
  function checkLaunch(){
    if(window.__EOT_NATIVE_READY__||ready){if(elapsed)finish()}
    else if(Date.now()>=deadline)recover();
  }
  setTimeout(checkLaunch,12050);
  window.addEventListener('pageshow',checkLaunch);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkLaunch()});
})();