(function(){
  // Pupil mata mengikuti kursor / sentuhan
  var pupils = document.querySelectorAll('.eye i');
  function look(x, y){
    pupils.forEach(function(p){
      var r = p.parentElement.getBoundingClientRect();
      var dx = x - (r.left + r.width/2), dy = y - (r.top + r.height/2);
      var d = Math.hypot(dx, dy) || 1, m = r.width * 0.2;
      p.style.transform = 'translate(' + (dx/d*m) + 'px,' + (dy/d*m) + 'px)';
    });
  }
  setInterval(function(){
    var eyes=document.querySelectorAll('.eye');
    eyes.forEach(function(e){e.classList.add('blink')});
    setTimeout(function(){eyes.forEach(function(e){e.classList.remove('blink')})},150);
  },3600);
  window.addEventListener('pointermove', function(e){ look(e.clientX, e.clientY); });

  var modeTabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][aria-controls]'));
  modeTabs.forEach(function(tab, index){
    tab.addEventListener('click', function(){ activateModeTab(index, false); });
    tab.addEventListener('keydown', function(e){
      var nextIndex = index;
      if (e.key === 'ArrowRight') nextIndex = (index + 1) % modeTabs.length;
      else if (e.key === 'ArrowLeft') nextIndex = (index + modeTabs.length - 1) % modeTabs.length;
      else if (e.key === 'Home') nextIndex = 0;
      else if (e.key === 'End') nextIndex = modeTabs.length - 1;
      else return;
      e.preventDefault();
      activateModeTab(nextIndex, true);
    });
  });
  function activateModeTab(index, moveFocus){
    modeTabs.forEach(function(tab, tabIndex){
      var selected = tabIndex === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
    if (moveFocus) modeTabs[index].focus();
  }

  // Hitung mundur hero lalu 4 foto terisi satu per satu
  var stage = document.getElementById('stage');
  var count = stage.querySelector('.count');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { stage.classList.add('is-live'); count.textContent = '✓'; return; }
  var n = 3;
  var t = setInterval(function(){
    n--;
    if (n > 0) { count.textContent = n; }
    else { clearInterval(t); stage.classList.add('is-live'); count.textContent = '✓'; }
  }, 300);
})();

(function () {
  const grid = document.getElementById('insta-grid');
  if (!grid) return;

  // Isi dengan URL feed dari Behold.so (contoh: https://feeds.behold.so/XXXXXXXX)
  const FEED_URL = 'https://feeds.behold.so/WVs9TgO0F1jantRngWID';
  const PROFILE = 'https://instagram.com/wednbooth';
  const LIMIT = 8;

  function showFallback() {
    grid.innerHTML = '';
    ['Say cheese ✦', 'Keep the memories ✦', 'Strike a pose ✦', 'See us on Instagram ✦'].forEach(t => {
      const a = document.createElement('a');
      a.className = 'insta-card placeholder';
      a.href = PROFILE; a.target = '_blank'; a.rel = 'noreferrer';
      a.textContent = t;
      grid.appendChild(a);
    });
  }

  function render(posts) {
    grid.innerHTML = '';
    posts.slice(0, LIMIT).forEach(p => {
      const img = p.sizes?.medium?.mediaUrl || p.thumbnailUrl || p.mediaUrl;
      if (!img) return;
      const a = document.createElement('a');
      a.className = 'insta-card';
      a.href = p.permalink; a.target = '_blank'; a.rel = 'noreferrer';

      const im = document.createElement('img');
      im.src = img; im.loading = 'lazy'; im.decoding = 'async';
      im.alt = (p.caption || 'Instagram post from @wednbooth').slice(0, 120);
      a.appendChild(im);

      if (p.mediaType === 'VIDEO' || p.mediaType === 'CAROUSEL_ALBUM') {
        const b = document.createElement('span');
        b.className = 'badge';
        b.textContent = p.mediaType === 'VIDEO' ? 'Reel' : 'Album';
        a.appendChild(b);
      }
      if (p.caption) {
        const c = document.createElement('span');
        c.className = 'cap';
        c.textContent = p.caption;
        a.appendChild(c);
      }
      grid.appendChild(a);
    });
    if (!grid.children.length) showFallback();
  }

  if (!FEED_URL) { showFallback(); return; }

  fetch(FEED_URL)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => render(Array.isArray(d) ? d : (d.posts || [])))
    .catch(showFallback);
})();
