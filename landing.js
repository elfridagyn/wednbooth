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
