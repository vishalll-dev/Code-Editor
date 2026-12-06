import { useEffect, useState, useCallback, useRef } from "react";
import * as fs from "./fsOps";
import FileIcon from "./fileIcons";
import { getLanguageName } from "./fileMeta";

export default function App() {
  const [rootNode, setRootNode] = useState(null);
  const [kids, setKids] = useState({});
  const [open, setOpen] = useState({});
  const [sel, setSel] = useState(null);
  const [tabs, setTabs] = useState([]); // {node, text, dirty}
  const [active, setActive] = useState(null); // path
  const [clip, setClip] = useState(null); // {node, cut}
  const [msg, setMsg] = useState("");
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [installEvt, setInstallEvt] = useState(() => window.__deferredInstallPrompt || null);
  const [isStandalone, setIsStandalone] = useState(() =>
    window.matchMedia("(display-mode: standalone)").matches
  );
  const gutterRef = useRef(null);
  const editorRef = useRef(null);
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

  const tab = tabs.find((t) => t.node.path === active);

  useEffect(() => {
    document.title = tab
      ? `${tab.dirty ? "● " : ""}${tab.node.name} — Vishal Code Editor`
      : "Vishal Code Editor";
  }, [tab]);

  const load = useCallback(async (dir) => {
    const list = await fs.list(dir);
    setKids((k) => ({ ...k, [dir.path]: list }));
  }, []);

  const run = async (fn) => {
    try {
      await fn();
      setMsg("");
    } catch (e) {
      if (e.name !== "AbortError") setMsg(e.message);
    }
  };

  const pickFolder = () =>
    run(async () => {
      const handle = await window.showDirectoryPicker({ mode: "readwrite" });
      const node = { name: handle.name, kind: "directory", handle, parent: null, path: "" };
      setRootNode(node);
      setKids({});
      setOpen({ "": true });
      setTabs([]);
      setActive(null);
      setSel(null);
      setClip(null);
      await load(node);
    });

  const targetDir = () => (sel ? (sel.kind === "directory" ? sel : sel.parent) : rootNode);

  const closeUnder = (path) => {
    setTabs((t) => t.filter((x) => x.node.path !== path && !x.node.path.startsWith(path + "/")));
    setActive((cur) => (cur && (cur === path || cur.startsWith(path + "/")) ? null : cur));
  };

  const refresh = async (dir) => {
    setOpen((o) => ({ ...o, [dir.path]: true }));
    await load(dir);
  };

  const openFile = (node) =>
    run(async () => {
      if (tabs.some((t) => t.node.path === node.path)) {
        setActive(node.path);
        setCursor({ line: 1, col: 1 });
        return;
      }
      const size = (await node.handle.getFile()).size;
      if (size > 2 * 1024 * 1024 && !confirm("File is larger than 2MB. Open anyway?")) return;
      const text = await fs.readText(node.handle);
      setTabs((t) => [...t, { node, text, dirty: false }]);
      setActive(node.path);
      setCursor({ line: 1, col: 1 });
    });

  const click = (node) => {
    setSel(node);
    if (node.kind === "directory") {
      const isOpen = !open[node.path];
      setOpen((o) => ({ ...o, [node.path]: isOpen }));
      if (isOpen) run(() => load(node));
    } else {
      openFile(node);
    }
  };

  const save = () =>
    run(async () => {
      if (!tab) return;
      await fs.writeText(tab.node.handle, tab.text);
      setTabs((ts) => ts.map((t) => (t === tab ? { ...t, dirty: false } : t)));
    });

  const closeTab = (path) => {
    const t = tabs.find((x) => x.node.path === path);
    if (t?.dirty && !confirm("You have unsaved changes. Close this tab?")) return;
    const nextTabs = tabs.filter((x) => x.node.path !== path);
    setTabs(nextTabs);
    if (active === path) {
      setActive(nextTabs.length ? nextTabs[nextTabs.length - 1].node.path : null);
    }
  };

  const create = (kind) =>
    run(async () => {
      const dir = targetDir();
      const name = prompt(kind === "file" ? "New file name:" : "New folder name:");
      if (!name) return;
      if ((await fs.names(dir.handle)).has(name)) throw new Error("An item with this name already exists");
      await (kind === "file" ? fs.createFile : fs.createFolder)(dir.handle, name);
      await refresh(dir);
    });

  const rename = () =>
    run(async () => {
      if (!sel || !sel.parent) return;
      const name = prompt("New name:", sel.name);
      if (!name || name === sel.name) return;
      if ((await fs.names(sel.parent.handle)).has(name)) throw new Error("An item with this name already exists");
      await fs.copyEntry(sel.handle, sel.parent.handle, name);
      await fs.remove(sel.parent.handle, sel.name);
      closeUnder(sel.path);
      setSel(null);
      await refresh(sel.parent);
    });

  const del = () =>
    run(async () => {
      if (!sel || !sel.parent) return;
      if (!confirm(`Delete "${sel.name}"?${sel.kind === "directory" ? " (including all nested files)" : ""}`)) return;
      await fs.remove(sel.parent.handle, sel.name);
      closeUnder(sel.path);
      const p = sel.parent;
      setSel(null);
      await refresh(p);
    });

  const paste = () =>
    run(async () => {
      if (!clip) return;
      const { node, cut } = clip;
      const dest = targetDir();
      if (node.kind === "directory" && (dest.path === node.path || dest.path.startsWith(node.path + "/")))
        throw new Error("Cannot paste a folder inside itself");
      if (cut && dest.path === node.parent.path) return setClip(null);
      const name = await fs.uniqueName(dest.handle, node.name);
      await fs.copyEntry(node.handle, dest.handle, name);
      if (cut) {
        await fs.remove(node.parent.handle, node.name);
        closeUnder(node.path);
        setClip(null);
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

  const updateCursor = (el) => {
    if (!el) return;
    const pos = el.selectionStart || 0;
    const upToCursor = el.value.slice(0, pos);
    const lines = upToCursor.split("\n");
    setCursor({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  const syncScroll = () => {
    if (gutterRef.current && editorRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  };

  const tree = (dir, depth) =>
    (kids[dir.path] || []).map((n) => {
      const isDir = n.kind === "directory";
      const isOpen = !!open[n.path];
      return (
        <div key={n.path}>
          <div
            className={
              "row" +
              (sel?.path === n.path ? " sel" : "") +
              (clip?.cut && clip.node.path === n.path ? " cut" : "")
            }
            style={{ paddingLeft: 10 + depth * 14 }}
            onClick={() => click(n)}
            title={n.path}
          >
            <span className={"chev" + (isDir ? "" : " hidden") + (isOpen ? " open" : "")}>
              <svg viewBox="0 0 12 12" width="11" height="11" fill="none">
                <path d="m4.2 2.5 3.6 3.5-3.6 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <FileIcon name={n.name} kind={n.kind} isOpen={isOpen} />
            <span className="row-name">{n.name}</span>
          </div>
          {isDir && isOpen && tree(n, depth + 1)}
        </div>
      );
    });

  const edit = (text) => setTabs((ts) => ts.map((t) => (t === tab ? { ...t, text, dirty: true } : t)));
  const lineCount = tab ? tab.text.split("\n").length : 0;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="brand-icon" src="/icon-192.png" alt="" />
          <span className="brand-title">Vishal Code Editor</span>
          {rootNode && <span className="workspace-pill">{rootNode.name}</span>}
        </div>
        <div className="topbar-actions">
          {!isStandalone && installEvt && (
            <button className="install" onClick={install}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none">
                <path d="M8 2.2v7.6m0 0-3-3m3 3 3-3M2.8 11.8v1.1a1.1 1.1 0 0 0 1.1 1.1h8.2a1.1 1.1 0 0 0 1.1-1.1v-1.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Install on Desktop
            </button>
          )}
        </div>
      </header>

      {!supported && (
        <div className="warn">
          This browser does not support the File System Access API. Please use Chrome or Edge on desktop.
        </div>
      )}
      {msg && (
        <div className="warn">
          <span>{msg}</span>
          <button className="warn-close" onClick={() => setMsg("")} aria-label="Dismiss">×</button>
        </div>
      )}

      <div className="main">
        <aside tabIndex={0} onKeyDown={onKey}>
          <div className="aside-head">
            <span className="aside-title">EXPLORER</span>
            <button className="open-btn" onClick={pickFolder} title="Open Local Folder">
              Open Folder
            </button>
          </div>

          {rootNode && (
            <div className="bar">
              <button onClick={() => create("file")} title="New File">＋ File</button>
              <button onClick={() => create("folder")} title="New Folder">＋ Folder</button>
              <button onClick={rename} disabled={!sel?.parent} title="Rename (F2)">Rename</button>
              <button onClick={del} disabled={!sel?.parent} title="Delete (Del)" className="danger">Delete</button>
              <button onClick={() => sel?.parent && setClip({ node: sel, cut: false })} disabled={!sel?.parent} title="Copy (Ctrl+C)">Copy</button>
              <button onClick={() => sel?.parent && setClip({ node: sel, cut: true })} disabled={!sel?.parent} title="Cut (Ctrl+X)">Cut</button>
              <button onClick={paste} disabled={!clip} title="Paste (Ctrl+V)">Paste</button>
            </div>
          )}

          <div className="tree-scroll">
            {rootNode ? (
              <>
                <div className={"row root" + (!sel ? " sel" : "")} onClick={() => setSel(null)}>
                  <FileIcon name={rootNode.name} kind="directory" isOpen={true} />
                  <span className="row-name">{rootNode.name.toUpperCase()}</span>
                </div>
                {tree(rootNode, 0)}
              </>
            ) : (
              <div className="empty-explorer">
                <p className="hint">No folder opened yet. Choose a local project folder to browse and edit files.</p>
                <button className="primary-btn" onClick={pickFolder}>
                  Choose Folder
                </button>
              </div>
            )}
          </div>
        </aside>

        <section className="editor-pane">
          <div className="tabs">
            <div className="tabs-list">
              {tabs.map((t) => (
                <div
                  key={t.node.path}
                  className={"tab" + (t.node.path === active ? " on" : "")}
                  onClick={() => {
                    setActive(t.node.path);
                    setCursor({ line: 1, col: 1 });
                  }}
                  title={t.node.path}
                >
                  <FileIcon name={t.node.name} kind="file" />
                  <span className="tab-name">{t.node.name}</span>
                  {t.dirty && <span className="dirty-dot" title="Unsaved changes" />}
                  <span
                    className="x"
                    title="Close tab"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(t.node.path);
                    }}
                  >
                    ×
                  </span>
                </div>
              ))}
            </div>
            {tab && (
              <button
                className={"save" + (tab.dirty ? " unsaved" : "")}
                onClick={save}
                title="Save (Ctrl+S)"
              >
                {tab.dirty ? "Save Changes" : "Saved"}
              </button>
            )}
          </div>

          {tab && (
            <div className="breadcrumb">
              <span className="bc-root">{rootNode?.name}</span>
              {tab.node.path.split("/").map((part, idx, arr) => (
                <span key={idx} className="bc-seg">
                  <span className="bc-sep">/</span>
                  {idx === arr.length - 1 ? (
                    <span className="bc-file">
                      <FileIcon name={part} kind="file" />
                      <span>{part}</span>
                    </span>
                  ) : (
                    <span>{part}</span>
                  )}
                </span>
              ))}
              <span className="lang-pill">{getLanguageName(tab.node.name)}</span>
            </div>
          )}

          {tab ? (
            <div className="editor-wrap">
              <div className="gutter" ref={gutterRef} aria-hidden="true">
                {Array.from({ length: lineCount }, (_, i) => (
                  <div
                    key={i + 1}
                    className={"gutter-line" + (cursor.line === i + 1 ? " cur" : "")}
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                ref={editorRef}
                wrap="off"
                spellCheck={false}
                value={tab.text}
                onScroll={syncScroll}
                onClick={(e) => updateCursor(e.target)}
                onKeyUp={(e) => updateCursor(e.target)}
                onChange={(e) => {
                  edit(e.target.value);
                  updateCursor(e.target);
                }}
                onKeyDown={(e) => {
                  if (e.ctrlKey && e.key === "s") {
                    e.preventDefault();
                    save();
                  }
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const el = e.target;
                    const { selectionStart: s, selectionEnd: en, value } = el;
                    edit(value.slice(0, s) + "  " + value.slice(en));
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = s + 2;
                      updateCursor(el);
                    });
                  }
                }}
              />
            </div>
          ) : (
            <div className="empty">
              <div className="empty-card">
                <img className="empty-logo" src="/icon-192.png" alt="" />
                <h2>Vishal Code Editor</h2>
                <p>
                  {rootNode
                    ? "Select any file from the explorer to start editing."
                    : "Open a local folder to browse, create, and edit files directly."}
                </p>
                {!rootNode && (
                  <button className="primary-btn" onClick={pickFolder}>
                    Open Local Folder
                  </button>
                )}
                <div className="shortcuts">
                  <span><kbd>Ctrl</kbd>+<kbd>S</kbd> Save</span>
                  <span><kbd>F2</kbd> Rename</span>
                  <span><kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>X</kbd>/<kbd>V</kbd> File Ops</span>
                  <span><kbd>Del</kbd> Delete</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <footer className="statusbar">
        <div className="status-left">
          <span className="status-item">
            <span className="status-dot" />
            {rootNode ? rootNode.name : "No Workspace"}
          </span>
          {clip && (
            <span className="status-item clip-badge">
              {clip.cut ? "Cut:" : "Copied:"} {clip.node.name}
            </span>
          )}
        </div>
        <div className="status-right">
          {tab ? (
            <>
              <span className="status-item">Ln {cursor.line}, Col {cursor.col}</span>
              <span className="status-item">{lineCount} lines</span>
              <span className="status-item">{getLanguageName(tab.node.name)}</span>
              <span className="status-item">UTF-8</span>
              <span className={"status-item " + (tab.dirty ? "status-dirty" : "status-clean")}>
                {tab.dirty ? "● Modified" : "✓ Saved"}
              </span>
            </>
          ) : (
            <span className="status-item">Ready</span>
          )}
        </div>
      </footer>
    </div>
  );
}
