import { useEffect, useState, useCallback } from "react";
import * as fs from "./fsOps";

export default function App() {
  const [rootNode, setRootNode] = useState(null);
  const [kids, setKids] = useState({});
  const [open, setOpen] = useState({});
  const [sel, setSel] = useState(null);
  const [tabs, setTabs] = useState([]); // {node, text, dirty}
  const [active, setActive] = useState(null); // path
  const [clip, setClip] = useState(null); // {node, cut}
  const [msg, setMsg] = useState("");
  const [installEvt, setInstallEvt] = useState(() => window.__deferredInstallPrompt || null);
  const [isStandalone, setIsStandalone] = useState(() =>
    window.matchMedia("(display-mode: standalone)").matches
  );
  const supported = "showDirectoryPicker" in window;

  useEffect(() => {
    const syncPrompt = () => setInstallEvt(window.__deferredInstallPrompt || null);
    const done = () => {
      window.__deferredInstallPrompt = null;
      setInstallEvt(null);
      setIsStandalone(true);
    };
    const mq = window.matchMedia("(display-mode: standalone)");
    const onMq = (e) => setIsStandalone(e.matches);

    window.addEventListener("vcode-install-available", syncPrompt);
    window.addEventListener("appinstalled", done);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("vcode-install-available", syncPrompt);
      window.removeEventListener("appinstalled", done);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  const load = useCallback(async (dir) => {
    const list = await fs.list(dir);
    setKids((k) => ({ ...k, [dir.path]: list }));
  }, []);

  const run = async (fn) => {
    try { await fn(); setMsg(""); }
    catch (e) { if (e.name !== "AbortError") setMsg(e.message); }
  };

  const pickFolder = () => run(async () => {
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    const node = { name: handle.name, kind: "directory", handle, parent: null, path: "" };
    setRootNode(node); setKids({}); setOpen({ "": true });
    setTabs([]); setActive(null); setSel(null); setClip(null);
    await load(node);
  });

  const targetDir = () => (sel ? (sel.kind === "directory" ? sel : sel.parent) : rootNode);
  const closeUnder = (path) => {
    setTabs((t) => t.filter((x) => x.node.path !== path && !x.node.path.startsWith(path + "/")));
    setActive(null);
  };
  const refresh = async (dir) => { setOpen((o) => ({ ...o, [dir.path]: true })); await load(dir); };

  const openFile = (node) => run(async () => {
    if (tabs.some((t) => t.node.path === node.path)) return setActive(node.path);
    const size = (await node.handle.getFile()).size;
    if (size > 2 * 1024 * 1024 && !confirm("File badi hai (>2MB). Phir bhi kholni hai?")) return;
    const text = await fs.readText(node.handle);
    setTabs((t) => [...t, { node, text, dirty: false }]);
    setActive(node.path);
  });

  const click = (node) => {
    setSel(node);
    if (node.kind === "directory") {
      const isOpen = !open[node.path];
      setOpen((o) => ({ ...o, [node.path]: isOpen }));
      if (isOpen) run(() => load(node));
    } else openFile(node);
  };

  const save = () => run(async () => {
    const tab = tabs.find((t) => t.node.path === active);
    if (!tab) return;
    await fs.writeText(tab.node.handle, tab.text);
    setTabs((ts) => ts.map((t) => (t === tab ? { ...t, dirty: false } : t)));
  });

  const closeTab = (path) => {
    const t = tabs.find((x) => x.node.path === path);
    if (t?.dirty && !confirm("Unsaved changes hain. Close kare?")) return;
    setTabs((ts) => ts.filter((x) => x.node.path !== path));
    if (active === path) setActive(null);
  };

  const create = (kind) => run(async () => {
    const dir = targetDir();
    const name = prompt(kind === "file" ? "New file name:" : "New folder name:");
    if (!name) return;
    if ((await fs.names(dir.handle)).has(name)) throw new Error("Is naam ka item already hai");
    await (kind === "file" ? fs.createFile : fs.createFolder)(dir.handle, name);
    await refresh(dir);
  });

  const rename = () => run(async () => {
    if (!sel || !sel.parent) return;
    const name = prompt("New name:", sel.name);
    if (!name || name === sel.name) return;
    if ((await fs.names(sel.parent.handle)).has(name)) throw new Error("Is naam ka item already hai");
    await fs.copyEntry(sel.handle, sel.parent.handle, name);
    await fs.remove(sel.parent.handle, sel.name);
    closeUnder(sel.path); setSel(null);
    await refresh(sel.parent);
  });

  const del = () => run(async () => {
    if (!sel || !sel.parent) return;
    if (!confirm(`"${sel.name}" delete karna hai?${sel.kind === "directory" ? " (andar ki saari files bhi)" : ""}`)) return;
    await fs.remove(sel.parent.handle, sel.name);
    closeUnder(sel.path);
    const p = sel.parent; setSel(null);
    await refresh(p);
  });

  const paste = () => run(async () => {
    if (!clip) return;
    const { node, cut } = clip;
    const dest = targetDir();
    if (node.kind === "directory" && (dest.path === node.path || dest.path.startsWith(node.path + "/")))
      throw new Error("Folder ko apne andar paste nahi kar sakte");
    if (cut && dest.path === node.parent.path) return setClip(null);
    const name = await fs.uniqueName(dest.handle, node.name);
    await fs.copyEntry(node.handle, dest.handle, name);
    if (cut) {
      await fs.remove(node.parent.handle, node.name);
      closeUnder(node.path); setClip(null);
      await refresh(node.parent);
    }
    await refresh(dest);
  });

  const onKey = (e) => {
    if (e.ctrlKey && e.key === "c" && sel?.parent) setClip({ node: sel, cut: false });
    else if (e.ctrlKey && e.key === "x" && sel?.parent) setClip({ node: sel, cut: true });
    else if (e.ctrlKey && e.key === "v") paste();
    else if (e.key === "Delete") del();
    else if (e.key === "F2") rename();
  };

  const install = async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice;
    window.__deferredInstallPrompt = null;
    setInstallEvt(null);
  };

  const tree = (dir, depth) =>
    (kids[dir.path] || []).map((n) => (
      <div key={n.path}>
        <div
          className={"row" + (sel?.path === n.path ? " sel" : "") + (clip?.cut && clip.node.path === n.path ? " cut" : "")}
          style={{ paddingLeft: 8 + depth * 14 }}
          onClick={() => click(n)}
        >
          {n.kind === "directory" ? (open[n.path] ? "📂" : "📁") : "📄"} {n.name}
        </div>
        {n.kind === "directory" && open[n.path] && tree(n, depth + 1)}
      </div>
    ));

  const tab = tabs.find((t) => t.node.path === active);
  const edit = (text) => setTabs((ts) => ts.map((t) => (t === tab ? { ...t, text, dirty: true } : t)));

  return (
    <div className="app">
      <header>
        <b>Vishal Code Editor</b>
        {!isStandalone && installEvt && (
          <button className="install" onClick={install}>⬇ Install on Desktop</button>
        )}
      </header>
      {!supported && <div className="warn">Ye browser File System API support nahi karta. Chrome ya Edge use karo.</div>}
      {msg && <div className="warn">{msg}</div>}
      <div className="main">
        <aside tabIndex={0} onKeyDown={onKey}>
          <div className="bar">
            <button onClick={pickFolder} title="Open Folder">📂 Open</button>
            {rootNode && <>
              <button onClick={() => create("file")} title="New File">＋📄</button>
              <button onClick={() => create("folder")} title="New Folder">＋📁</button>
              <button onClick={rename} disabled={!sel?.parent} title="Rename (F2)">✏️</button>
              <button onClick={del} disabled={!sel?.parent} title="Delete">🗑</button>
              <button onClick={() => sel?.parent && setClip({ node: sel, cut: false })} disabled={!sel?.parent} title="Copy (Ctrl+C)">Copy</button>
              <button onClick={() => sel?.parent && setClip({ node: sel, cut: true })} disabled={!sel?.parent} title="Cut / Move (Ctrl+X)">Cut</button>
              <button onClick={paste} disabled={!clip} title="Paste (Ctrl+V)">Paste</button>
            </>}
          </div>
          {rootNode ? (
            <>
              <div className={"row root" + (!sel ? " sel" : "")} onClick={() => setSel(null)}>{rootNode.name.toUpperCase()}</div>
              {tree(rootNode, 0)}
            </>
          ) : <p className="hint">“Open” dabao aur apne laptop ka koi folder chuno.</p>}
        </aside>
        <section>
          <div className="tabs">
            {tabs.map((t) => (
              <div key={t.node.path} className={"tab" + (t.node.path === active ? " on" : "")} onClick={() => setActive(t.node.path)}>
                {t.node.name}{t.dirty && " ●"}
                <span className="x" onClick={(e) => { e.stopPropagation(); closeTab(t.node.path); }}>×</span>
              </div>
            ))}
            {tab && <button className="save" onClick={save}>💾 Save (Ctrl+S)</button>}
          </div>
          {tab ? (
            <textarea
              spellCheck={false}
              value={tab.text}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.ctrlKey && e.key === "s") { e.preventDefault(); save(); }
                if (e.key === "Tab") {
                  e.preventDefault();
                  const { selectionStart: s, selectionEnd: en, value } = e.target;
                  edit(value.slice(0, s) + "  " + value.slice(en));
                  requestAnimationFrame(() => { e.target.selectionStart = e.target.selectionEnd = s + 2; });
                }
              }}
            />
          ) : <div className="empty">Koi file open nahi hai</div>}
        </section>
      </div>
    </div>
  );
}