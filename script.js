/* script.js
   - animasi background canvas (bintang & partikel)
   - efek klik (burst ripple)
   - simpan perubahan contenteditable ke localStorage
   - file input preview
*/

/* ---------- Utility & DOM ---------- */
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');
let W = canvas.width = innerWidth;
let H = canvas.height = innerHeight;

window.addEventListener('resize', () => {
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
});

/* ---------- Stars / Particles ---------- */
const STAR_COUNT = Math.floor((W*H) / 14000);
const stars = [];
function rand(min,max){ return Math.random()*(max-min)+min; }

function makeStars(){
  stars.length = 0;
  for(let i=0;i<STAR_COUNT;i++){
    stars.push({
      x: Math.random()*W,
      y: Math.random()*H,
      r: Math.random()*1.2 + 0.2,
      vx: (Math.random()-0.5)*0.02,
      vy: (Math.random()-0.5)*0.02,
      hue: rand(190,260),
      twinkle: Math.random()*Math.PI*2
    });
  }
}
makeStars();

/* floating nebula gradients (simple moving blobs) */
const nebula = [];
for(let i=0;i<3;i++){
  nebula.push({
    x: rand(0,W), y: rand(0,H),
    s: rand(200,420),
    vx: rand(-0.05,0.05), vy: rand(-0.03,0.03),
    hue: rand(230,300)
  });
}

/* main animation loop */
let last = performance.now();
function loop(t){
  const dt = Math.min(40, t-last);
  last = t;
  // clear
  ctx.clearRect(0,0,W,H);

  // background gradient
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0, '#020014');
  g.addColorStop(0.5, '#07001a');
  g.addColorStop(1, '#00010b');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,W,H);

  // nebula blobs with blur
  nebula.forEach((n, i) => {
    n.x += n.vx * dt;
    n.y += n.vy * dt;
    if(n.x < -n.s) n.x = W + n.s;
    if(n.x > W + n.s) n.x = -n.s;
    if(n.y < -n.s) n.y = H + n.s;
    if(n.y > H + n.s) n.y = -n.s;

    const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.s);
    grad.addColorStop(0, `hsla(${n.hue},90%,70%,0.12)`);
    grad.addColorStop(0.4, `hsla(${n.hue-20},80%,55%,0.06)`);
    grad.addColorStop(1, `hsla(${n.hue},80%,10%,0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.s, 0, Math.PI*2);
    ctx.fill();
  });

  // stars
  stars.forEach(s => {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.twinkle += 0.03 * (dt/16);
    const a = 0.6 + Math.sin(s.twinkle)*0.4;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
    ctx.fill();

    // wrap
    if(s.x < -10) s.x = W+10;
    if(s.x > W+10) s.x = -10;
    if(s.y < -10) s.y = H+10;
    if(s.y > H+10) s.y = -10;
  });

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Click burst animation ---------- */
function createBurst(x,y){
  // colored burst
  const el = document.createElement('div');
  el.className = 'click-burst';
  const size = Math.max(60, Math.min(260, Math.hypot(W,H)/8));
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  el.style.width = size + 'px';
  el.style.height = size + 'px';
  el.style.background = `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95), rgba(123,97,255,0.28) 30%, rgba(102,211,255,0.08) 60%, transparent 70%)`;
  document.body.appendChild(el);
  setTimeout(()=> el.remove(), 800);

  // small star particles
  const count = 18;
  for(let i=0;i<count;i++){
    const p = document.createElement('div');
    p.className = 'click-burst';
    p.style.width = '8px';
    p.style.height = '8px';
    const angle = Math.PI*2*(i/count) + (Math.random()-0.5)*0.6;
    const dist = rand(40, 220);
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.background = 'white';
    p.style.opacity = 0.9;
    p.style.transform = `translate(-50%,-50%) scale(0.6)`;
    p.style.transition = `transform 700ms cubic-bezier(.2,.9,.2,1), opacity 700ms`;
    p.style.borderRadius = '50%';
    p.style.mixBlendMode = 'screen';
    document.body.appendChild(p);

    // animate via requestAnimationFrame
    (function(elm, a, d){
      requestAnimationFrame(()=> {
        elm.style.transform = `translate(${Math.cos(a)*d}px, ${Math.sin(a)*d}px) scale(0.1)`;
        elm.style.opacity = 0;
      });
      setTimeout(()=> elm.remove(), 720);
    })(p, angle, dist);
  }
}

/* handle clicks on whole document */
document.addEventListener('click', (e) => {
  // ignore clicks on inputs/file picks to prevent weirdness
  const tag = e.target.tagName.toLowerCase();
  if(['input','textarea','button','label'].includes(tag)) return;
  createBurst(e.clientX, e.clientY);
});

/* ---------- Save/load editable fields ---------- */
const nameField = document.getElementById('nameField');
const placeField = document.getElementById('placeField');
const dateField = document.getElementById('dateField');
const bioField = document.getElementById('bioField');
const profilePic = document.getElementById('profilePic');
const footerName = document.getElementById('footerName');

const STORAGE_KEY = 'rasya_portfolio_v1';

function loadFromStorage(){
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return;
    const data = JSON.parse(raw);
    if(data.name) nameField.innerText = data.name;
    if(data.place) placeField.innerText = data.place;
    if(data.date) dateField.innerText = data.date;
    if(data.bio) bioField.innerText = data.bio;
    if(data.picDataUrl) profilePic.src = data.picDataUrl;
    footerName.innerText = data.name || footerName.innerText;
  } catch(e){ console.warn('Load error', e); }
}
function saveToStorage(){
  const data = {
    name: nameField.innerText.trim(),
    place: placeField.innerText.trim(),
    date: dateField.innerText.trim(),
    bio: bioField.innerText.trim(),
    picDataUrl: profilePic.src
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  // small feedback burst near save button
  const btn = document.getElementById('saveBtn');
  const rect = btn.getBoundingClientRect();
  createBurst(rect.left + rect.width/2, rect.top + rect.height/2 - 10);
  footerName.innerText = data.name || footerName.innerText;
}

/* quick autosave on Ctrl+S (prevent default save) */
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    saveToStorage();
  }
});

document.getElementById('saveBtn').addEventListener('click', saveToStorage);

/* file input preview -> convert to dataURL and save to storage optionally */
document.getElementById('fileInput').addEventListener('change', (ev) => {
  const f = ev.target.files && ev.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    profilePic.src = e.target.result;
    // auto-save immediately
    saveToStorage();
  };
  reader.readAsDataURL(f);
});

/* nav smooth scroll */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = document.getElementById(btn.dataset.target);
    if(t) t.scrollIntoView({behavior:'smooth', block:'center'});
    // small click burst near button
    const r = btn.getBoundingClientRect();
    createBurst(r.left + r.width/2, r.top + r.height/2);
  });
});

/* initial load */
loadFromStorage();

/* Make stars responsive when window resizes */
window.addEventListener('resize', () => {
  makeStars();
});

/* subtle interactive: tilt avatar on mousemove */
const avatarFrame = document.querySelector('.avatar-frame');
if(avatarFrame){
  avatarFrame.addEventListener('mousemove', (e) => {
    const r = avatarFrame.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width/2)) / r.width;
    const dy = (e.clientY - (r.top + r.height/2)) / r.height;
    avatarFrame.style.transform = `rotateX(${dy*8}deg) rotateY(${dx*8}deg) translateZ(6px)`;
  });
  avatarFrame.addEventListener('mouseleave', () => {
    avatarFrame.style.transform = 'rotate(-6deg)';
  });
}

/* small enhancement: clicking editable fields also create micro burst */
[nameField, placeField, dateField, bioField].forEach(el => {
  el.addEventListener('focus', (e) => {
    const r = e.target.getBoundingClientRect();
    createBurst(r.left + r.width/2, r.top + 10);
  });
});
