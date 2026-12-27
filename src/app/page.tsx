"use client";

import { FolderPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {useEffect,useState} from "react";
import {initial,type Vault,type Resource,type Assessment} from "@/knowledge/model";
import {check,index,openFile,canPick,pick,type Source} from "@/sources/local";
import {supported} from "@/privacy/access";
import {transaction} from "@/storage/vault";
import {views,rows,type View} from "@/views/queries";
import {Branch} from "./explorer";
import {Reader} from "./reader";

type Selection={resource:Resource;file:File;topic:string};

export default function Page() {
  const [vault,setVault]=useState<Vault>();
  const [message,setMessage]=useState("Opening local workspace…");
  const [busy,setBusy]=useState(false);
  const [view,setView]=useState<View>("Topics");
  const [selected,select]=useState<Selection>();

  useEffect(()=>{
    transaction().then(async stored=>{
      const data=stored??initial();
      for (const s of data.sources) {
        if (s.root && s.status==="ready") {
          try { await check(s.root); } catch { s.status="offline"; }
        }
      }
      setVault(data);
      setMessage("");
    }).catch(()=>setMessage("Allow IndexedDB storage and reload to open this vault."));
  },[]);

  if (!vault) return <main role="status">{message}</main>;
  const v=vault;
  const browser=window as Parameters<typeof pick>[0];
  const list=rows(v,view);

  async function run(task:()=>Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await task(); }
    catch (error) {
      if (error instanceof DOMException && error.name==="AbortError") return;
      setMessage(error instanceof Error && !(error instanceof DOMException) ?
        error.message : "Access unavailable. Check permissions or import files.");
    } finally { setBusy(false); }
  }

  async function commit(draft:Vault) {
    const saved=await transaction(draft).catch(()=>{
      throw Error("Save failed. Check storage or reload if another tab changed the vault.");
    });
    setVault(saved);
  }

  async function replace(s:Source) {
    await commit({...v,sources:v.sources.map(old=>old.id===s.id?s:old)});
  }

  async function add(folder:boolean,files:File[]=[]) {
    const root=folder ? await pick(browser,v.sources.flatMap(s=>s.root?[s.root]:[])) : undefined;
    if (!root && (!files.length || files.some(f=>!supported(f.name)) ||
        new Set(files.map(f=>f.name)).size!==files.length))
      throw Error("Choose supported files with unique, non-sensitive names.");
    const source:Source={
      id:crypto.randomUUID(),kind:root?"folder":"import",
      name:root?.name??files[0].name+(files.length>1?" + "+(files.length-1):""),
      root,files:root?undefined:files,status:"ready",mode:"read",sync:"off",
      paths:files.map(f=>f.name)
    };
    await commit({...v,sources:[source,...v.sources]});
    setMessage(root?"Folder connected. Choose Manage source → Index names to list its contents.":"Files copied to this browser.");
  }

  async function access(s:Source,path?:string,reconnect=false) {
    let paths=s.paths;
    try {
      if (reconnect && s.root) await check(s.root,true);
      if (path) {
        const file=await openFile(s,path);
        select({file,resource:{sourceId:s.id,path},topic:s.name});
        return;
      }
      if (!reconnect) paths=await index(s);
    } catch {
      await replace({...s,status:"offline"});
      throw Error("Source unavailable. Check the drive and reconnect.");
    }
    await replace({...s,status:"ready",paths});
    setMessage(reconnect?"Reconnected. Index names to update the tree.":"Index updated.");
  }

  function review(itemId:string,result:Assessment["result"]) {
    const at=new Date().toISOString();
    void run(async()=>{
      await commit({...v,history:[{itemId,at,action:"review"},...v.history],
        assessments:[{itemId,at,result},...v.assessments]});
      setMessage("Review recorded in History.");
    });
  }

  return <>
    <header><strong>Learning Vault</strong><span>● Local only · Sync off</span></header>
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      <main>
        <aside inert={!!selected}>
          <h2>Partial Vaults</h2>
          <p>Each source stays in this browser.</p>
          {canPick(browser) ? <Button type="button" className="w-full" onClick={() => run(() => add(true))}>
            <FolderPlus aria-hidden="true" className="size-5" />
            Add Partial Vault
          </Button> : <p>Folder access unavailable. Import files below.</p>}
          <label>Import & index local copies
            <input type="file" multiple onChange={event=>{
              const files=Array.from(event.target.files??[]);
              event.target.value="";
              if (files.length) void run(()=>add(false,files));
            }}/>
          </label>
          {v.sources.map(s=><Branch key={s.id} source={s}
            change={next=>run(()=>replace(next))}
            select={path=>run(()=>access(s,path))}
            refresh={reconnect=>run(()=>access(s,undefined,reconnect))}
            remove={()=>{
              if(confirm("Remove this source and its local copies? Notes remain."))
                void run(()=>commit({...v,sources:v.sources.filter(x=>x.id!==s.id)}));
            }}/>)}
        </aside>
        <article>
          {selected ? <Reader {...selected} items={v.items} close={()=>select(undefined)}
            save={(item,to)=>run(async()=>{
              await commit({...v,items:[item,...v.items],links:to?
                [...v.links,{from:item.id,to,type:"related-to"}]:v.links});
              select(undefined);
              setView("Topics");
              setMessage("Note saved locally.");
            })}/> : <>
            <small>VIRTUAL VAULT · {v.items.length} NOTES</small>
            <h1>Study library</h1>
            <nav aria-label="Saved views">{views.map(name=>
              <button key={name} aria-pressed={name===view} onClick={()=>setView(name)}>{name}</button>)}</nav>
            {!list.length && <section className="card">
              <h2>{view==="Topics"?"Start with a source":"No entries yet"}</h2>
              <p>{({
                Topics:"Open Vectors.md for a guided exercise, or select a file and write your first note.",
                Objectives:"Add an exam objective when saving a note.",
                Related:"Choose a related note when saving another note.",
                Revision:"Mark a note for revision during review.",
                History:"Record a review to see it here."
              })[view]}</p>
            </section>}
            {list.map(({item,group},i)=>{
              const s=v.sources.find(x=>x.id===item.resource.sourceId);
              return <section key={item.id+i} className="card">
                <small>{view==="Related"?"Related to ":""}{group}</small>
                <h2>{item.title}</h2>
                <pre>{item.body}</pre>
                <button disabled={s?.status!=="ready" || !s.paths.includes(item.resource.path)}
                  onClick={()=>s && run(()=>access(s,item.resource.path))}>
                  {s?.name??"Removed source"} / {item.resource.path} {item.section}</button>
                <div className="actions">
                  <button onClick={()=>review(item.id,"revise")}>Needs revision</button>
                  <button onClick={()=>review(item.id,"recalled")}>Recalled</button>
                </div>
              </section>;
            })}
          </>}
        </article>
      </main>
    </fieldset>
  </>;
}
