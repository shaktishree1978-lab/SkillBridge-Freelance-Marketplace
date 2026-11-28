/* ================= SkillBridge – app.js (v2 futuristic) ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN');
const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
const hue = n => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
const badge = s => `<span class="badge b-${s.replace(' ', '').toLowerCase()}">${s}</span>`;
function timeAgo(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
}
function avatar(name, photo) {
  const h = hue(name);
  return `<div class="avatar" style="background:linear-gradient(135deg,hsl(${h},80%,55%),hsl(${(h + 60) % 360},80%,45%))">${esc(initials(name))}${photo ? `<img src="${esc(photo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
}

/* ---------- first-time data ---------- */
if (!localStorage.getItem('sb_users')) save('sb_users', SEED_USERS);
if (!localStorage.getItem('sb_projects')) save('sb_projects', SEED_PROJECTS);
['sb_proposals', 'sb_messages', 'sb_notifs', 'sb_reviews', 'sb_profiles'].forEach(k => { if (!localStorage.getItem(k)) save(k, []); });

const currentUser = () => load('sb_session', null);
function logout() { localStorage.removeItem('sb_session'); location.href = 'index.html'; }

/* ---------- theme ---------- */
function applyTheme(t) { document.documentElement.dataset.theme = t; localStorage.setItem('sb_theme', t); }
applyTheme(localStorage.getItem('sb_theme') || 'dark');

/* ---------- freelancers (demo + profiles made by users) ---------- */
function allFreelancers() {
  const profs = load('sb_profiles', []);
  return FREELANCERS.filter(f => !profs.some(p => p.userId === f.userId)).concat(profs);
}
function ratingOf(f) {
  const rv = load('sb_reviews', []).filter(r => r.freelancerId === (f.userId || f.id));
  if (rv.length) return { avg: (rv.reduce((a, r) => a + r.stars, 0) / rv.length).toFixed(1), n: rv.length, reviews: rv, isNew: false };
  if (f.rating) return { avg: f.rating, n: f.jobs, reviews: [], isNew: false };
  return { avg: 0, n: 0, reviews: [], isNew: true };
}

/* ---------- saved freelancers (heart) ---------- */
const getSaved = u => u ? load('sb_saved_' + u.id, []) : [];
function toggleSave(fid) {
  const u = currentUser();
  if (!u) { toast('Login as a client to save freelancers', 'err'); return false; }
  if (u.role !== 'client') { toast('Only clients can save freelancers', 'err'); return false; }
  let s = getSaved(u);
  const adding = !s.includes(fid);
  s = adding ? [...s, fid] : s.filter(x => x !== fid);
  save('sb_saved_' + u.id, s);
  toast(adding ? 'Saved ❤️' : 'Removed from saved');
  return true;
}

/* ---------- notifications ---------- */
function notify(userId, text) {
  if (!userId || userId === 'seed') return;
  const n = load('sb_notifs', []);
  n.unshift({ id: uid(), userId, text, time: Date.now(), read: false });
  save('sb_notifs', n.slice(0, 80));
}
const myNotifs = u => load('sb_notifs', []).filter(n => n.userId === u.id);

/* ---------- toast + modal ---------- */
function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + (type === 'err' ? 'err' : '');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2800);
}
function openModal(html) {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal'; m.id = 'modal';
  m.innerHTML = `<div class="modal-box"><button class="modal-x" data-close>✕</button>${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.hasAttribute('data-close')) closeModal(); });
  document.body.appendChild(m);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }

/* ---------- navbar + footer ---------- */
function renderNav() {
  const u = currentUser(), page = document.body.dataset.page;
  const link = (h, l, k) => `<a href="${h}" class="${page === k ? 'active' : ''}">${l}</a>`;
  $('#navbar').innerHTML = `<div class="container nav">
    <a href="index.html" class="logo">Skill<span>Bridge</span></a>
    <button class="burger" id="burger" aria-label="Menu">☰</button>
    <nav id="menu">
      ${link('index.html', 'Home', 'home')}
      ${link('freelancers.html', 'Find Freelancers', 'freelancers')}
      ${(!u || u.role === 'client') ? link('post-project.html', 'Post a Project', 'post') : ''}
      ${u ? link('dashboard.html', 'Dashboard', 'dashboard') : ''}
      <button class="icon-btn" id="themeBtn" title="Switch theme">${document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'}</button>
      ${u ? `<button class="icon-btn" id="bell" title="Notifications">🔔<span class="dot" id="bellDot"></span></button>
      <span class="hello">${esc(u.name.split(' ')[0])} · ${u.role}</span>
      <button class="btn btn-outline btn-sm" id="logout">Logout</button>`
        : `<a href="login.html" class="btn btn-primary btn-sm">Login / Sign up</a>`}
    </nav></div>`;
  $('#burger').onclick = () => $('#menu').classList.toggle('open');
  $('#themeBtn').onclick = () => { applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); $('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙'; };
  if (u) {
    $('#logout').onclick = logout;
    $('#bell').onclick = openNotifs;
    updateBell();
    setInterval(updateBell, 3000);
  }
}
function updateBell() {
  const u = currentUser(), d = $('#bellDot'); if (!u || !d) return;
  const n = myNotifs(u).filter(x => !x.read).length;
  d.textContent = n; d.style.display = n ? 'flex' : 'none';
}
function openNotifs() {
  const u = currentUser(), list = myNotifs(u);
  openModal(`<h2>🔔 Notifications</h2><div style="margin-top:14px">${list.length ? list.map(n => `<div class="notif ${n.read ? '' : 'unread'}"><span>${esc(n.text)}</span><small class="muted">${timeAgo(n.time)}</small></div>`).join('') : '<p class="muted center">No notifications yet.</p>'}</div>`);
  save('sb_notifs', load('sb_notifs', []).map(n => n.userId === u.id ? { ...n, read: true } : n));
  updateBell();
}
function renderFooter() {
  $('#footer').innerHTML = `<div class="container"><p><b>SkillBridge</b> – Freelance Service Marketplace</p><p>© 2026 Shakti Singh · Lovely Professional University</p></div>`;
}

/* ---------- visual effects ---------- */
function initBg() {
  const c = document.createElement('canvas'); c.id = 'bg'; document.body.prepend(c);
  const x = c.getContext('2d'); let w, h, pts = [];
  const resize = () => {
    w = c.width = innerWidth; h = c.height = innerHeight;
    pts = Array.from({ length: Math.min(70, Math.floor(w / 18)) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 }));
  };
  resize(); addEventListener('resize', resize);
  (function loop() {
    x.clearRect(0, 0, w, h);
    const col = document.documentElement.dataset.theme === 'light' ? '108,76,241' : '0,229,255';
    pts.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      x.fillStyle = `rgba(${col},.8)`; x.beginPath(); x.arc(p.x, p.y, 1.6, 0, 6.28); x.fill();
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 130) { x.strokeStyle = `rgba(${col},${(1 - d / 130) * .25})`; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
      }
    });
    requestAnimationFrame(loop);
  })();
  const g = document.createElement('div'); g.id = 'glow'; document.body.appendChild(g);
  addEventListener('mousemove', e => { g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; });
}
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
function observeReveal() { $$('.reveal:not([data-obs])').forEach(el => { el.dataset.obs = 1; io.observe(el); }); }
function countUp(el, to) {
  let n = 0; const step = Math.max(1, Math.ceil(to / 40));
  const t = setInterval(() => { n = Math.min(to, n + step); el.textContent = n; if (n >= to) clearInterval(t); }, 35);
}
function addFavicon() {
  const l = document.createElement('link'); l.rel = 'icon';
  l.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='%237c5cff'/><text x='32' y='44' font-size='36' text-anchor='middle' fill='white' font-family='Arial' font-weight='bold'>S</text></svg>";
  document.head.appendChild(l);
}

/* ---------- freelancer card + portfolio ---------- */
function freelancerCard(f) {
  const r = ratingOf(f), on = getSaved(currentUser()).includes(f.id);
  return `<div class="card f-card reveal">
    <button class="heart ${on ? 'on' : ''}" data-save="${f.id}" title="Save freelancer">${on ? '♥' : '♡'}</button>
    <div class="f-top">${avatar(f.name, f.photo)}<div><h3>${esc(f.name)}</h3><p class="muted">${esc(f.title)}</p></div></div>
    <div class="stars">${r.isNew ? '<span class="tag">✨ New</span>' : '★'.repeat(Math.round(r.avg)) + ` <span class="muted">${r.avg} · ${r.n} ${r.reviews.length ? 'reviews' : 'jobs'}</span>`}</div>
    <div class="tags">${f.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
    <div class="f-bottom"><strong>${money(f.rate)}<small>/hr</small></strong>
    <button class="btn btn-primary btn-sm" data-portfolio="${f.id}">View Portfolio</button></div></div>`;
}
function bindCards(root = document, onChange) {
  $$('[data-portfolio]', root).forEach(b => b.onclick = () => showPortfolio(b.dataset.portfolio));
  $$('[data-save]', root).forEach(b => b.onclick = () => {
    if (!toggleSave(b.dataset.save)) return;
    const on = getSaved(currentUser()).includes(b.dataset.save);
    b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡';
    if (onChange) onChange();
  });
}
function showPortfolio(id) {
  const f = allFreelancers().find(x => x.id === id), r = ratingOf(f);
  openModal(`<div class="f-top">${avatar(f.name, f.photo)}<div><h2>${esc(f.name)}</h2><p class="muted">${esc(f.title)} · 📍 ${esc(f.location)}</p></div></div>
    <p style="margin:12px 0">${esc(f.bio)}</p>
    <h4>Skills</h4><div class="tags">${f.skills.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
    <h4 style="margin-top:14px">Portfolio</h4>
    <div class="portfolio">${f.portfolio.length ? f.portfolio.map(p => `<div class="p-item"><strong>${esc(p.title)}</strong><p class="muted">${esc(p.desc)}</p></div>`).join('') : '<p class="muted">No portfolio items yet.</p>'}</div>
    ${r.reviews.length ? `<h4 style="margin-top:14px">Client Reviews</h4><div class="portfolio">${r.reviews.map(v => `<div class="p-item"><span class="stars">${'★'.repeat(v.stars)}</span> <strong>${esc(v.clientName)}</strong><p class="muted">${esc(v.comment)}</p></div>`).join('')}</div>` : ''}
    <a class="btn btn-primary" style="margin-top:18px" href="post-project.html?freelancer=${f.id}">Send Project Request</a>`);
}

/* ---------- chat ---------- */
function openChat(projectId) {
  const u = currentUser(), p = load('sb_projects', []).find(x => x.id === projectId);
  const otherName = u.role === 'client' ? (p.hiredName || 'Freelancer') : p.clientName;
  const otherId = u.role === 'client' ? p.hiredId : p.clientId;
  openModal(`<h2>💬 ${esc(p.title)}</h2><p class="muted">Chat with ${esc(otherName)}</p>
    <div class="chat" id="chatBox"></div>
    <form class="chat-form" id="chatForm"><input id="chatIn" placeholder="Type a message..." autocomplete="off"><button class="btn btn-primary btn-sm">Send</button></form>`);
  const draw = () => {
    const box = $('#chatBox'); if (!box) { clearInterval(t); return; }
    const msgs = load('sb_messages', []).filter(m => m.projectId === projectId);
    box.innerHTML = msgs.length ? msgs.map(m => `<div class="msg ${m.from === u.id ? 'me' : ''}"><small>${esc(m.name)} · ${timeAgo(m.time)}</small><p>${esc(m.text)}</p></div>`).join('') : '<p class="muted center">No messages yet. Say hi 👋</p>';
    box.scrollTop = box.scrollHeight;
  };
  const t = setInterval(draw, 2000);
  draw();
  $('#chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('#chatIn').value.trim(); if (!text) return;
    const msgs = load('sb_messages', []);
    msgs.push({ id: uid(), projectId, from: u.id, name: u.name, text, time: Date.now() });
    save('sb_messages', msgs);
    notify(otherId, `💬 New message from ${u.name} on "${p.title}"`);
    $('#chatIn').value = ''; draw();
  });
}

/* ---------- HOME ---------- */
function pageHome() {
  $('#cats').innerHTML = CATEGORIES.map(c => `<a class="cat-card reveal" href="freelancers.html?cat=${encodeURIComponent(c.name)}"><div class="cat-icon">${c.icon}</div><h3>${c.name}</h3></a>`).join('');
  $('#featured').innerHTML = [...allFreelancers()].sort((a, b) => ratingOf(b).avg - ratingOf(a).avg).slice(0, 3).map(freelancerCard).join('');
  bindCards($('#featured'));
  countUp($('#s1'), allFreelancers().length);
  countUp($('#s2'), load('sb_projects', []).length);
  countUp($('#s3'), load('sb_users', []).length);
  const words = ['Developers', 'Designers', 'Writers', 'Marketers', 'Video Editors'];
  let wi = 0, ci = 0, del = false; const el = $('#typed');
  (function type() {
    const w = words[wi];
    el.textContent = w.slice(0, ci);
    if (!del && ci === w.length) { del = true; return setTimeout(type, 1400); }
    if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; }
    ci += del ? -1 : 1;
    setTimeout(type, del ? 45 : 90);
  })();
}

/* ---------- FIND FREELANCERS ---------- */
function pageFreelancers() {
  const q = $('#q'), cat = $('#cat'), sort = $('#sort'), box = $('#results'), count = $('#count');
  cat.innerHTML = '<option value="">All Categories</option>' + CATEGORIES.map(c => `<option>${c.name}</option>`).join('');
  const p = new URLSearchParams(location.search);
  if (p.get('cat')) cat.value = p.get('cat');
  if (p.get('q')) q.value = p.get('q');
  function draw() {
    const t = q.value.trim().toLowerCase();
    const list = allFreelancers().filter(f => (!cat.value || f.category === cat.value) &&
      (!t || (f.name + ' ' + f.title + ' ' + f.skills.join(' ')).toLowerCase().includes(t)));
    if (sort.value === 'rating') list.sort((a, b) => ratingOf(b).avg - ratingOf(a).avg);
    if (sort.value === 'low') list.sort((a, b) => a.rate - b.rate);
    if (sort.value === 'high') list.sort((a, b) => b.rate - a.rate);
    count.textContent = `${list.length} freelancer(s) found`;
    box.innerHTML = list.length ? list.map(freelancerCard).join('') : '<p class="empty">No freelancers found. Try another keyword.</p>';
    bindCards(box);
  }
  [q, cat, sort].forEach(el => el.addEventListener('input', draw));
  draw();
}

/* ---------- POST PROJECT ---------- */
function pagePost() {
  const u = currentUser(), wrap = $('#postWrap');
  if (!u || u.role !== 'client') {
    wrap.innerHTML = `<div class="form-card center"><h2>${!u ? 'Please login first' : 'Clients only'}</h2>
      <p class="muted" style="margin:10px 0 18px">${!u ? 'Login as a Client to post a project.' : 'Only client accounts can post projects.'}</p>
      <a class="btn btn-primary" href="login.html?next=post-project.html">Go to Login</a></div>`;
    return;
  }
  $('#category').innerHTML = CATEGORIES.map(c => `<option>${c.name}</option>`).join('');
  const fid = new URLSearchParams(location.search).get('freelancer');
  const fr = allFreelancers().find(f => f.id === fid);
  if (fr) $('#reqNote').innerHTML = `📩 This request is for <strong>${esc(fr.name)}</strong> (${esc(fr.title)})`;
  $('#deadline').min = new Date().toISOString().split('T')[0];
  $('#postForm').addEventListener('submit', e => {
    e.preventDefault();
    const title = $('#title').value.trim(), desc = $('#desc').value.trim(), category = $('#category').value;
    const budget = Number($('#budget').value), deadline = $('#deadline').value;
    if (title.length < 5) return toast('Title must be at least 5 characters', 'err');
    if (desc.length < 20) return toast('Description must be at least 20 characters', 'err');
    if (!(budget >= 500)) return toast('Minimum budget is ₹500', 'err');
    if (!deadline) return toast('Please select a deadline', 'err');
    const projects = load('sb_projects', []);
    projects.unshift({ id: uid(), title, category, description: desc, budget, deadline,
      clientId: u.id, clientName: u.name, requestedFreelancer: fr ? fr.name : '', status: 'Open' });
    save('sb_projects', projects);
    const matches = allFreelancers().filter(f => f.category === category).sort((a, b) => ratingOf(b).avg - ratingOf(a).avg).slice(0, 3);
    matches.forEach(m => notify(m.userId, `📢 New ${category} project: "${title}" (${money(budget)})`));
    openModal(`<h2>🚀 Project posted!</h2><p class="muted" style="margin-bottom:12px">Smart Match found top ${esc(category)} freelancers for you:</p>
      ${matches.length ? matches.map(m => `<div class="match">${avatar(m.name, m.photo)}<div><strong>${esc(m.name)}</strong><p class="muted">${esc(m.title)} · ${money(m.rate)}/hr</p></div></div>`).join('') : '<p class="muted">No matches yet.</p>'}
      <a class="btn btn-primary" style="margin-top:16px" href="dashboard.html">Go to Dashboard</a>`);
    $('#postForm').reset();
  });
}

/* ---------- DASHBOARD ---------- */
function pageDashboard() {
  const u = currentUser();
  if (!u) { location.href = 'login.html?next=dashboard.html'; return; }
  u.role === 'client' ? clientDash(u) : freelancerDash(u);
}

function clientDash(u) {
  const root = $('#dash');
  function draw() {
    const projects = load('sb_projects', []).filter(p => p.clientId === u.id);
    const props = load('sb_proposals', []);
    const n = s => projects.filter(p => p.status === s).length;
    const saved = allFreelancers().filter(f => getSaved(u).includes(f.id));
    root.innerHTML = `
      <div class="dash-head"><div><h1>Welcome, ${esc(u.name)} 👋</h1><p class="muted">Manage your project requests and proposals</p></div>
      <a class="btn btn-primary" href="post-project.html">+ New Project</a></div>
      <div class="stats">
        <div class="stat"><h2>${projects.length}</h2><p class="muted">Total Requests</p></div>
        <div class="stat"><h2>${n('Open')}</h2><p class="muted">Open</p></div>
        <div class="stat"><h2>${n('In Progress')}</h2><p class="muted">In Progress</p></div>
        <div class="stat"><h2>${n('Completed')}</h2><p class="muted">Completed</p></div></div>
      ${projects.length ? projects.map(p => {
        const ps = props.filter(x => x.projectId === p.id);
        return `<div class="card proj">
          <div class="proj-top"><div><h3>${esc(p.title)}</h3><p class="muted">${p.category}</p></div>${badge(p.status)}</div>
          <p>${esc(p.description)}</p>
          <div class="meta"><span>💰 ${money(p.budget)}</span><span>📅 ${p.deadline}</span>
          ${p.hiredName ? `<span>👤 Hired: ${esc(p.hiredName)}</span>` : ''}</div>
          <h4>Proposals (${ps.length})</h4>
          ${ps.length ? ps.map(x => `<div class="prop">
            <div class="prop-top"><strong>${esc(x.freelancerName)}</strong><span>${money(x.amount)} · ${x.days} days</span>${badge(x.status)}</div>
            <p class="muted">${esc(x.message)}</p>
            ${p.status === 'Open' && x.status === 'Pending' ? `<div class="actions">
              <button class="btn btn-success btn-sm" data-act="accept" data-id="${x.id}">Accept</button>
              <button class="btn btn-danger btn-sm" data-act="reject" data-id="${x.id}">Reject</button></div>` : ''}
          </div>`).join('') : '<p class="muted">No proposals yet.</p>'}
          <div class="actions">
            ${p.hiredId ? `<button class="btn btn-outline btn-sm" data-act="chat" data-id="${p.id}">💬 Chat</button>` : ''}
            ${p.status === 'In Progress' ? `<button class="btn btn-success btn-sm" data-act="complete" data-id="${p.id}">Mark Completed</button>` : ''}
            ${p.status === 'Completed' && p.hiredId && !p.reviewed ? `<button class="btn btn-primary btn-sm" data-act="rate" data-id="${p.id}">⭐ Rate Freelancer</button>` : ''}
            ${p.reviewed ? '<span class="tag">✅ Reviewed</span>' : ''}
            <button class="btn btn-outline btn-sm" data-act="delete" data-id="${p.id}">Delete Request</button></div>
        </div>`;
      }).join('') : '<div class="card center"><p>No projects yet. Click “+ New Project” to start.</p></div>'}
      <h2 style="margin:34px 0 14px">❤️ Saved Freelancers</h2>
      ${saved.length ? `<div class="grid grid-3" id="savedBox">${saved.map(freelancerCard).join('')}</div>` : '<div class="card center"><p class="muted">Tap the ♡ on any freelancer card to save them here.</p></div>'}`;
    if (saved.length) bindCards($('#savedBox'), draw);
  }
  root.onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.dataset.id, act = b.dataset.act;
    if (act === 'chat') return openChat(id);
    let props = load('sb_proposals', []), projects = load('sb_projects', []);
    if (act === 'rate') {
      const p = projects.find(x => x.id === id); let stars = 5;
      openModal(`<h2>⭐ Rate ${esc(p.hiredName)}</h2><div class="starpick" id="starpick">${[1, 2, 3, 4, 5].map(i => `<span data-s="${i}">★</span>`).join('')}</div>
        <div class="form-group"><label>Your review</label><textarea id="rvText" rows="3" placeholder="How was the work?"></textarea></div>
        <button class="btn btn-primary" id="rvSend" style="width:100%">Submit Review</button>`);
      const paint = () => $$('#starpick span').forEach(sp => sp.classList.toggle('on', +sp.dataset.s <= stars));
      paint();
      $('#starpick').onclick = ev => { if (ev.target.dataset.s) { stars = +ev.target.dataset.s; paint(); } };
      $('#rvSend').onclick = () => {
        const comment = $('#rvText').value.trim();
        if (comment.length < 5) return toast('Write a short review', 'err');
        const rv = load('sb_reviews', []);
        rv.push({ id: uid(), freelancerId: p.hiredId, projectId: p.id, stars, comment, clientName: u.name, time: Date.now() });
        save('sb_reviews', rv);
        const pr = load('sb_projects', []); pr.find(x => x.id === id).reviewed = true; save('sb_projects', pr);
        notify(p.hiredId, `⭐ ${u.name} gave you ${stars} stars for "${p.title}"`);
        closeModal(); toast('Review submitted!'); draw();
      };
      return;
    }
    if (act === 'accept' || act === 'reject') {
      const pr = props.find(x => x.id === id), pj = projects.find(x => x.id === pr.projectId);
      if (act === 'reject') { pr.status = 'Rejected'; notify(pr.freelancerId, `❌ Your proposal for "${pj.title}" was rejected`); }
      else {
        props.forEach(x => {
          if (x.projectId !== pr.projectId) return;
          x.status = x.id === id ? 'Accepted' : 'Rejected';
          notify(x.freelancerId, x.id === id ? `🎉 Your proposal for "${pj.title}" was accepted!` : `Another proposal was selected for "${pj.title}"`);
        });
        pj.status = 'In Progress'; pj.hiredName = pr.freelancerName; pj.hiredId = pr.freelancerId;
      }
      toast(act === 'accept' ? 'Proposal accepted!' : 'Proposal rejected');
    }
    if (act === 'complete') {
      const pj = projects.find(x => x.id === id); pj.status = 'Completed';
      notify(pj.hiredId, `✅ "${pj.title}" was marked completed`); toast('Project marked completed');
    }
    if (act === 'delete') {
      if (!confirm('Delete this request?')) return;
      projects = projects.filter(x => x.id !== id); props = props.filter(x => x.projectId !== id);
      toast('Request deleted');
    }
    save('sb_proposals', props); save('sb_projects', projects); draw();
  };
  draw();
}

function freelancerDash(u) {
  const root = $('#dash'); let tab = 'open';
  function draw() {
    const projects = load('sb_projects', []);
    const mine = load('sb_proposals', []).filter(x => x.freelancerId === u.id);
    const open = projects.filter(p => p.status === 'Open');
    const sent = id => mine.some(x => x.projectId === id);
    const prof = load('sb_profiles', []).find(p => p.userId === u.id) || FREELANCERS.find(f => f.userId === u.id);
    const rt = ratingOf({ id: 'x', userId: u.id, rating: 0 });
    const tabBtn = (k, l) => `<button class="tab ${tab === k ? 'active' : ''}" data-tab="${k}">${l}</button>`;
    let body = '';
    if (tab === 'open') {
      body = open.length ? open.map(p => `<div class="card proj">
        <div class="proj-top"><div><h3>${esc(p.title)}</h3><p class="muted">${p.category} · by ${esc(p.clientName)}</p></div>${badge(p.status)}</div>
        <p>${esc(p.description)}</p>
        <div class="meta"><span>💰 Budget ${money(p.budget)}</span><span>📅 ${p.deadline}</span></div>
        ${sent(p.id) ? '<button class="btn btn-outline btn-sm" disabled>Proposal Sent ✓</button>'
          : `<button class="btn btn-primary btn-sm" data-bid="${p.id}">Submit Proposal</button>`}</div>`).join('')
        : '<div class="card center"><p>No open projects right now.</p></div>';
    } else if (tab === 'mine') {
      body = mine.length ? mine.map(x => `<div class="card proj"><div class="proj-top"><h3>${esc(x.projectTitle)}</h3>${badge(x.status)}</div>
        <div class="meta"><span>💰 ${money(x.amount)}</span><span>⏱ ${x.days} days</span></div><p class="muted">${esc(x.message)}</p>
        ${x.status === 'Accepted' ? `<button class="btn btn-outline btn-sm" data-chat="${x.projectId}">💬 Chat with client</button>` : ''}</div>`).join('')
        : '<div class="card center"><p>You have not sent any proposals yet.</p></div>';
    } else {
      const pf = prof || {};
      body = `<div class="form-card" style="margin:0 auto"><h2 style="margin-bottom:6px">My Public Profile</h2>
        <p class="muted" style="margin-bottom:16px">${load('sb_profiles', []).some(p => p.userId === u.id) ? 'Your profile is live in Find Freelancers ✅' : 'Fill this to appear in Find Freelancers'}</p>
        <form id="profileForm" novalidate>
          <div class="form-group"><label>Professional Title</label><input id="pTitle" value="${esc(pf.title || '')}" placeholder="e.g. Full-Stack Developer"></div>
          <div class="row"><div class="form-group"><label>Category</label><select id="pCat">${CATEGORIES.map(c => `<option ${pf.category === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
          <div class="form-group"><label>Rate (₹/hour)</label><input type="number" id="pRate" value="${pf.rate || ''}" placeholder="500"></div></div>
          <div class="form-group"><label>Skills (comma separated)</label><input id="pSkills" value="${esc((pf.skills || []).join(', '))}" placeholder="HTML, CSS, JavaScript"></div>
          <div class="row"><div class="form-group"><label>Location</label><input id="pLoc" value="${esc(pf.location || '')}" placeholder="Amritsar, India"></div>
          <div class="form-group"><label>Photo link (optional)</label><input id="pPhoto" value="${esc(pf.photo || '')}" placeholder="https://..."></div></div>
          <div class="form-group"><label>About you</label><textarea id="pBio" rows="3">${esc(pf.bio || '')}</textarea></div>
          <div class="form-group"><label>Portfolio item 1</label><input id="pt1" value="${esc((pf.portfolio || [])[0]?.title || '')}" placeholder="Title"><textarea id="pd1" rows="2" style="margin-top:6px" placeholder="Short description">${esc((pf.portfolio || [])[0]?.desc || '')}</textarea></div>
          <div class="form-group"><label>Portfolio item 2</label><input id="pt2" value="${esc((pf.portfolio || [])[1]?.title || '')}" placeholder="Title"><textarea id="pd2" rows="2" style="margin-top:6px" placeholder="Short description">${esc((pf.portfolio || [])[1]?.desc || '')}</textarea></div>
          <button class="btn btn-primary" style="width:100%">Save Profile</button></form></div>`;
    }
    root.innerHTML = `
      <div class="dash-head"><div><h1>Welcome, ${esc(u.name)} 👋</h1><p class="muted">Find projects, send proposals and build your profile</p></div></div>
      <div class="stats">
        <div class="stat"><h2>${open.length}</h2><p class="muted">Open Projects</p></div>
        <div class="stat"><h2>${mine.length}</h2><p class="muted">Proposals Sent</p></div>
        <div class="stat"><h2>${mine.filter(x => x.status === 'Accepted').length}</h2><p class="muted">Accepted</p></div>
        <div class="stat"><h2>${rt.isNew ? '—' : rt.avg + '★'}</h2><p class="muted">Your Rating</p></div></div>
      <div class="tabs">${tabBtn('open', 'Open Projects')}${tabBtn('mine', 'My Proposals')}${tabBtn('profile', 'My Profile')}</div>${body}`;
  }
  root.onclick = e => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; draw(); return; }
    const c = e.target.closest('[data-chat]');
    if (c) return openChat(c.dataset.chat);
    const b = e.target.closest('[data-bid]'); if (!b) return;
    const p = load('sb_projects', []).find(x => x.id === b.dataset.bid);
    openModal(`<h2>Submit Proposal</h2><p class="muted" style="margin-bottom:14px">${esc(p.title)} · Client budget ${money(p.budget)}</p>
      <form id="bidForm" novalidate>
        <div class="row"><div class="form-group"><label>Your Bid (₹)</label><input type="number" id="bAmount" min="100"></div>
        <div class="form-group"><label>Delivery (days)</label><input type="number" id="bDays" min="1"></div></div>
        <div class="form-group"><label>Cover Message</label><textarea id="bMsg" rows="4" placeholder="Why are you the best fit?"></textarea></div>
        <button class="btn btn-primary" style="width:100%">Send Proposal</button></form>`);
    $('#bidForm').addEventListener('submit', ev => {
      ev.preventDefault();
      const amount = Number($('#bAmount').value), days = Number($('#bDays').value), message = $('#bMsg').value.trim();
      if (!(amount >= 100)) return toast('Enter a valid bid amount', 'err');
      if (!(days >= 1)) return toast('Enter delivery days', 'err');
      if (message.length < 15) return toast('Message must be at least 15 characters', 'err');
      const props = load('sb_proposals', []);
      props.push({ id: uid(), projectId: p.id, projectTitle: p.title, freelancerId: u.id, freelancerName: u.name, amount, days, message, status: 'Pending' });
      save('sb_proposals', props);
      notify(p.clientId, `📩 New proposal from ${u.name} on "${p.title}"`);
      closeModal(); toast('Proposal sent!'); draw();
    });
  };
  root.onsubmit = e => {
    if (e.target.id !== 'profileForm') return;
    e.preventDefault();
    const title = $('#pTitle').value.trim(), rate = Number($('#pRate').value), bio = $('#pBio').value.trim();
    const skills = $('#pSkills').value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
    const photo = $('#pPhoto').value.trim();
    if (title.length < 3) return toast('Enter your professional title', 'err');
    if (!skills.length) return toast('Add at least one skill', 'err');
    if (!(rate >= 100)) return toast('Rate must be at least ₹100/hour', 'err');
    if (bio.length < 20) return toast('Write at least 20 characters about yourself', 'err');
    if (photo && !/^https?:\/\//.test(photo)) return toast('Photo link must start with https://', 'err');
    const portfolio = [[$('#pt1').value, $('#pd1').value], [$('#pt2').value, $('#pd2').value]]
      .filter(x => x[0].trim()).map(x => ({ title: x[0].trim(), desc: x[1].trim() }));
    const profs = load('sb_profiles', []).filter(p => p.userId !== u.id);
    profs.push({ id: 'p_' + u.id, userId: u.id, name: u.name, title, category: $('#pCat').value, skills, rate, rating: 0, jobs: 0,
      location: $('#pLoc').value.trim() || 'India', bio, portfolio, photo });
    save('sb_profiles', profs);
    toast('Profile saved! Now visible in Find Freelancers'); draw();
  };
  draw();
}

/* ---------- LOGIN / SIGNUP ---------- */
function pageLogin() {
  let next = new URLSearchParams(location.search).get('next') || 'dashboard.html';
  if (!/^[\w-]+\.html$/.test(next)) next = 'dashboard.html';
  if (currentUser()) { location.href = next; return; }
  const forms = { login: $('#loginForm'), signup: $('#signupForm') };
  $$('[data-tab]').forEach(t => t.onclick = () => {
    $$('[data-tab]').forEach(x => x.classList.toggle('active', x === t));
    forms.login.style.display = t.dataset.tab === 'login' ? 'block' : 'none';
    forms.signup.style.display = t.dataset.tab === 'signup' ? 'block' : 'none';
  });
  const startSession = u => { save('sb_session', { id: u.id, name: u.name, email: u.email, role: u.role }); location.href = next; };
  forms.login.addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#lEmail').value.trim().toLowerCase(), pass = $('#lPass').value;
    const u = load('sb_users', []).find(x => x.email === email && x.password === pass);
    if (!u) return toast('Wrong email or password', 'err');
    startSession(u);
  });
  forms.signup.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#sName').value.trim(), email = $('#sEmail').value.trim().toLowerCase();
    const pass = $('#sPass').value, pass2 = $('#sPass2').value, role = $('input[name=role]:checked').value;
    if (name.length < 3) return toast('Enter your full name', 'err');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast('Enter a valid email', 'err');
    if (pass.length < 6) return toast('Password must be at least 6 characters', 'err');
    if (pass !== pass2) return toast('Passwords do not match', 'err');
    const users = load('sb_users', []);
    if (users.some(x => x.email === email)) return toast('Email already registered', 'err');
    const u = { id: uid(), name, email, password: pass, role };
    users.push(u); save('sb_users', users);
    toast('Account created!'); setTimeout(() => startSession(u), 700);
  });
}

/* ---------- router ---------- */
document.addEventListener('DOMContentLoaded', () => {
  addFavicon(); initBg(); renderNav(); renderFooter();
  const pages = { home: pageHome, freelancers: pageFreelancers, post: pagePost, dashboard: pageDashboard, login: pageLogin };
  (pages[document.body.dataset.page] || (() => {}))();
  observeReveal();
  new MutationObserver(observeReveal).observe(document.body, { childList: true, subtree: true });
});
