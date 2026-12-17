'use strict';

// A portrait and its name always come from the same approved slide.
function createGallery({allCards, allBios, state, stage, directory, reduceMotion,
                        prepare, settle, animateProfile, reset, finishSlide, announcement}) {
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
  let moving=!reduceMotion.matches;
  let pointerFrame=0, focusedFrame=null;

  // Start the entrance and the rolling wave on one CSS timeline. The buttons
  // stay fixed in the grid so a moving portrait is always easy to click.
  function runGallery(opening=false) {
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
      const offsetY=(height-contentWidth*ratio)*(.14+.1*t)/sy;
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
    document.body.dataset.view='opening';
    showTools(false);
    state.busy=true;
    stage.setAttribute('aria-busy','true');
    const {card,bio}=prepare(tile.dataset.award, Number(tile.dataset.index));
    revealProfile();
    await flip(tile,card,false,sourceRect);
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
    runGallery();
    document.body.dataset.view='gallery';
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
    if (tile) {if(view()==='gallery')openTile(tile,true);}
    else returnHome();
  }
  // The brush mask is only used during the opening. Keep a normal image for
  // the resting state, reduced motion and browsers that can't animate SVG.
  function setupWordmark() {
    const ink=sheet.querySelector('.award-ink');
    const mark=ink.querySelector('.award-wordmark');
    const reveal=ink.querySelector('image');
    function failed(){ink.classList.add('ink-missing');}
    function ready(){
      if (!mark.naturalWidth) { failed(); return; }
      if (reduceMotion.matches) { ink.classList.add('ink-ready'); return; }
      const fallback=setTimeout(()=>ink.classList.add('ink-ready'),280);
      reveal.addEventListener('load',()=>{
        clearTimeout(fallback);
        if (!ink.classList.contains('ink-ready')) ink.classList.add('ink-brush');
        ink.classList.add('ink-ready');
      },{once:true});
      reveal.setAttribute('href',mark.currentSrc || mark.src);
    }
    if (mark.complete) ready();
    else {
      mark.addEventListener('load',ready,{once:true});
      mark.addEventListener('error',failed,{once:true});
    }
  }
  function init() {
    setupWordmark();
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
  return {init,sync,pendingBack};
}
window.createGallery = createGallery;
