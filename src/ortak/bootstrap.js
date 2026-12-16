/* EOT_PART bootstrap.js-core-0 */
(async function(){
  window.__EOT_NATIVE_READY__=false;
  const root=document.getElementById('app-root');
  const APP_VERSION='298';
  let versionCheckRunning=false;
  // A forced refresh is only needed once. Do not bypass the shell on later launches.
  const launchURL=new URL(location.href);
  if(launchURL.searchParams.get('v')===APP_VERSION && launchURL.searchParams.has('_fresh')){
    launchURL.searchParams.delete('_fresh');
    history.replaceState(history.state,'',launchURL.toString());
  }

  
/* EOT_END */
/* EOT_PART bootstrap.js-core-1 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-2 */


  window.addEventListener('pageshow',()=>checkRemoteVersion());
  window.addEventListener('focus',()=>checkRemoteVersion());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkRemoteVersion()});
  setInterval(checkRemoteVersion,30000);

  if('serviceWorker' in navigator){
    /* Yeni Service Worker devreye girdiğinde sayfayı zorla tekrar yükleme.
       Böylece eski splash -> yeni splash şeklinde çift açılış oluşmaz. */
    navigator.serviceWorker.addEventListener('controllerchange',()=>{});
    window.addEventListener('load',async()=>{
      try{
        const reg=await navigator.serviceWorker.register('./sw.js?v='+APP_VERSION+'-ios2',{scope:'./',updateViaCache:'none'});
        await reg.update();
        if(reg.waiting) reg.waiting.postMessage({type:'SKIP_WAITING'});
        reg.addEventListener('updatefound',()=>{
          const worker=reg.installing;
          if(!worker) return;
          worker.addEventListener('statechange',()=>{
            if(worker.state==='installed' && navigator.serviceWorker.controller){
              worker.postMessage({type:'SKIP_WAITING'});
            }
          });
        });
      }catch(err){console.warn('Service worker kaydı başarısız:',err)}
    });
  }

  
/* EOT_END */
/* EOT_PART bootstrap.js-core-3 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-4 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-5 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-6 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-7 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-core-8 */


  
/* EOT_END */
/* EOT_PART bootstrap.js-tail */


  try{
    void checkRemoteVersion();
    const files=['content-1.html','content-2.html','content-3.html','content-4.html','content-5.html','content-6.html'];
    async function readPart(file){
      for(let attempt=0;attempt<2;attempt++){
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),5000);
        try{
          const res=await fetch(file+'?v='+APP_VERSION+'&_='+Date.now(),{cache:'no-store',signal:controller.signal});
          if(!res.ok)throw new Error(file+' '+res.status);
          const html=await res.text();
          if(!html.trim())throw new Error(file+' empty');
          return html;
        }catch(err){if(attempt)throw err}
        finally{clearTimeout(timer)}
      }
    }
    const parts=await Promise.all(files.map(readPart));
    root.innerHTML=parts.join('');
    applyBranding();
    buildDemoUI();
    // Fetch concurrently; ordered classic scripts preserve game dependencies.
    const scripts=['app.js','loan-management.js','credit-score-sync.js','transaction-history-fix.js',
      'deposit-ui.js','v167.js','realtime-finance.js','state-integrity.js','company-list-fix.js',
      'demo-balance-grant.js','v169.js','construction-fixes.js','investment-fixes.js'];
    await Promise.all(scripts.map(src=>new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.async=false;
      script.src=src+'?v='+APP_VERSION;
      script.onerror=()=>reject(new Error(src+' yüklenemedi'));
      script.onload=()=>{
        if(src==='app.js'){
          if(typeof render!=='function'){reject(new Error('Oyun başlatılamadı'));return}
          try{window.EOTCompanyOnboarding?.refresh()}catch(err){console.warn(err)}
        }
        resolve();
      };
      document.body.appendChild(script);
    })));
    try{
      applyBranding();buildDemoUI();syncDemo();restoreOriginalBottomNav();
      render();
      if(typeof renderFinanceExtras==='function')renderFinanceExtras();
      if(typeof renderGameExtras==='function')renderGameExtras();
    }catch(err){console.warn(err)}
    window.__EOT_NATIVE_READY__=true;
    window.EOTStartupSplash?.ready();
  }catch(err){
    console.error(err);
    if(window.EOTStartupSplash?.recover){window.EOTStartupSplash.recover();return}
    root.innerHTML='<main style="padding:24px;color:white;font-family:Arial"><h2>Empire of Trade yüklenemedi</h2><p>Bağlantını kontrol edip sayfayı yenile.</p></main>';
  }
})();
/* EOT_END */
