'use strict';

// A portrait and its name always come from the same approved slide.
function createGallery({allCards, allBios, state, stage, directory, reduceMotion,
                        prepare, settle, animateProfile, reset, finishSlide, routeTeacher, announcement}) {
  const sheet = document.getElementById('gallery');
  const deck = document.getElementById('presentation');
  const back = document.getElementById('gallery-back');
  const tools = document.getElementById('gallery-tools');
  const galleryTitle = document.title;
  const sharedControls = ['.music-player', '#fullscreen'].map(selector => {
    const control = deck.querySelector(selector);
    const slot = document.createComment('profile control');
    control.before(slot);
    return {control, slot};
  });
  const keys = new Map();
  const view = () => document.body.dataset.view;
  const active = () => keys.get(state.award + '-' + state.index);
  const curve = 'cubic-bezier(.32,.02,.18,1)';
  const profileEffects = new Set();
  const transfers = new Set();
  let pending = false, startTile = null;
  const home = location.pathname + location.search;
  const fragment = tile => '#teacher-' + tile.dataset.award + '-' + tile.dataset.index;
  function historyWrite(action, value, url) {
    // file:// readers sometimes disallow history changes. On-page buttons still work.
    try { history[action](value,'',url); } catch {}
  }
  function sync() {
    if (!active() || pending) return;
    if (location.hash !== fragment(active())) historyWrite('replaceState',history.state,fragment(active()));
  }
  function showTools(onHome) {
    for (const {control, slot} of sharedControls) {
      if (onHome) tools.append(control); else slot.after(control);
    }
  }
  const replay=document.getElementById('gallery-replay');
  const toggle=document.getElementById('gallery-motion');
  const mast=sheet.querySelector('.gallery-mast');
  const currents=createGalleryCurrents(sheet, mast, reduceMotion);
  const homeInk=window.createGalleryInk?.(mast.querySelector('#gallery-title'), reduceMotion);
  let moving=!reduceMotion.matches;
  let pointerFrame=0, focusedFrame=null;

  // Start the entrance and the rolling wave on one CSS timeline. The buttons
  // stay fixed in the grid so a moving portrait is always easy to click.
  function runGallery(opening=false) {
    currents?.(moving,opening);
    if (opening && moving) homeInk?.play();
    else homeInk?.finish();
    const label=moving?'暂停动效':'继续动效';
    toggle.setAttribute('aria-label',label);
    toggle.title=label;
    toggle.querySelector('span').textContent=label;
    sheet.classList.remove('on-air','gallery-intro');
    if (!moving) { resetAim(); return; }
    if (opening) {
      sheet.scrollTop=0;
      for (const tile of keys.values()) tile.classList.remove('greeted');
      void sheet.offsetWidth;
      sheet.classList.add('gallery-intro');
    }
    sheet.classList.add('on-air');
  }
  function resetAim() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame=0;
    if (focusedFrame) {
      focusedFrame.style.removeProperty('--rx');
      focusedFrame.style.removeProperty('--ry');
      focusedFrame=null;
    }
    mast.style.removeProperty('--sky-x');
    mast.style.removeProperty('--sky-y');
  }
  function followPointer(event) {
    if (event.pointerType!=='mouse' || !moving || view()!=='gallery') return;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    const {clientX:x,clientY:y,target}=event;
    pointerFrame=requestAnimationFrame(()=>{
      pointerFrame=0;
      const button=target.closest('.gallery-person');
      if (button!==focusedFrame) {
        if (focusedFrame) {
          focusedFrame.style.removeProperty('--rx');
          focusedFrame.style.removeProperty('--ry');
        }
        focusedFrame=button;
      }
      if (button) {
        const r=button.getBoundingClientRect();
        button.style.setProperty('--rx',((.5-(y-r.top)/r.height)*11).toFixed(1)+'deg');
        button.style.setProperty('--ry',(((x-r.left)/r.width-.5)*14).toFixed(1)+'deg');
      }
      mast.style.setProperty('--sky-x',((x/innerWidth-.5)*16).toFixed(2)+'px');
      mast.style.setProperty('--sky-y',((y/innerHeight-.5)*10).toFixed(2)+'px');
    });
  }
  function bindMotion() {
    replay.addEventListener('click',()=>{moving=!reduceMotion.matches;runGallery(true);});
    toggle.addEventListener('click',()=>{moving=!moving&&!reduceMotion.matches;runGallery();});
    sheet.addEventListener('pointermove',followPointer,{passive:true});
    sheet.addEventListener('pointerleave',resetAim);
    window.addEventListener('blur',resetAim);
    reduceMotion.addEventListener('change',()=>{
      moving=!reduceMotion.matches;
      runGallery();
    });
    runGallery(true);
  }

  function buildTiles() {
    const grids = new Map([...sheet.querySelectorAll('.gallery-grid')].map(grid => [grid.dataset.group,grid]));
    const bios = new Map(allBios.map(bio=>[bio.dataset.name,bio]));
    for (const card of allCards) {
      const {award,name,card:index} = card.dataset;
      const school = bios.get(name).querySelector('.teacher-school').textContent;
      const tile = document.createElement('button');
      tile.className = 'gallery-person';
      tile.type = 'button';
      Object.assign(tile.dataset,{award,name,index,school});
      tile.setAttribute('aria-label', name+'，'+school+'，查看教学名片');
      const columns = award === 'distinguished' ? 4 : 5;
      const col=+index%columns, row=Math.floor(+index/columns);
      const left=award==='distinguished';
      const delay=left ? 340+col*130+row*185 : 530+col*145+row*175;
      const pass=left ? col*365+row*470 : 1740+col*440+row*540;
      tile.style.setProperty('--entrance',delay+'ms');
      tile.style.setProperty('--pass',pass+'ms');
      tile.style.setProperty('--lean',(left?1:-1)*(16+col*2)+'deg');
      const frame = document.createElement('span');
      frame.className = 'gallery-frame';
      const picture = document.createElement('span');
      picture.className = 'gallery-picture';
      const photo = card.querySelector('img');
      const img = new Image(800,1000);
      img.alt = ''; img.draggable = false; img.decoding = 'async';
      if (photo.style.objectPosition) img.style.objectPosition = photo.style.objectPosition;
      img.src = photo.src;
      if (photo.dataset.fullSrc) {
        const sharp = new Image();
        sharp.fetchPriority = +index < columns ? 'auto' : 'low';
        sharp.src = photo.dataset.fullSrc;
        sharp.decode().then(() => {
          img.src = sharp.src;
          // Keep a decoded portrait available when the connection drops after opening the gallery.
          if (photo.dataset.photoReady !== 'true') {
            photo.src = sharp.src;
            photo.dataset.photoReady = 'true';
          }
        }).catch(() => { /* Keep the embedded preview and the profile's regular retry path. */ });
      }
      const label = document.createElement('span');
      label.textContent = name;
      label.className = 'gallery-name';
      const caption = document.createElement('span');
      caption.className = 'gallery-school' + (school.length > 8 ? ' long' : '');
      caption.setAttribute('aria-hidden','true');
      caption.textContent = school;
      picture.append(img,caption);
      const layer = document.createElement('span');
      layer.className = 'gallery-layer';
      layer.append(picture);
      frame.append(layer);
      tile.append(frame,label);
      grids.get(award).append(tile);
      keys.set(award+'-'+index,tile);
      tile.addEventListener('pointerenter',()=>tile.classList.add('greeted'),{passive:true});
      tile.addEventListener('click',()=>openTile(tile));
    }
  }

  function effect(set,el,frames,options) {
    const a = el.animate(frames,{fill:'both',easing:curve,...options});
    set.add(a);
    return a;
  }
  function clearEffects(set) {
    for (const a of set) a.cancel();
    set.clear();
  }
  function finishTransfer() {
    for (const a of transfers) a.finish();
  }
  // The outer frame changes its aspect ratio. Counter-scale the image inside it so
  // the face retains its proportions from the small tile all the way to the deck.
  function flight(tile,card,reverse,duration,sourceRect) {
    const from = tile.querySelector('.gallery-picture');
    const small = sourceRect || from.getBoundingClientRect();
    const large = card.getBoundingClientRect();
    if (!small.width || !large.width) return null;
    const clone = document.createElement('div');
    clone.className = 'gallery-flight';
    clone.setAttribute('aria-hidden','true');
    const photo = card.querySelector('img');
    const source = from.querySelector('img');
    const img = (photo.naturalWidth >= source.naturalWidth ? photo : source).cloneNode();
    img.removeAttribute('style'); img.className = '';
    const ratio = 1.25;
    const photoTop = parseFloat(photo.style.objectPosition.split(' ')[1]) / 100;
    const dx=small.left-large.left, dy=small.top-large.top;
    const lift=Math.min(42,innerHeight*.05,Math.hypot(dx,dy)*.105);
    Object.assign(clone.style,{left:large.left+'px',top:large.top+'px',width:large.width+'px',height:large.height+'px'});
    clone.append(img);
    document.body.append(clone);
    const outer=[], inner=[];
    for (let j=0;j<=24;j++) {
      const t = reverse ? 1-j/24 : j/24;
      const width=small.width*(1-t)+large.width*t, height=small.height*(1-t)+large.height*t;
      const sx=width/large.width, sy=height/large.height;
      const contentWidth = Math.max(width,height/ratio);
      const offsetX=(width-contentWidth)*.5/sx;
      const offsetY=(height-contentWidth*ratio)*(Number.isFinite(photoTop) ? photoTop : .14+.1*t)/sy;
      const radius=12*(1-t)+(innerWidth<=760?22:36)*t;
      const arc=4*t*(1-t);
      outer.push({transform:'translate3d('+dx*(1-t)+'px,'+(dy*(1-t)-arc*lift)+'px,0) scale('+sx+','+sy+')',
        borderRadius:radius/sx+'px / '+radius/sy+'px'});
      inner.push({transform:'translate3d('+offsetX+'px,'+offsetY+'px,0) scale('+(contentWidth/width)+','+(contentWidth*ratio/height)+')'});
    }
    effect(transfers,clone,outer,{duration});
    effect(transfers,img,inner,{duration});
    if (!reverse) clone.classList.add('towards-profile');
    return clone;
  }
  async function flip(tile,card,reverse,sourceRect) {
    if (!moving || document.hidden || !tile || !card) return;
    const duration=reverse ? 850 : 1120;
    const ghost=flight(tile,card,reverse,duration,sourceRect);
    if (!ghost) return;
    const previous=reverse?deck:sheet, next=reverse?sheet:deck;
    tile.classList.add('travelling'); card.classList.add('travelling');
    const spread=sheet.querySelector('.gallery-spread');
    const recede=[{transform:'scale(1)'},{transform:'scale(.956)'}];
    effect(transfers,spread,reverse?recede.reverse():recede,{duration:duration*(reverse ? .91 : .56),delay:reverse?duration*.09:0});
    effect(transfers,previous,[{opacity:1},{opacity:0}],{duration:duration*.57,easing:'ease-in-out'});
    effect(transfers,next,[{opacity:0},{opacity:1}],{duration:duration*.65,delay:duration*.31,easing:'ease-out'});
    try {
      await Promise.allSettled([...transfers].map(a=>a.finished));
    } finally {
      clearEffects(transfers);
      tile.classList.remove('travelling');card.classList.remove('travelling');
      ghost.remove();
    }
  }
  function revealProfile() {
    if (!moving) return;
    const animate=(el,frames,options)=>{
      const animation=effect(profileEffects,el,frames,{...options,fill:'backwards'});
      const forget=()=>profileEffects.delete(animation);
      animation.finished.then(forget,forget);
    };
    animateProfile(animate);
    deck.querySelectorAll('.portrait-card:not([hidden]):is([data-slot="-1"],[data-slot="1"])').forEach(el=>{
      animate(el,[{opacity:0},{opacity:.9}],{duration:570,delay:600});
    });
  }
  async function openTile(tile,fromHistory=false) {
    if (view()!=='gallery' || !tile) return;
    startTile=tile;
    const sourceRect=tile.querySelector('.gallery-picture').getBoundingClientRect();
    resetAim();
    sheet.inert=true;
    if (!fromHistory) historyWrite('pushState',{fromGallery:true},fragment(tile));
    currents?.(false);
    document.body.dataset.view='opening';
    showTools(false);
    state.busy=true;
    stage.setAttribute('aria-busy','true');
    const {card,bio}=prepare(tile.dataset.award, Number(tile.dataset.index));
    revealProfile();
    await flip(tile,card,false,sourceRect);
    homeInk?.finish();
    sheet.classList.remove('gallery-intro','on-air');
    deck.inert=false;
    state.busy=false;
    stage.setAttribute('aria-busy','false');
    document.body.dataset.view='profile';
    settle();
    back.focus({preventScroll:true});
    announcement.textContent=bio.dataset.name+'，'+tile.dataset.school;
    if (pending) pendingBack();
  }
  async function returnHome() {
    if (view()==='closing'||view()==='gallery') return;
    if (view()==='opening'||state.busy) {
      pending=true;
      state.pendingAward=state.pendingTeacher=null;
      finishTransfer(); finishSlide();
      return;
    }
    pending=false;
    if (directory.open) directory.close();
    reset();
    clearEffects(profileEffects);
    document.body.dataset.view='closing';
    deck.inert=true;
    const tile=active() || startTile;
    const card=deck.querySelector('.portrait-card:not([hidden])[data-slot="0"]');
    if (tile) {
      const r=tile.getBoundingClientRect();
      if (tile!==startTile && (r.top<0 || r.bottom>innerHeight)) tile.scrollIntoView({block:'center',behavior:'instant'});
    }
    showTools(true);
    await flip(tile,card,true);
    document.title=galleryTitle;
    document.body.dataset.view='gallery';
    runGallery();
    sheet.inert=false;
    if (tile) {
      tile.classList.add('returning');
      tile.focus({preventScroll:true});
      setTimeout(()=>tile.classList.remove('returning'),1450);
    }
    announcement.textContent='已返回候选人群像';
  }
  function pendingBack() {
    if (!pending) return false;
    returnHome();return true;
  }
  function goBack() {
    if (view()==='gallery'||view()==='closing')return;
    if (history.state?.fromGallery) history.back();
    else { historyWrite('replaceState',null,home);returnHome(); }
  }
  function fromAddress() {
    const tile=keys.get(location.hash.replace(/^#teacher-/,''));
    if (!tile) {
      returnHome();
      return;
    }
    if (view()==='gallery') {
      openTile(tile,true);
      return;
    }
    // Browser history and manual hash edits can arrive while the profile deck is open.
    if (view()==='profile' && active() !== tile) {
      routeTeacher?.(tile.dataset.award, Number(tile.dataset.index));
    }
  }
  function init() {
    buildTiles();
    showTools(true);
    back.addEventListener('click',goBack);
    window.addEventListener('popstate',fromAddress);
    window.addEventListener('keydown',event=>{
      if (event.key==='Escape' && !event.defaultPrevented && !directory.open && !document.fullscreenElement) goBack();
    });
    window.addEventListener('resize',finishTransfer,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)finishTransfer();});
    reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches){finishTransfer();clearEffects(profileEffects);}});
    for (const id of ['#prev','#next','#autoplay','#directory-toggle','.award-switcher','.teacher-filmstrip','.slide-nav']) {
      deck.querySelector(id).addEventListener('click',()=>clearEffects(profileEffects),true);
    }
    bindMotion();
    fromAddress();
  }
  return {init,sync,pendingBack,get motionEnabled() { return moving; }};
}
window.createGallery = createGallery;

// Small, transparent canvases keep the moving linework clear of the cards.
// Positions are relative to each strip, so the drawing adapts to the mast
// and the footer without measuring portrait positions.
function createGalleryCurrents(sheet, mast, reduceMotion) {
  const wash=sheet.querySelector('.gallery-wash');
  const coda=sheet.querySelector('.gallery-coda');
  const parents={west:wash,east:wash,river:mast,coda};
  const layers=Object.entries(parents).map(([place,parent])=>{
    const canvas=document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    canvas.className='gallery-current current-'+place;
    const context=canvas.getContext('2d');
    return {place, parent, canvas, context, river:place==='river'||place==='coda', w:0, h:0};
  });
  if (!layers.every(l=>l.parent && l.context) || !window.ResizeObserver) return;
  for (const l of layers) l.parent.append(l.canvas);

  const {sin,cos,PI}=Math;
  const tau=2*PI;
  // A cubic and its neighbours form a fan of fine blue lines. Changing
  // the two inner control points independently folds them over each other.
  function line(ctx,p) {
    ctx.beginPath();
    ctx.moveTo(p[0],p[1]);
    ctx.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]);
  }
  function point(p,t) {
    const s=1-t, a=s*s*s, b=3*s*s*t, c=3*t*t*s, d=t*t*t;
    return [a*p[0]+b*p[2]+c*p[4]+d*p[6],a*p[1]+b*p[3]+c*p[5]+d*p[7]];
  }
  function gradient(ctx,x0,y0,x1,y1,colors) {
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    for(const [stop,color] of colors) g.addColorStop(stop,color);
    return g;
  }
  function ribbon(c,from,to,steps,ink,tint,weight) {
    c.beginPath();
    c.moveTo(from[0],from[1]);
    c.bezierCurveTo(...from.slice(2));
    c.lineTo(to[6],to[7]);
    c.bezierCurveTo(to[4],to[5],to[2],to[3],to[0],to[1]);
    c.closePath();
    c.fillStyle=tint;
    c.fill();
    c.strokeStyle=ink;
    for (let i=0;i<=steps;i++) {
      const f=i/steps;
      const p=from.map((x,k)=>x+(to[k]-x)*f);
      line(c,p);
      c.lineWidth=weight*(i===0 || i===steps ? 1.16 : .64);
      c.globalAlpha=i===0 || i===steps ? .84 : .31+.22*cos(PI*f);
      c.stroke();
    }
    c.globalAlpha=1;
  }
  // A tapered bright section and a tiny flaring tip travel on the same
  // curve. The tip never jumps visibly between the ends of the line.
  function glint(c,p,t,gold,scale) {
    if (t<=0 || t>=1) return;
    const [x,y]=point(p,t), start=Math.max(0,t-.21);
    const [ax,ay]=point(p,start);
    const [bx,by]=point(p,t+.002);
    const color=gold?'236,162,49':'70,155,234';
    c.globalAlpha=Math.min(1,t*9,(1-t)*8);
    c.strokeStyle=gradient(c,ax,ay,x,y,[[0,'rgba('+color+',0)'],[.72,'rgba('+color+',.9)'],[1,'#fffdf2']]);
    c.lineWidth=2.2*scale;
    c.beginPath(); c.moveTo(ax,ay);
    for (let i=1;i<=22;i++) c.lineTo(...point(p,start+(t-start)*i/22));
    c.stroke();
    c.save();
    c.translate(x,y); c.rotate(Math.atan2(by-y,bx-x)); c.scale(scale,scale);
    const halo=c.createRadialGradient(0,0,0,0,0,21);
    halo.addColorStop(0,'rgba(255,255,255,1)');
    halo.addColorStop(.19,'rgba('+color+',.65)');
    halo.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=halo;
    c.fillRect(-21,-21,42,42);
    c.fillStyle='#fffef4';
    c.beginPath();
    c.moveTo(-16,0);
    c.quadraticCurveTo(-1.5,-1,0,-7);
    c.quadraticCurveTo(1.5,-1,13,0);
    c.quadraticCurveTo(1.5,1,0,7);
    c.quadraticCurveTo(-1.5,1,-16,0);
    c.fill();
    c.restore(); c.globalAlpha=1;
  }

  function draw(l,t){
    const {context:c,w,h,river}=l;
    if (!w || !h) return;
    c.clearRect(0,0,w,h);
    const scale=Math.max(.68,Math.min(1.25,w/640,river?h/47:1.25));
    const phase=t*tau/7.8+(l.place==='east'?2.25:0);
    const a=sin(phase), b=cos(phase), d=sin(phase*.5);
    const path=(x0,y0,x1,y1,x2,y2,x3,y3)=>[w*x0,h*y0,w*x1,h*y1,w*x2,h*y2,w*x3,h*y3];
    let far,back,near,front,thread,light;
    if (l.place==='coda') {
      // Carry the hairline after the replay controls into two crossing waves.
      far=path(0,.50,.32,.46+.23*b,.66,-.16+.26*a,1.04,.66-.18*b);
      back=path(0,.50,.32,.42-.12*a,.64,1.27+.19*b,1.04,.37+.08*a);
      near=path(0,.50,.26,.96+.21*b,.65,.07-.22*b,1.04,.56-.1*a);
      front=path(0,.50,.42,.18+.18*a,.70,.94-.28*a,1.04,.42+.11*d);
      thread=path(0,.50,.34,.11-.17*b,.62,1.09+.21*b,1.04,.30+.12*a);
      light=(t+1.4)%7.8/5.9;
    } else if (river) {
      far=path(-.06,.12+.11*a,.26,1.17+.20*b,.62,.74+.28*a,1.04,.12-.10*b);
      back=path(-.06,.36+.13*b,.32,.86+.15*a,.58,1.13-.22*b,1.04,.20+.1*a);
      near=path(-.06,.94-.14*b,.26,-.11+.32*a,.67,1.21-.29*b,1.04,.2+.06*b);
      front=path(-.06,.91+.14*a,.30,.38-.22*b,.64,.79+.25*a,1.04,.24-.1*a);
      thread=path(-.06,.52+.18*b,.33,1.29-.18*a,.58,.07-.13*b,1.04,.53+.06*d);
      light=(t+6.55)%7.8/3.84;
    } else {
      far=path(-.105,-.12,.255+.07*a,.53-.08*b,-.52+.055*b,1.12+.065*a,1.07,.99);
      back=path(-.12,.1,.18+.055*b,.54+.13*a,-.30+.08*a,1.075-.07*b,1.06,1.055);
      near=path(-.12,.2,.28-.06*b,.82+.08*a,-.34+.06*d,.92+.06*b,1.08,1.08);
      front=path(-.13,.08,.05+.06*a,.95-.11*b,-.13+.08*b,1.015+.07*d,1.08,1.015);
      thread=path(-.12,.045,.245+.052*b,.7+.07*a,-.41+.063*a,1.10-.043*b,1.09,1.03);
      light=(t+(l.place==='east'?3.85:1.6))%7.8/6.9;
    }
    ribbon(c,far,back,river?8:14,l.blue,l.wash,scale);
    ribbon(c,near,front,river?6:10,l.teal,l.mist,scale);
    line(c,thread); c.strokeStyle=l.gold; c.lineWidth=scale*1.45; c.stroke();
    glint(c,thread,light,true,scale);
    glint(c,far,((t+(l.place==='coda'?4.3:river?1.9:l.place==='east'?1.1:5.1))%7.8)/6.2,false,scale*.78);
  }

  let id=0, elapsed=0, previous=0, running=false;
  function size(l,width,height){
    if (!width || !height) { l.w=l.h=0; return; }
    const c=l.context, w=width, h=height;
    const ratio=Math.min(devicePixelRatio||1,l.river?2:1.5);
    l.canvas.width=Math.round(w*ratio); l.canvas.height=Math.round(h*ratio);
    c.setTransform(l.canvas.width/w,0,0,l.canvas.height/h,0,0);
    l.w=w; l.h=h;
    const ramp=stops=>gradient(c,0,0,w,l.river?0:h,stops);
    l.blue=ramp([[0,'#448de424'],[.23,'#427ed486'],[.7,'#568feeb0'],[1,'#437be23b']]);
    l.teal=ramp([[0,'#64c0e930'],[.3,'#649eee88'],[.75,'#4d9ddadb'],[1,'#76b8ee23']]);
    l.wash=ramp([[0,'#508cca02'],[.48,'#70a8ed39'],[1,'#5e9ad610']]);
    l.mist=ramp([[0,'#6aa9ff05'],[.42,'#6cb2f435'],[1,'#82c8ee1a']]);
    l.gold=ramp([[0,'#deb46925'],[.3,'#db9b42e3'],[.72,'#efb956'],[1,'#c9883140']]);
    draw(l,elapsed);
  }
  const observer=new ResizeObserver(entries=>{
    for(const entry of entries){
      const l=layers.find(layer=>layer.canvas===entry.target);
      size(l,entry.contentRect.width,entry.contentRect.height);
    }
  });
  for(const l of layers) observer.observe(l.canvas);
  sheet.classList.add('currents-ready');
  function tick(now){
    if (!previous || now-previous>=1000/30-1.5) {
      if(previous) elapsed+=(now-previous)/1000;
      previous=now;
      for (const l of layers) draw(l,elapsed);
    }
    id=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(id);
    previous=0;
    if(running && !document.hidden && !reduceMotion.matches && document.body.dataset.view==='gallery')
      id=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',sync);
  return (on,replay=false)=>{
    running=on;
    if (replay) elapsed=0;
    sync();
  };
}
