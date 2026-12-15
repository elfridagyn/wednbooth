(() => {
  const $ = id => document.getElementById(id);
  const password = $('adminPassword');
  const passwordToggle = $('passwordToggle');
  passwordToggle.addEventListener('click', () => {
    const showPassword = password.type === 'password';
    password.type = showPassword ? 'text' : 'password';
    passwordToggle.setAttribute('aria-pressed', String(showPassword));
    passwordToggle.setAttribute('aria-label', showPassword ? 'Sembunyikan password' : 'Tampilkan password');
  });

  const tabs = document.querySelectorAll('[data-tab]');
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
    document.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== tab.dataset.tab);
  }));

  $('layoutPng').addEventListener('change', e => {
    $('fileName').textContent = e.target.files[0]?.name || 'Klik atau tarik PNG ke sini';
  });
  $('layoutForm').addEventListener('reset', () => $('fileName').textContent = 'Klik atau tarik PNG ke sini');

  // Kosongkan nama file kalau PNG ditolak
  new MutationObserver(() => {
    if (!$('layoutPng').value) $('fileName').textContent = 'Klik atau tarik PNG ke sini';
  }).observe($('saveStatus'), { childList: true });

  // Cari dan hitung layout yang dirender layoutframe.js
  const list = $('savedLayouts');
  const filter = () => {
    const q = $('searchLayout').value.toLowerCase();
    list.querySelectorAll('.saved-layout').forEach(el => el.hidden = !el.textContent.toLowerCase().includes(q));
    $('layoutTotal').textContent = list.querySelectorAll('.saved-layout').length;
  };
  $('searchLayout').addEventListener('input', filter);
  new MutationObserver(filter).observe(list, { childList: true });

  // Kategori
  const KEY = 'wb-categories', base = ['Single', 'Strip', 'Grid'];
  let custom = [];
  try { custom = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}

  function render() {
    const all = [...base, ...custom];
    const selected = $('layoutCategory').value;
    $('layoutCategory').replaceChildren(...all.map(n => new Option(n, n)));
    if (all.includes(selected)) $('layoutCategory').value = selected;
    $('categoryList').replaceChildren(...all.map(name => {
      const li = document.createElement('li');
      li.textContent = name;
      if (custom.includes(name)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn danger';
        btn.textContent = 'Hapus';
        btn.onclick = () => {
          if (btn.textContent === 'Hapus') { btn.textContent = 'Yakin hapus?'; return; }
          custom = custom.filter(c => c !== name);
          save();
        };
        li.append(btn);
      }
      return li;
    }));
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(custom)); } catch {}
    render();
  }
  $('categoryForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('categoryName').value.trim();
    if (!name) return;
    if ([...base, ...custom].some(c => c.toLowerCase() === name.toLowerCase())) {
      $('categoryStatus').textContent = 'Kategori itu sudah ada.';
      return;
    }
    custom.push(name);
    $('categoryStatus').textContent = `Kategori "${name}" ditambahkan.`;
    e.target.reset();
    save();
  });
  render();
})();