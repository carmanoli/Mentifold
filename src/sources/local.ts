import { allowed, supported } from "@/privacy/access";

export type Directory = FileSystemDirectoryHandle & {
  queryPermission(options: {mode:"read"}): Promise<PermissionState>;
  requestPermission(options: {mode:"read"}): Promise<PermissionState>;
  values(): AsyncIterable<FileSystemHandle>;
};
type Browser = { showDirectoryPicker?: (options:{mode:"read"})=>Promise<Directory> };
export function canPick(browser: Browser) {
  return typeof browser.showDirectoryPicker === "function";
}
export async function pick(browser: Browser, roots: Directory[]) {
  if (!browser.showDirectoryPicker) throw Error("Import files instead.");
  const root = await browser.showDirectoryPicker({mode:"read"});
  if (!allowed(root.name)) throw Error("Excluded folder.");
  for (const other of roots) {
    if (await root.isSameEntry(other) || await root.resolve(other) || await other.resolve(root))
      throw Error("Overlapping folders. Choose a separate folder.");
  }
  return root;
}

export type Source = {
  id:string;
  name:string;
  kind:"folder"|"import"|"example";
  mode:"read";
  sync:"off";
  status:"ready"|"paused"|"offline"|"disconnected";
  root?:Directory;
  files?:File[];
  paths:string[];
};

export async function check(root: Directory, reconnect=false) {
  const state = reconnect ? await root.requestPermission({mode:"read"}) :
    await root.queryPermission({mode:"read"});
  if (state !== "granted") throw Error("Reconnect required.");
}

export async function index(source: Source):Promise<string[]> {
  if (source.status !== "ready") throw Error("Inactive source.");
  if (!source.root) return (source.files ?? []).map(file=>file.name).filter(supported);
  await check(source.root);
  const paths:string[]=[];
  async function visit(dir:Directory, prefix:string) {
    for await (const entry of dir.values()) {
      if (!allowed(entry.name)) continue;
      const path=prefix+entry.name;
      if (entry.kind==="directory") {
        paths.push(path+"/");
        await visit(entry as Directory,path+"/");
      } else if (supported(entry.name)) paths.push(path);
    }
  }
  await visit(source.root,"");
  return paths.sort();
}

export async function openFile(source:Source,path:string) {
  const parts=path.split("/");
  const name=parts.pop()!;
  if (source.status!=="ready" || !source.paths.includes(path) ||
      !parts.every(allowed) || !supported(name)) throw Error("Unavailable resource.");
  if (!source.root) {
    const file=source.files?.find(f=>f.name===path);
    if (!file) throw Error("Missing file.");
    return file;
  }
  await check(source.root);
  let dir:FileSystemDirectoryHandle=source.root;
  for (const part of parts) dir=await dir.getDirectoryHandle(part);
  return (await dir.getFileHandle(name)).getFile();
}
