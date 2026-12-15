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

  const primaryTabs = document.querySelectorAll('[data-primary-tab]');
  const workspaces = document.querySelectorAll('[data-workspace-panel]');
  const TAB_STATE_KEY = 'wb-layoutframe-active-tab';

  function selectSubtab(workspaceName, subtabName) {
    const workspace = [...workspaces].find(panel => panel.dataset.workspacePanel === workspaceName);
    if (!workspace) return;
    workspace.querySelectorAll('[data-subtab]').forEach(tab => {
      tab.setAttribute('aria-selected', String(tab.dataset.subtab === subtabName));
    });
    workspace.querySelectorAll('[data-subpanel]').forEach(panel => {
      panel.hidden = panel.dataset.subpanel !== subtabName;
    });
  }

  function saveTabState(primaryName, subtabName) {
    const subTabs = {};
    workspaces.forEach(workspace => {
      const selected = workspace.querySelector('[data-subtab][aria-selected="true"]');
      if (selected) subTabs[workspace.dataset.workspacePanel] = selected.dataset.subtab;
    });
    if (subtabName) subTabs[primaryName] = subtabName;
    try {
      sessionStorage.setItem(TAB_STATE_KEY, JSON.stringify({
        primary: primaryName,
        subTabs,
        scrollY: window.scrollY
      }));
    } catch (error) {
      console.warn('Tab admin tidak dapat disimpan untuk pemulihan setelah refresh.', error);
    }
  }

  primaryTabs.forEach(tab => tab.addEventListener('click', () => {
    primaryTabs.forEach(primary => {
      primary.setAttribute('aria-selected', String(primary === tab));
    });
    workspaces.forEach(panel => {
      panel.hidden = panel.dataset.workspacePanel !== tab.dataset.primaryTab;
    });
    const activeWorkspace = [...workspaces].find(panel =>
      panel.dataset.workspacePanel === tab.dataset.primaryTab
    );
    if (activeWorkspace) {
      const selectedSubtab = activeWorkspace.querySelector('[data-subtab][aria-selected="true"]');
      selectSubtab(
        tab.dataset.primaryTab,
        selectedSubtab?.dataset.subtab || activeWorkspace.dataset.defaultSubtab
      );
      saveTabState(tab.dataset.primaryTab, selectedSubtab?.dataset.subtab);
    }
  }));
  workspaces.forEach(workspace => {
    const selected = workspace.querySelector('[data-subtab][aria-selected="true"]');
    selectSubtab(workspace.dataset.workspacePanel, selected?.dataset.subtab || workspace.dataset.defaultSubtab);
    workspace.querySelectorAll('[data-subtab]').forEach(tab => {
      tab.addEventListener('click', () => {
        selectSubtab(workspace.dataset.workspacePanel, tab.dataset.subtab);
        saveTabState(workspace.dataset.workspacePanel, tab.dataset.subtab);
      });
    });
  });

  try {
    const savedState = JSON.parse(sessionStorage.getItem(TAB_STATE_KEY) || 'null');
    const primary = [...primaryTabs].find(tab => tab.dataset.primaryTab === savedState?.primary);
    if (primary) {
      primary.click();
      const workspace = [...workspaces].find(panel => panel.dataset.workspacePanel === savedState.primary);
      const subtabName = savedState.subTabs?.[savedState.primary];
      const savedSubtab = [...(workspace?.querySelectorAll('[data-subtab]') || [])]
        .find(tab => tab.dataset.subtab === subtabName);
      if (savedSubtab) {
        selectSubtab(savedState.primary, subtabName);
        saveTabState(savedState.primary, subtabName);
      }
      if (Number.isFinite(savedState.scrollY)) {
        requestAnimationFrame(() => window.scrollTo(0, savedState.scrollY));
      }
    }
  } catch (error) {
    console.warn('Tab admin sebelumnya tidak dapat dipulihkan.', error);
  }

  window.addEventListener('pagehide', () => {
    const primary = [...primaryTabs].find(tab => tab.getAttribute('aria-selected') === 'true');
    if (primary) saveTabState(primary.dataset.primaryTab);
  });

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
    ['layoutCategory', 'frameLayoutCategory'].forEach(id => {
      const select = $(id);
      const selected = select.value;
      select.replaceChildren(...all.map(name => new Option(name, name)));
      if (all.includes(selected)) select.value = selected;
    });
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

  const STICKER_KEY = 'wb-sticker-categories';
  const stickerBase = ['Animals', 'Flowers', 'Stars', 'Love', 'Bows', 'Fish', 'Gems', 'Retro', 'Custom'];
  let customStickerCategories = [];
  try {
    const stored = JSON.parse(localStorage.getItem(STICKER_KEY) || '[]');
    if (Array.isArray(stored)) customStickerCategories = stored.filter(name =>
      typeof name === 'string' && name.trim() && name.length <= 30
    );
  } catch {
    $('stickerCategoryStatus').textContent = 'Kategori sticker tersimpan tidak dapat dibaca.';
  }

  function saveStickerCategories(categories) {
    try {
      localStorage.setItem(STICKER_KEY, JSON.stringify(categories));
      return true;
    } catch {
      $('stickerCategoryStatus').textContent = 'Kategori sticker tidak dapat disimpan di browser ini.';
      return false;
    }
  }

  function renderStickerCategories() {
    const all = [...stickerBase, ...customStickerCategories];
    const select = $('stickerAssetCategory');
    const selected = select.value || 'Custom';
    select.replaceChildren(...all.map(name => new Option(name, name)));
    select.value = all.includes(selected) ? selected : 'Custom';
    $('stickerCategoryList').replaceChildren(...all.map(name => {
      const li = document.createElement('li');
      li.textContent = name;
      if (customStickerCategories.includes(name)) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'btn danger';
        remove.textContent = 'Hapus';
        remove.addEventListener('click', () => {
          if (remove.textContent === 'Hapus') {
            remove.textContent = 'Yakin hapus?';
            return;
          }
          const updated = customStickerCategories.filter(category => category !== name);
          if (!saveStickerCategories(updated)) return;
          customStickerCategories = updated;
          $('stickerCategoryStatus').textContent = `Kategori "${name}" dihapus.`;
          renderStickerCategories();
        });
        li.appendChild(remove);
      }
      return li;
    }));
  }

  $('stickerCategoryForm').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('stickerCategoryName').value.trim();
    if (!name) return;
    if ([...stickerBase, ...customStickerCategories].some(category =>
      category.toLowerCase() === name.toLowerCase()
    )) {
      $('stickerCategoryStatus').textContent = 'Kategori sticker itu sudah ada.';
      return;
    }
    const updated = [...customStickerCategories, name];
    if (!saveStickerCategories(updated)) return;
    customStickerCategories = updated;
    $('stickerCategoryStatus').textContent = `Kategori "${name}" ditambahkan.`;
    event.target.reset();
    renderStickerCategories();
    $('stickerAssetCategory').value = name;
  });
  renderStickerCategories();
})();