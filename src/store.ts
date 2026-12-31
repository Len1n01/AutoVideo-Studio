import { check } from "./project.mjs";
type SavedScene = {
  text: string;
  start: number;
  length: number;
  motion?: string;
  file?: string;
};
export type Saved = Omit<ReturnType<typeof check>, "scenes"> & {
  scenes: SavedScene[];
};
// Media is stored apart from the edits, so typing never rewrites large files.
let opened: Promise<IDBDatabase> | undefined;
function open() {
  return (opened ??= new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("autovideo-studio", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("project");
      r.result.createObjectStore("files");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
}
export async function store(project: Saved, files: Map<string, File>) {
  const tx = (await open()).transaction(["project", "files"], "readwrite");
  const done = new Promise<void>((ok, no) => {
    tx.oncomplete = () => ok();
    tx.onabort = () => no(tx.error);
  });
  const media = tx.objectStore("files"),
    keys = media.getAllKeys();
  keys.onsuccess = () => {
    for (const [id, f] of files)
      if (!keys.result.includes(id)) media.put(f, id);
    for (const id of keys.result) if (!files.has(String(id))) media.delete(id);
    tx.objectStore("project").put(project, "current");
  };
  await done;
}
export async function restore() {
  const tx = (await open()).transaction(["project", "files"]);
  const read = <T>(r: IDBRequest<T>) =>
    new Promise<T>((ok, no) => {
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const [project, ids, blobs] = await Promise.all([
    read(tx.objectStore("project").get("current")),
    read(tx.objectStore("files").getAllKeys()),
    read<File[]>(tx.objectStore("files").getAll()),
  ]);
  if (!project) return;
  const files = new Map(ids.map((id, i) => [String(id), blobs[i]]));
  return { project: check(project, [...files.keys()]), files };
}
