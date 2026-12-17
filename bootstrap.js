(async function(){
  window.__EOT_NATIVE_READY__=false;
  const root=document.getElementById('app-root');
  const APP_VERSION='299';
  let versionCheckRunning=false;
  // A forced refresh is only needed once. Do not bypass the shell on later launches.
  const launchURL=new URL(location.href);
  if(launchURL.searchParams.get('v')===APP_VERSION && launchURL.searchParams.has('_fresh')){
    launchURL.searchParams.delete('_fresh');
    history.replaceState(history.state,'',launchURL.toString());
  }

  async function forceFreshVersion(remoteVersion){
    // Keep the installed shell available during updates. The one-shot _fresh
    // request bypasses HTML cache; versioned assets already bypass old code.
    const url=new URL(location.href);
    url.searchParams.set('v',remoteVersion);
    url.searchParams.set('_fresh',Date.now().toString());
    location.replace(url.toString());
  }

  async function checkRemoteVersion(){
    if(versionCheckRunning) return;
    versionCheckRunning=true;
    try{
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),2500);
      let res;
      try{res=await fetch('./version.json?_='+Date.now(),{cache:'no-store',signal:controller.signal,headers:{'Cache-Control':'no-cache'}})}
      finally{clearTimeout(timeout)}
      if(res.ok){
        const data=await res.json();
        const remote=String(data.version||'');
        if(/^\d+$/.test(remote) && Number(remote)>Number(APP_VERSION)){
          await forceFreshVersion(remote);
          return;
        }
      }
    }catch(e){console.warn('Sürüm kontrolü yapılamadı:',e)}
    finally{versionCheckRunning=false}
  }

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

  function restoreOriginalBottomNav(){
    let style=document.getElementById('eot-nav-restore-style');
    if(!style){
      style=document.createElement('style');
      style.id='eot-nav-restore-style';
      style.textContent=`
        .eot-bottom-nav{display:none!important}
        .bottom-nav{position:fixed!important;z-index:30!important;left:50%!important;bottom:max(10px,env(safe-area-inset-bottom))!important;transform:translateX(-50%)!important;width:min(calc(100% - 24px),556px)!important;height:70px!important;padding:7px!important;display:grid!important;grid-template-columns:repeat(5,1fr)!important;gap:4px!important;border:1px solid var(--line)!important;border-radius:23px!important;background:rgba(9,20,34,.94)!important;backdrop-filter:blur(20px)!important;box-shadow:0 16px 45px rgba(0,0,0,.35)!important}
        .bottom-nav .nav-btn{position:static!important;margin:0!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;border:0!important;border-radius:16px!important;background:transparent!important;box-shadow:none!important;color:#8aa0b8!important;font-size:8.5px!important;font-weight:700!important;padding:6px 2px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:5px!important}
        .bottom-nav .nav-btn:hover,.bottom-nav .nav-btn:active{background:rgba(96,165,250,.1)!important;color:#fff!important;transform:scale(.985)!important}
        .bottom-nav .nav-ico{font-size:18px!important;color:inherit!important}
      `;
      document.head.appendChild(style);
    }
    document.querySelectorAll('.eot-bottom-nav').forEach(el=>el.remove());
  }

  function hrefFor(words,fallback='#home'){
    const keys=words.map(x=>x.toLocaleLowerCase('tr'));
    const links=[...document.querySelectorAll('a[href^="#"]')];
    const hit=links.find(a=>{
      const t=(a.textContent||'').toLocaleLowerCase('tr');
      return keys.some(k=>t.includes(k));
    });
    return hit?.getAttribute('href')||fallback;
  }

  function applyBranding(){
    document.title='Empire of Trade Demo V1.69 • Oynanabilirlik';
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      if(node.parentElement && !['SCRIPT','STYLE'].includes(node.parentElement.tagName)){
        node.nodeValue=node.nodeValue.replace(/GİRİŞİM ŞEHRİ/g,'EMPIRE OF TRADE').replace(/Girişim Şehri/g,'Empire of Trade');
      }
    });
    document.querySelectorAll('.account-brand-logo,.career-brand-mark').forEach(el=>{
      el.textContent='';
      el.style.backgroundImage="url('./assets/logo-v221-180.png')";
      el.style.backgroundSize='cover';
      el.style.backgroundPosition='center';
    });
    restoreOriginalBottomNav();
  }

  function findTextValue(label){
    const candidates=[...document.querySelectorAll('#home *')];
    const key=label.toLocaleLowerCase('tr');
    const hit=candidates.find(el=>{
      const t=(el.textContent||'').trim().toLocaleLowerCase('tr');
      return t===key || t.startsWith(key+' ');
    });
    if(!hit) return null;
    const box=hit.parentElement;
    if(!box) return null;
    const b=box.querySelector('b,strong');
    return b?.textContent?.trim()||null;
  }

  function homeDashboardVisible(){
    if(document.visibilityState==='hidden')return false;
    const hash=location.hash||'#home';
    return hash==='#home';
  }

  function syncDemo(){
    if(!homeDashboardVisible())return;
    const legacy=[...document.querySelectorAll('#home .home-money-grid b')];
    const cash=document.getElementById('eotCash');
    const worth=document.getElementById('eotWorth');
    const flow=document.getElementById('eotFlow');
    if(cash&&legacy[0]) cash.textContent=legacy[0].textContent;
    if(worth&&legacy[1]) worth.textContent=legacy[1].textContent;
    if(flow&&legacy[2]) flow.textContent=legacy[2].textContent;
    const accountState=document.getElementById('eotAccountStateText');
    if(accountState){
      try{
        const u=(typeof currentAccount==='function')?currentAccount():null;
        accountState.textContent=u&&u.id&&u.id!=='guest'?'Hesabın aktif • Kariyerin bu cihazda güvende.':'Hesap bağlı değil • Kariyer yalnızca bu cihazda kayıtlı.';
      }catch(e){accountState.textContent='Kariyer bu cihazda kayıtlı.'}
    }
    const srcLevel=document.getElementById('homeLevel');
    const level=document.getElementById('eotLevel');
    if(level&&srcLevel) level.textContent=srcLevel.textContent||'1';
    const credit=findTextValue('KREDİ PUANI');
    const reputation=findTextValue('İTİBAR');
    if(credit&&document.getElementById('eotCredit')) document.getElementById('eotCredit').textContent=credit;
    if(reputation&&document.getElementById('eotRep')) document.getElementById('eotRep').textContent=reputation;
  }

  function buildDemoUI(){
    const home=document.getElementById('home');
    const topbar=document.querySelector('.topbar');
    if(!home || home.dataset.eotExact==='1') { restoreOriginalBottomNav(); return; }
    home.dataset.eotExact='1';

    const targets={
      home:'#home',
      companies:hrefFor(['şirket','firma']),
      investments:hrefFor(['yatırım','borsa','kripto']),
      bank:hrefFor(['banka','kredi']),
      market:hrefFor(['fırsat','pazar']),
      land:hrefFor(['arsa','şehir']),
      property:hrefFor(['gayrimenkul','emlak','konut']),
      vehicle:hrefFor(['araç','galeri','otomobil']),
      construction:hrefFor(['inşaat']),
      profile:hrefFor(['profil','hesap']),
      assets:hrefFor(['varlık','portföy'],hrefFor(['şirket']))
    };

    if(topbar){
      topbar.innerHTML=`<div class="eot-app-logo"></div><div class="eot-brand"><b>EMPIRE OF TRADE</b><small>BUSINESS EMPIRE</small></div><a class="eot-top-action" href="${targets.profile}">✉️<span class="eot-badge">2</span></a>`;
    }

    [...home.children].forEach(el=>el.classList.add('eot-home-legacy'));

    const dash=document.createElement('div');
    dash.className='eot-ui-dashboard';
    dash.innerHTML=`
      <section class="eot-wallet">
        <div class="eot-wallet-card"><span><i class="eot-dot"></i>NAKİT</span><b id="eotCash">₺0</b></div>
        <div class="eot-wallet-card"><span><i class="eot-dot"></i>NET SERVET</span><b id="eotWorth">₺0</b></div>
        <div class="eot-wallet-card"><span><i class="eot-dot"></i>AYLIK AKIŞ</span><b id="eotFlow">₺0</b></div>
      </section>
      <div class="eot-account-alert"><span id="eotAccountStateText">Kariyer bu cihazda kayıtlı.</span><a href="${targets.profile}">HESAP</a></div>
      <section class="eot-profile">
        <div class="eot-profile-main"><div class="eot-avatar">👤</div><div class="eot-identity"><small>OYUNCU PROFİLİ</small><h2>Ekonomi İmparatorluğu</h2><p>CEO • Empire of Trade</p></div><div class="eot-tier"><span>SEVİYE</span><b id="eotLevel">0</b></div></div>
        <div class="eot-progress-label"><span>Kariyer ilerlemesi</span><span>18 / 100 XP</span></div><div class="eot-progress"><i></i></div>
        <div class="eot-profile-stats"><div><span>ŞİRKET DEĞERİ</span><b>₺0</b></div><div><span>KREDİ PUANI</span><b id="eotCredit">50</b></div><div><span>İTİBAR</span><b id="eotRep">50</b></div></div>
      </section>
      <div class="eot-section-head"><div><h3>İş Dünyam</h3><p>Sahip olduğun işletmeler ve varlıklar</p></div><a href="${targets.assets}">TÜMÜNÜ GÖR</a></div>
      <section class="eot-business-grid">
        <a class="eot-business" href="${targets.companies}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🏪</span><b>Mağazalar</b><small>Perakende</small></a>
        <a class="eot-business" href="${targets.companies}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🏭</span><b>Fabrikalar</b><small>Üretim</small></a>
        <a class="eot-business" href="${targets.construction}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🏗️</span><b>İnşaat</b><small>Projeler</small></a>
        <a class="eot-business" href="${targets.vehicle}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🚘</span><b>Galeri</b><small>Araç ticareti</small></a>
        <a class="eot-business" href="${targets.property}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🏢</span><b>Gayrimenkul</b><small>Mülkler</small></a>
        <a class="eot-business" href="${targets.land}"><span class="eot-count">0 ADET</span><span class="eot-biz-icon">🗺️</span><b>Arsalar</b><small>Türkiye</small></a>
      </section>
      <div class="eot-section-head"><div><h3>Hızlı İşlemler</h3><p>En çok kullanılan yönetim alanları</p></div></div>
      <section class="eot-quick-grid">
        <a class="eot-quick" href="${targets.investments}"><span class="eot-qicon">📈</span><span><b>Yatırım Merkezi</b><small>Borsa • Kripto • Altın</small></span><strong>→</strong></a>
        <a class="eot-quick" href="${targets.bank}"><span class="eot-qicon">💳</span><span><b>Banka & Kredi</b><small>Kredi • Borç • Skor</small></span><strong>→</strong></a>
        <a class="eot-quick" href="${targets.market}"><span class="eot-qicon">🛒</span><span><b>Fırsat Pazarı</b><small>Günlük fırsatlar</small></span><strong>→</strong></a>
        <a class="eot-quick" href="${targets.companies}"><span class="eot-qicon">🏛️</span><span><b>Devlet İhaleleri</b><small>Yeni iş fırsatları</small></span><strong>→</strong></a>
      </section>
      <div class="eot-section-head"><div><h3>Piyasa Özeti</h3><p>Örnek canlı piyasa görünümü</p></div><a href="${targets.investments}">DETAY</a></div>
      <section class="eot-market-card"><div class="eot-market-top"><b>Bugünün Piyasası</b><span>● PİYASA AÇIK</span></div><div class="eot-market-row"><div><b>BIST 100</b><small>Türkiye</small></div><span class="eot-price">10.842</span><span class="eot-gain">+1,24%</span></div><div class="eot-market-row"><div><b>Gram Altın</b><small>₺ / gram</small></div><span class="eot-price">₺4.281</span><span class="eot-gain">+0,48%</span></div><div class="eot-market-row"><div><b>Bitcoin</b><small>BTC / USD</small></div><span class="eot-price">$116.420</span><span class="eot-loss">-0,31%</span></div></section>`;
    home.prepend(dash);
    restoreOriginalBottomNav();
    syncDemo();
    setInterval(syncDemo,1800);
  }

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