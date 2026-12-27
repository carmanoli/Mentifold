import type {Vault} from "@/knowledge/model";

export function nextRevision(current:Vault|undefined, draft:Vault) {
  if ((current?.revision ?? 0)!==draft.revision) throw Error("Conflict");
  return {...draft,revision:draft.revision+1};
}

export function transaction(draft?:Vault):Promise<Vault|undefined> {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("learning-vault",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("workspace");
    request.onerror=()=>reject();
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction("workspace",draft?"readwrite":"readonly");
      const store=tx.objectStore("workspace");
      const read=store.get("vault");
      let result:Vault|undefined;
      read.onsuccess=()=>{
        result=read.result;
        if (draft) {
          try {
            result=nextRevision(result,draft);
            store.put(result,"vault");
          } catch { tx.abort(); }
        }
      };
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject();
      db.close();
    };
  });
}
