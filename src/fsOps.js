// File System Access API helpers (Chrome / Edge)
export async function list(dirNode) {
  const out = [];
  for await (const [name, handle] of dirNode.handle.entries()) {
    out.push({
      name,
      kind: handle.kind,
      handle,
      parent: dirNode,
      path: dirNode.path ? `${dirNode.path}/${name}` : name,
    });
  }
  return out.sort((a, b) =>
    a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "directory" ? -1 : 1
  );
}

export async function readText(fileHandle) {
  return (await fileHandle.getFile()).text();
}

export async function writeText(fileHandle, text) {
  const w = await fileHandle.createWritable();
  await w.write(text);
  await w.close();
}

export const createFile = (dir, name) => dir.getFileHandle(name, { create: true });
export const createFolder = (dir, name) => dir.getDirectoryHandle(name, { create: true });
export const remove = (parentDir, name) => parentDir.removeEntry(name, { recursive: true });

export async function names(dir) {
  const s = new Set();
  for await (const [n] of dir.entries()) s.add(n);
  return s;
}

export async function uniqueName(dir, name) {
  const taken = await names(dir);
  if (!taken.has(name)) return name;
  const i = name.lastIndexOf(".");
  const base = i > 0 ? name.slice(0, i) : name;
  const ext = i > 0 ? name.slice(i) : "";
  let c = 1, n;
  do { n = `${base} copy${c > 1 ? " " + c : ""}${ext}`; c++; } while (taken.has(n));
  return n;
}

// Recursive copy (file ya folder). Move/rename = copy + remove.
export async function copyEntry(src, destDir, newName) {
  if (src.kind === "file") {
    const f = await src.getFile();
    const h = await destDir.getFileHandle(newName, { create: true });
    const w = await h.createWritable();
    await w.write(f);
    await w.close();
  } else {
    const d = await destDir.getDirectoryHandle(newName, { create: true });
    for await (const [n, h] of src.entries()) await copyEntry(h, d, n);
  }
}