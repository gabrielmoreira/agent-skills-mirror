/* Optional local folder access. The generated tree remains available as a fallback. */
(function () {
  const tree = document.querySelector('.file-tree');
  if (!tree || !window.showDirectoryPicker || !window.indexedDB || location.protocol !== 'file:') return;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '连接 output 文件夹';
  button.style.cssText = 'margin:8px 12px;padding:5px 8px;cursor:pointer';
  tree.before(button);
  let handle = null, busy = false;
  const db = new Promise((resolve, reject) => {
    const request = indexedDB.open('academic-translation-folders', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('folders');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  async function saved(mode, value) {
    const database = await db;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('folders', mode === 'put' ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('folders');
      const request = mode === 'put' ? store.put(value, 'output') : store.get('output');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function scan(dir) {
    const folders = [], files = [];
    for await (const entry of dir.values()) {
      if (entry.kind === 'directory') {
        const children = await scan(entry);
        if (children.folders.length || children.files.length) folders.push({name: entry.name, children});
      } else if (/\.html?$/i.test(entry.name)) files.push(entry.name);
    }
    folders.sort((a,b) => a.name.localeCompare(b.name));
    files.sort((a,b) => a.localeCompare(b));
    return {folders, files};
  }
  function render(node, parts, openPaths) {
    const ul = document.createElement('ul'); ul.className = 'file-tree-group'; ul.setAttribute('role', 'group');
    for (const folder of node.folders) {
      const path = [...parts, folder.name], li = document.createElement('li'), details = document.createElement('details');
      li.className = 'file-tree-folder'; details.open = openPaths.has(path.join('/'));
      const summary = document.createElement('summary');
      summary.innerHTML = '<span class="file-tree-chevron" aria-hidden="true"><i class="fa-solid fa-angle-down"></i></span><span class="file-tree-icon folder-icon" aria-hidden="true"><i class="fa-solid fa-folder-open folder-open-icon"></i><i class="fa-solid fa-folder folder-closed-icon"></i></span>';
      const name = document.createElement('span'); name.className = 'file-tree-name'; name.textContent = folder.name; summary.append(name);
      details.dataset.path = path.join('/'); details.append(summary, render(folder.children, path, openPaths)); li.append(details); ul.append(li);
    }
    for (const file of node.files) {
      const partsAll = [...parts, file], li = document.createElement('li'), a = document.createElement('a');
      const path = location.pathname, marker = path.toLowerCase().lastIndexOf('/output/');
      if (marker < 0) continue;
      const base = new URL(path.slice(0, marker + 8), location.origin === 'null' ? 'file:///' : location.origin);
      a.href = new URL(partsAll.map(encodeURIComponent).join('/'), base).href;
      a.title = 'output/' + partsAll.join('/'); a.setAttribute('role','treeitem');
      li.className = 'file-tree-file' + (a.href === location.href ? ' current' : '');
      if (a.href === location.href) a.setAttribute('aria-current', 'page');
      a.innerHTML = '<span class="file-tree-indent" aria-hidden="true"></span><span class="file-tree-icon html-icon" aria-hidden="true"><i class="fa-solid fa-file-code"></i></span>';
      const label = document.createElement('span'); label.className = 'file-tree-name'; label.textContent = file; a.append(label); li.append(a); ul.append(li);
    }
    return ul;
  }
  async function refresh() {
    if (!handle || busy || await handle.queryPermission({mode:'read'}) !== 'granted') return;
    busy = true;
    try {
      const open = new Set();
      tree.querySelectorAll('.file-tree-folder details[open]').forEach(d => open.add(d.dataset.path || Array.from(d.querySelectorAll(':scope > summary .file-tree-name')).map(x => x.textContent).join('')));
      const result = await scan(handle);
      const root = tree.querySelector('.file-tree-root-folder');
      const old = root.querySelector(':scope > .file-tree-group');
      if (old) old.replaceWith(render(result, [], open));
      button.textContent = '更新目录 / 更换文件夹';
    } catch (e) { button.textContent = '重新连接 output 文件夹'; }
    finally { busy = false; }
  }
  button.addEventListener('click', async () => {
    try {
      const selected = await window.showDirectoryPicker({mode:'read'});
      if (selected.name.toLowerCase() !== 'output') { alert('请选择学案所在的 output 文件夹。'); return; }
      const path = decodeURIComponent(location.pathname);
      const marker = path.toLowerCase().lastIndexOf('/output/');
      if (marker < 0) return;
      const parts = path.slice(marker + 8).split('/');
      try {
        let current = selected;
        for (const part of parts.slice(0, -1)) current = await current.getDirectoryHandle(part);
        await current.getFileHandle(parts[parts.length - 1]);
      } catch (_) { alert('请选择包含当前学案的 output 文件夹。'); return; }
      handle = selected; await saved('put', handle); await refresh();
    } catch (e) { if (e.name !== 'AbortError') button.textContent = '连接失败，请重试'; }
  });
  saved('get').then(async value => {
    if (!value) return;
    handle = value;
    if (await handle.queryPermission({mode:'read'}) === 'granted') await refresh();
    else button.textContent = '重新连接 output 文件夹';
  }).catch(() => {});
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
})();
