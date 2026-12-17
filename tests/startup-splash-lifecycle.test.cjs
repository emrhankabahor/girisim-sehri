const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../startup-splash.js'),'utf8');
function setup(viewport,options={}){
 const elements=new Map(),classes=new Set(),timers=[],frames=[];
 function target(){const events={};return {addEventListener(n,f){(events[n]??=[]).push(f)},removeEventListener(n,f){events[n]=(events[n]||[]).filter(x=>x!==f)},emit(n){for(const f of events[n]||[])f()}}}
 const window=Object.assign(target(),{navigator:{standalone:!!options.iosStandalone},matchMedia:()=>({matches:!!options.displayStandalone}),innerWidth:390,innerHeight:664,visualViewport:viewport?Object.assign(target(),viewport):undefined}),document=Object.assign(target(),{visibilityState:'visible',head:{appendChild(e){elements.set(e.id,e)}},body:{appendChild(e){elements.set(e.id,e)}},documentElement:{classList:{add(n){classes.add(n)},remove(n){classes.delete(n)}}},getElementById:id=>elements.get(id),createElement(){return {getBoundingClientRect(){const canvas=options.canvas||{width:414,height:896};return {width:this.style.width?.endsWith('px')?parseFloat(this.style.width):canvas.width,height:this.style.height?.endsWith('px')?parseFloat(this.style.height):canvas.height}},setAttribute(){},querySelectorAll(){return []},style:{setProperty(n,v){this[n]=v}},classList:{add(){}},remove(){elements.delete(this.id)}}}});
 vm.runInNewContext(source,{window,document,location:{search:''},URLSearchParams,performance:{now:()=>1},requestAnimationFrame(f){frames.push(f)},setTimeout(f){timers.push(f)}});
 return {window,document,elements,classes,timers,finish(){window.EOTStartupSplash.failOpen();for(let i=0;i<20&&(timers.length||frames.length);i++){while(timers.length)timers.shift()();const batch=frames.splice(0);batch.forEach(f=>f())}}};
}
test('backgrounding does not add a second loading screen',()=>{
 const h=setup();assert(h.elements.has('eotStartupSplash'));
 h.document.visibilityState='hidden';h.document.emit('visibilitychange');h.window.emit('pagehide');
 assert.equal(h.elements.has('eotStartupSnapshotCover'),false);
});
for(const event of ['pageshow','visibilitychange'])test(event+' removes a restored legacy cover',()=>{
 const h=setup();const old=h.document.createElement('div');old.id='eotStartupSnapshotCover';h.document.body.appendChild(old);
 if(event==='pageshow')h.window.emit(event);else h.document.emit(event);
 assert.equal(h.elements.has(old.id),false);
 assert(h.elements.has('eotStartupSplash'));
});

test('splash follows iPhone visible viewport without an extra bottom safe-area strip',()=>{
 const h=setup({width:390,height:664,offsetLeft:0,offsetTop:0});
 const splash=h.elements.get('eotStartupSplash');
 assert.equal(splash.style.height,'664px');
 assert.equal(splash.style.width,'390px');
 assert.equal(splash.style.top,'0px');
 assert.equal(splash.style['--eot-art-width'],'390px');
 h.window.visualViewport.height=844;
 h.window.visualViewport.emit('resize');
 assert.equal(splash.style.height,'844px');
 assert(Number.parseInt(splash.style['--eot-art-width'])>=844*853/1844);
 h.window.visualViewport.offsetTop=12;
 h.window.visualViewport.emit('scroll');
 assert.equal(splash.style.top,'12px');
 h.window.EOTStartupSplash.failOpen();
 h.window.visualViewport.height=600;
 h.window.visualViewport.emit('resize');
 assert.equal(splash.style.height,'844px');
});
test('splash uses window dimensions when VisualViewport is unavailable',()=>{
 const h=setup();const splash=h.elements.get('eotStartupSplash');
 assert.equal(splash.style.height,'664px');
 h.window.innerHeight=740;h.window.emit('resize');
 assert.equal(splash.style.height,'740px');
});

test('desktop and landscape fit the entire artwork inside the visible height',()=>{
 const h=setup({width:1440,height:900,offsetLeft:0,offsetTop:0});
 const splash=h.elements.get('eotStartupSplash');
 const artWidth=Number.parseInt(splash.style['--eot-art-width']);
 assert(artWidth*1844/853<=900);
 assert(artWidth<1440/2);
 h.window.visualViewport.width=844;h.window.visualViewport.height=390;
 h.window.visualViewport.emit('resize');
 assert(Number.parseInt(splash.style['--eot-art-width'])*1844/853<=390);
 h.window.visualViewport.width=390;h.window.visualViewport.height=844;
 h.window.visualViewport.emit('resize');
 assert(Number.parseInt(splash.style['--eot-art-width'])>=390);
});

for(const mode of ['iosStandalone','displayStandalone'])test(mode+' covers home-indicator area when VisualViewport excludes it',()=>{
 const canvas={width:414,height:896};
 const h=setup({width:414,height:862,offsetLeft:0,offsetTop:0},{[mode]:true,canvas});
 const splash=h.elements.get('eotStartupSplash');
 assert.equal(splash.getBoundingClientRect().height,896);
 assert.equal(splash.style.top,'0px');
 assert(Number.parseInt(splash.style['--eot-art-width'])*1844/853>=896);
 // Safari can report a nonzero offset or change its safe viewport on resume.
 h.window.visualViewport.offsetTop=34;h.window.visualViewport.height=828;
 h.window.visualViewport.emit('resize');
 assert.equal(splash.style.height,'100vh');assert.equal(splash.style.top,'0px');
 // Rotation uses the newly measured CSS canvas, not cached screen dimensions.
 canvas.width=896;canvas.height=414;h.window.emit('orientationchange');
 assert(Number.parseInt(splash.style['--eot-art-width'])*1844/853<=414);
});

test('standalone canvas paint is removed after splash fade and never reappears on resume',()=>{
 const h=setup({width:414,height:862,offsetLeft:0,offsetTop:0},{iosStandalone:true});
 assert(h.classes.has('eot-splash-surface'));
 assert(h.elements.get('eot-startup-canvas-style').textContent.includes('splash-refined-v260.png'));
 h.finish();
 assert(!h.elements.has('eotStartupSplash'));
 assert(!h.elements.has('eot-startup-canvas-style'));
 assert(!h.classes.has('eot-splash-surface'));
 assert(!h.classes.has('eot-booting'));
 h.window.emit('pageshow');h.window.emit('resize');
 assert(!h.classes.has('eot-splash-surface'));
});

test('official fallback logo is present while the large image is missing',()=>{
 const h=setup();
 const markup=h.elements.get('eotStartupSplash').innerHTML;
 assert(markup.includes('class="eot-splash-backup"'));
 assert(markup.includes('assets/logo-v221-512.png'));
 assert(markup.includes('id="eotSplashArtwork"'));
 assert(source.includes('.eot-reference-art.eot-art-loaded .eot-splash-backup{display:none}'));
 const worker=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
 assert(worker.includes("'./assets/splash-refined-v260.png'"));
});

test('ready releases the iOS cover even when animation frames are suspended',()=>{
 const h=setup(undefined,{iosStandalone:true});
 h.window.EOTStartupSplash.ready();
 while(h.timers.length)h.timers.shift()();
 assert(!h.elements.has('eotStartupSplash'));
 assert(!h.classes.has('eot-booting'));
 assert(!h.classes.has('eot-splash-surface'));
});

test('a warm launch still displays the logo until the minimum timer fires',()=>{
 const h=setup(undefined,{iosStandalone:true});
 h.window.EOTStartupSplash.ready();
 h.window.emit('pageshow');
 h.document.emit('visibilitychange');
 assert(h.classes.has('eot-booting'));
 assert(h.elements.has('eotStartupSplash'));
 h.timers.shift()();
 assert(!h.classes.has('eot-booting'));
});
test('slow loads do not wait a second time after readiness',()=>{
 const h=setup();
 h.timers.shift()();
 assert(h.classes.has('eot-booting'));
 h.window.EOTStartupSplash.ready();
 assert(!h.classes.has('eot-booting'));
});
