/* 表情库补充：除了传图片，还能粘贴图片链接、导入 .txt（一行一个链接） */
(function () {
  'use strict';

  function lib() {
    try { if (typeof myStickerLibrary !== 'undefined' && Array.isArray(myStickerLibrary)) return myStickerLibrary; } catch (e) {}
    if (!window.myStickerLibrary) window.myStickerLibrary = [];
    return window.myStickerLibrary;
  }

  function save() {
    try {
      if (typeof throttledSaveData === 'function') throttledSaveData();
      else if (typeof window.throttledSaveData === 'function') window.throttledSaveData();
    } catch (e) {}
    try {
      if (window.localforage && typeof getStorageKey === 'function') {
        window.localforage.setItem(getStorageKey('myStickerLibrary'), lib());
      }
    } catch (e) {}
  }

  function refresh() {
    try {
      if (typeof renderComboContent === 'function') renderComboContent('my-sticker');
      else if (typeof renderMyStickerLibrary === 'function') renderMyStickerLibrary();
    } catch (e) {}
  }

  function splitUrls(text) {
    return String(text || '')
      .replace(/\uFEFF/g, '')
      .split(/[\s,;，；、|]+/)
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return /^https?:\/\//i.test(s); });
  }

  function addUrls(urls) {
    var arr = lib();
    var have = {};
    arr.forEach(function (s) { have[s] = 1; });
    var added = 0;
    urls.forEach(function (u) {
      if (!u || have[u]) return;
      have[u] = 1;
      arr.push(u);
      added++;
    });
    if (added) { save(); refresh(); }
    return added;
  }

  function toast(msg, type) {
    try {
      if (typeof showNotification === 'function') return showNotification(msg, type || 'success');
    } catch (e) {}
    console.log(msg);
  }

  /* 粘贴链接 */
  function askUrls() {
    var v = window.prompt('把图片链接粘进来（一行一个，或空格隔开都行）：', '');
    if (!v) return;
    var urls = splitUrls(v);
    if (!urls.length) return toast('没认出链接，要 http 或 https 开头的', 'error');
    var n = addUrls(urls);
    toast(n ? '✓ 加了 ' + n + ' 个表情' : '这些链接已经在库里了', n ? 'success' : 'warning');
  }

  /* 导入 txt */
  function pickTxt() {
    var inp = document.getElementById('my-sticker-txt-input');
    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'file';
      inp.id = 'my-sticker-txt-input';
      inp.accept = '.txt,.text,.csv,text/plain';
      inp.style.display = 'none';
      document.body.appendChild(inp);
      inp.addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        inp.value = '';
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var urls = splitUrls(ev.target.result);
          if (!urls.length) return toast('这个文件里没有找到链接', 'error');
          var n = addUrls(urls);
          toast(n ? '✓ 从文件里加了 ' + n + ' 个表情' : '文件里的链接都已经在库里了', n ? 'success' : 'warning');
        };
        reader.onerror = function () { toast('文件读取失败', 'error'); };
        reader.readAsText(f, 'UTF-8');
      });
    }
    inp.click();
  }

  /* 底部小菜单 */
  var mask = null;
  function closeMenu() { if (mask && mask.parentNode) mask.parentNode.removeChild(mask); mask = null; }

  function openMenu() {
    closeMenu();
    mask = document.createElement('div');
    mask.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.42);z-index:99999;display:flex;align-items:flex-end;justify-content:center;';
    mask.addEventListener('click', function (e) { if (e.target === mask) closeMenu(); });

    var sheet = document.createElement('div');
    sheet.style.cssText = 'width:100%;max-width:520px;background:var(--card-bg,#fff);border-radius:18px 18px 0 0;padding:10px 12px 22px;box-sizing:border-box;font-family:inherit;';

    var title = document.createElement('div');
    title.textContent = '添加表情';
    title.style.cssText = 'text-align:center;font-size:12.5px;color:var(--text-secondary);padding:8px 0 12px;';
    sheet.appendChild(title);

    function mkBtn(icon, text, sub, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;padding:14px 12px;margin-bottom:8px;border:none;border-radius:12px;background:var(--secondary-bg,#f5f5f5);color:var(--text-primary,#222);font-size:14px;cursor:pointer;text-align:left;font-family:inherit;';
      b.innerHTML = '<span style="width:22px;text-align:center;font-size:16px;">' + icon + '</span>' +
        '<span style="flex:1;"><span style="display:block;">' + text + '</span>' +
        (sub ? '<span style="display:block;font-size:11px;color:var(--text-secondary,#999);margin-top:2px;">' + sub + '</span>' : '') + '</span>';
      b.addEventListener('click', function () { closeMenu(); setTimeout(fn, 60); });
      return b;
    }

    sheet.appendChild(mkBtn('🖼', '从相册选图片', '一次可以选多张', function () {
      var inp = document.getElementById('my-sticker-quick-upload');
      if (inp) inp.click();
    }));
    sheet.appendChild(mkBtn('🔗', '粘贴图片链接', '一行一个，空格隔开也行', askUrls));
    sheet.appendChild(mkBtn('📄', '导入 .txt 文件', '每行一个图片链接', pickTxt));

    var cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = '取消';
    cancel.style.cssText = 'width:100%;padding:13px;border:none;border-radius:12px;background:transparent;color:var(--text-secondary,#888);font-size:14px;cursor:pointer;font-family:inherit;';
    cancel.addEventListener('click', closeMenu);
    sheet.appendChild(cancel);

    mask.appendChild(sheet);
    document.body.appendChild(mask);
  }

  function bind() {
    var btn = document.getElementById('sticker-add-btn');
    if (!btn || btn.__e11ExtraBound) return;
    btn.__e11ExtraBound = 1;
    btn.onclick = function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      openMenu();
    };
  }

  window.e11AddStickerMenu = openMenu;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
  setInterval(bind, 1200);
})();
