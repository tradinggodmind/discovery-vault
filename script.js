(function mount(records,icons){
 const root=document.getElementById("dv-sales");if(!root)return;
 const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
 const frame=$("#dv-window"),nav=$(".nav"),heroArt=$(".hero-art"),hero=$("#dv-top"),story=$("#dv-story"),stage=$(".story-stage"),tabs=$$("[data-tab]"),slides=$$("[data-slide]");
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");let activeSlide=0,lastStoryP=0,scheduled=false;
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const icon=n=>'<svg class="dv-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[n]||"")+'</svg>';
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const isPinned=()=>!reduced.matches&&frame.clientWidth>600;
 const relTop=el=>el.getBoundingClientRect().top-frame.getBoundingClientRect().top+frame.scrollTop;
 function goto(el,off){if(!el)return;let y=el===hero?0:Math.max(0,relTop(el)-(off??nav.offsetHeight+13));frame.scrollTo({top:y,behavior:reduced.matches?"auto":"smooth"})}
 function setSlide(n,p=1){
  n=clamp(n,0,2);activeSlide=n;
  slides.forEach((x,i)=>{x.classList.toggle("current",i===n);x.setAttribute("aria-hidden",i===n?"false":"true")});
  tabs.forEach((x,i)=>{x.classList.toggle("current",i===n);x.setAttribute("aria-pressed",i===n?"true":"false")});
  stage.style.setProperty("--slide-progress",String(clamp(p,.035,1)));
 }
 function geometry(){
  const top=relTop(story)-nav.offsetHeight-13;
  const span=Math.max(1,story.offsetHeight-stage.offsetHeight);
  return {top,span};
 }
 function resize(){
  const pinned=isPinned();root.classList.toggle("motion",!reduced.matches);root.classList.toggle("static-story",!pinned);
  if(pinned){story.style.setProperty("--sticky-top",(nav.offsetHeight+13)+"px");story.style.setProperty("--stage-h",Math.max(400,Math.min(600,frame.clientHeight-nav.offsetHeight-26))+"px");}
  else story.style.removeProperty("--stage-h");
  requestTick();
 }
 function tick(){
  scheduled=false;
  const y=frame.scrollTop,den=Math.max(1,frame.scrollHeight-frame.clientHeight);
  $(".read-track").style.transform="scaleX("+clamp(y/den,0,1)+")";
  if(!reduced.matches){
    let p=clamp(y/Math.max(1,hero.offsetHeight),0,1);
    heroArt.style.transform="translate3d(0,"+(p*58)+"px,0) scale("+(1.02+p*.08)+")";
  }else heroArt.style.transform="none";
  if(isPinned()){
    const g=geometry(),p=clamp((y-g.top)/g.span,0,1),z=p*3,n=Math.min(2,Math.floor(z));
    if(n!==activeSlide||Math.abs(p-lastStoryP)>.002)setSlide(n,p===1?1:z-n);
    lastStoryP=p;
  }
  const navA=$$(".navlinks a");let current="";
  navA.forEach(a=>{const el=document.getElementById(a.dataset.target);if(el&&relTop(el)<=y+nav.offsetHeight+100)current=a.dataset.target});
  navA.forEach(a=>{if(a.dataset.target===current)a.setAttribute("aria-current","location");else a.removeAttribute("aria-current")});
 }
 function requestTick(){if(!scheduled){scheduled=true;requestAnimationFrame(tick)}}
 root.addEventListener("click",e=>{
  const jump=e.target.closest("[data-target]");
  if(jump){e.preventDefault();goto(document.getElementById(jump.dataset.target));return}
  const tab=e.target.closest("[data-tab]");
  if(tab){const n=Number(tab.dataset.tab);if(isPinned()){const g=geometry();frame.scrollTo({top:g.top+(n+.25)*g.span/3,behavior:reduced.matches?"auto":"smooth"})}else setSlide(n);return}
 });
 if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{for(const en of entries){if(en.isIntersecting){en.target.classList.add("in-view");observer.unobserve(en.target)}}},{root:frame,rootMargin:"0px 0px 25px 0px",threshold:.05});
  $$(".reveal").forEach(x=>observer.observe(x));
 }else $$(".reveal").forEach(x=>x.classList.add("in-view"));
 root.addEventListener("focusin",e=>{let p=e.target.closest(".reveal");if(p)p.classList.add("in-view")});
 frame.addEventListener("scroll",requestTick,{passive:true});
 window.addEventListener("resize",resize,{passive:true});
 if(typeof reduced.addEventListener==="function")reduced.addEventListener("change",resize);
 if("ResizeObserver" in window)new ResizeObserver(resize).observe(frame);
 // Product demo. All sample data is static; user query is used only for filtering.
 let cat="all",selected=records[0].id,bookmarks=new Set(),found=new Set();
 const input=$("#dv-search"),list=$("#dv-results"),dossier=$("#dv-dossier");
 function searchRecords(){
  const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return records.filter(r=>{
   const pass=cat==="all"||(cat==="bookmarks"?bookmarks.has(r.id):r.cat===cat);
   return pass&&words.every(q=>[r.id,r.name,r.kind,r.region,r.gate,r.time,r.hint].join(" ").toLowerCase().includes(q));
  });
 }
 function updateCounts(n){
  $("#dv-resultcount").textContent=n+(n===1?" sample":" samples");
  $("#dv-found").textContent=String(found.size);
  $("#dv-meter").style.width=(100*found.size/records.length)+"%";
  const b=$('[data-cat="bookmarks"]');b.setAttribute("aria-label","Bookmarks ("+bookmarks.size+")");
 }
 function render(){
   const matches=searchRecords();
   if(!matches.some(r=>r.id===selected))selected=matches.length?matches[0].id:null;
   $$(".rail [data-cat]").forEach(b=>{const on=b.dataset.cat===cat;b.classList.toggle("active",on);b.setAttribute("aria-pressed",String(on))});
   updateCounts(matches.length);
   list.innerHTML=matches.map(r=>
      '<button type="button" class="sample-row '+(selected===r.id?"selected":"")+'" data-entry="'+esc(r.id)+'" aria-pressed="'+String(selected===r.id)+'"><span class="id">'+esc(r.id)+'</span><span class="row-text"><strong>'+esc(r.name)+'</strong><small>'+esc(r.kind)+'</small></span>'+(found.has(r.id)?icon("check"):bookmarks.has(r.id)?icon("bookmark"):"")+'</button>'
   ).join("")||'<div class="empty-sample">No matching samples. Try another title, region or category.</div>';
   const r=records.find(x=>x.id===selected);
   if(!r){dossier.innerHTML='<p class="hint">Select a sample discovery to see its region, timing and requirements.</p>';return}
   const point=(i,l,v)=>'<div class="data-point">'+icon(i)+'<span>'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>';
   dossier.innerHTML='<div class="status-line"><span>'+esc(r.id+" · "+r.kind)+'</span><span class="status-chip">'+esc(r.badge)+'</span></div><h3>'+esc(r.name)+'</h3><p class="hint">'+esc(r.hint)+'</p><div class="data-points">'+point("pin","Region",r.region)+point("lock","Requirement",r.gate)+point("time","Time / state",r.time)+'</div><div class="sample-actions"><button type="button" data-action="bookmark" aria-pressed="'+bookmarks.has(r.id)+'">'+icon("bookmark")+(bookmarks.has(r.id)?"Bookmarked":"Bookmark")+'</button><button type="button" data-action="found" aria-pressed="'+found.has(r.id)+'">'+icon("check")+(found.has(r.id)?"Found":"Mark found")+'</button></div><p class="dossier-note">'+esc(r.note)+'</p>';
 }
 input.addEventListener("input",render);
 root.addEventListener("click",e=>{
   const filter=e.target.closest("[data-cat]");
   if(filter){cat=filter.dataset.cat;render();return}
   const row=e.target.closest("[data-entry]");
   if(row){selected=row.dataset.entry;render();const next=list.querySelector('[data-entry="'+selected+'"]');if(next)next.focus({preventScroll:true});return}
   const action=e.target.closest("[data-action]");
   if(action&&selected){const actionName=action.dataset.action;const set=actionName==="bookmark"?bookmarks:found;set.has(selected)?set.delete(selected):set.add(selected);render();const next=dossier.querySelector('[data-action="'+actionName+'"]');if(next)next.focus({preventScroll:true});return}
 });
 $("#dv-reset").addEventListener("click",()=>{bookmarks.clear();found.clear();cat="all";selected=records[0].id;input.value="";render()});
 render();
 // The verified checkout URL will be supplied by the owner. Preview never takes money.
 const CHECKOUT_URL="";
 const overlay=$("#dv-overlay"),checkout=$("#dv-checkout"),close=$("#dv-dialog-close"),back=$("#dv-dialog-return");
 let lastFocus=null;
 function open(){
  if(CHECKOUT_URL){window.location.assign(CHECKOUT_URL);return}
  lastFocus=document.activeElement;overlay.hidden=false;frame.inert=true;close.focus()
 }
 function dismiss(){overlay.hidden=true;frame.inert=false;if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
 checkout.addEventListener("click",open);close.addEventListener("click",dismiss);back.addEventListener("click",dismiss);
 overlay.addEventListener("click",e=>{if(e.target===overlay)dismiss()});
 overlay.addEventListener("keydown",e=>{
  if(e.key==="Escape"){e.preventDefault();dismiss()}
  if(e.key==="Tab"){e.preventDefault();if(document.activeElement===close)back.focus();else close.focus()}
 });
 resize();setSlide(0);
})([{"id":"G01","cat":"garage","name":"Andrew Node’s Thrax","kind":"Quest exotic","region":"Starfish Island / Vice Beach","gate":"No Flusher quest","time":"Variable","badge":"Source match","hint":"A mansion supercar is also the payoff to a graffiti investigation.","note":"Preview of a published dossier. The full entry includes the exact in-game landmark, activation path, ownership note and original source links."},{"id":"G13","cat":"garage","name":"Vanessa’s Growler","kind":"Vehicle dossier","region":"Bayside / La Perle","gate":"See full dossier","time":"See full dossier","badge":"Directory preview","hint":"A named rare-vehicle dossier from the Secret Garage location directory.","note":"This sample reveals only the directory location. Exact landmarks and conditions are in the purchased edition."},{"id":"G02","cat":"garage","name":"Royal Ruby Emerus","kind":"Vehicle dossier","region":"Vespucci Island","gate":"See full dossier","time":"See full dossier","badge":"Directory preview","hint":"An exquisite vehicle variant with a dedicated dossier in the Secret Garage.","note":"This sample reveals only the directory location. Exact landmarks and conditions are in the purchased edition."},{"id":"M01","cat":"mystery","name":"The signal in the woods","kind":"Mystery case","region":"North Kelly / Port Gellhorn","gate":"Chapter 2+","time":"After dark","badge":"Source match","hint":"A car left running on a lonely road is the beginning of something much larger.","note":"Reported random encounter, not a guaranteed spawn. Full dossier includes the published in-game location, steps and linked references."},{"id":"E01","cat":"curiosity","name":"The dog on a jet ski","kind":"Uncommon encounter","region":"Gambit Bay / Key Lento","gate":"Boat access","time":"Random","badge":"Source match","hint":"Listen for a bark over the water.","note":"A reported random world event. The guide includes the in-game encounter path and source links; exact rewards and spawns may differ."},{"id":"E02","cat":"curiosity","name":"An actual Easter egg","kind":"Easter egg","region":"Hamlet / South Vice-Dale","gate":"Free roam access","time":"Any","badge":"Source match","hint":"The biggest clue is the red-and-white radio structure on the skyline.","note":"In-game discovery. The full dossier includes the stated landmark, activation path and original sources."},{"id":"C05","cat":"codes","name":"Parachute","kind":"Story-mode code","region":"In-game Cheats menu","gate":"Story + extra unlock","time":"After unlock","badge":"Source match","hint":"A published built-in input with an additional game-progress requirement.","note":"The purchased Codebook includes the published input and its specific requirement. No console playtesting is claimed."}],{"mark":"<path d=\"M4.5 10V7a2.5 2.5 0 0 1 2.5-2.5h3M14 4.5h3A2.5 2.5 0 0 1 19.5 7v3M19.5 14v3a2.5 2.5 0 0 1-2.5 2.5h-3M10 19.5H7A2.5 2.5 0 0 1 4.5 17v-3\"/><path d=\"m8 10 4 5 4-5\" stroke-width=\"2\"/><circle cx=\"12\" cy=\"7.5\" r=\"1.1\" fill=\"#0069ff\" stroke=\"none\"/>","search":"<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 4.7 4.7\"/>","stack":"<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2.5\"/><path d=\"M9 8h6M9 12h6M9 16h4\"/>","grid":"<rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/>","car":"<path d=\"m5 10 1.8-4.3A2 2 0 0 1 8.7 4.5h6.6a2 2 0 0 1 1.9 1.2L19 10M5 10h14a2 2 0 0 1 2 2v4.8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V12a2 2 0 0 1 2-2ZM6 18v2m12-2v2M6.5 13.6H9m6 0h2.5\"/>","sparkle":"<path d=\"M12 2.8c1.2 5.4 3.8 8 9.2 9.2-5.4 1.2-8 3.8-9.2 9.2C10.8 15.8 8.2 13.2 2.8 12c5.4-1.2 8-3.8 9.2-9.2Z\"/>","moon":"<path d=\"M20.7 15.1A9 9 0 0 1 9 3.3a9 9 0 1 0 11.7 11.8Z\"/>","code":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"3\"/><path d=\"m10 9-3 3 3 3m4-6 3 3-3 3\"/>","bookmark":"<path d=\"M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z\"/>","check":"<path d=\"m5.5 12 4.3 4.3 8.7-9\"/>","pin":"<path d=\"M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.2\"/>","time":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3.6 2.1\"/>","lock":"<rect x=\"5\" y=\"10\" width=\"14\" height=\"11\" rx=\"2\"/><path d=\"M8 10V7a4 4 0 0 1 8 0v3\"/>","download":"<path d=\"M12 3v12m-4.5-4.5 4.5 4.5 4.5-4.5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4\"/>","display":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"13\" rx=\"2.5\"/><path d=\"M12 17v4m-5 0h10\"/>","shield":"<path d=\"M12 3 20 6v5.6c0 4.7-3.7 7.5-8 9.4-4.3-1.9-8-4.7-8-9.4V6Z\"/><path d=\"m8 12 2.7 2.7 5.3-5.2\"/>","close":"<path d=\"m6 6 12 12M18 6 6 18\"/>","bolt":"<path d=\"m13 2-9 12h7l-1 8 10-13h-7Z\"/>"});