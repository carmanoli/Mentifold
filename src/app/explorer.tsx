import type {Source} from "@/sources/local";

export function Tree({paths,select,prefix=""}:{
  paths:string[]; select:(path:string)=>void; prefix?:string;
}) {
  return <ul>{paths.filter(path=>path.startsWith(prefix) &&
    !path.slice(prefix.length).replace(/\/$/,"").includes("/")).map(path=>
    <li key={path}>{path.endsWith("/") ?
      <details><summary>{path.slice(prefix.length,-1)}</summary>
        <Tree paths={paths} select={select} prefix={path}/>
      </details> :
      <button className="file" onClick={()=>select(path)}>{path.slice(prefix.length)}</button>}
    </li>)}</ul>;
}

export function Branch({source:s,change,select,refresh,remove}:{
  source:Source;change:(s:Source)=>void;select:(path:string)=>void;
  refresh:(reconnect:boolean)=>void;remove:()=>void;
}) {
  const active=s.status==="ready";
  return <details open className="branch">
    <summary>{s.name}</summary>
    <small>{s.kind} · {s.status} · read only</small>
    {active && <Tree paths={s.paths} select={select}/>}
    <details>
      <summary className="manage">Manage source</summary>
      <div className="actions">
        {active && <button onClick={()=>refresh(false)}>Index names</button>}
        {active && <button onClick={()=>change({...s,status:"paused"})}>Pause</button>}
        {!active && (s.root || s.files) && <button onClick={()=>refresh(true)}>Reconnect</button>}
        {!!s.paths.length && <button onClick={()=>change({...s,paths:[]})}>Clear index</button>}
        {s.root && <button onClick={()=>{
          if(confirm("Forget this handle? Adding the folder again creates a new source."))
            change({...s,root:undefined,status:"disconnected",paths:[]});
        }}>Disconnect</button>}
        <button onClick={remove}>Remove</button>
      </div>
    </details>
  </details>;
}
