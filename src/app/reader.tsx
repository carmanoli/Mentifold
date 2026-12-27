import {useEffect,useState} from "react";
import type {Item,Resource} from "@/knowledge/model";

function Preview({file}:{file:File}) {
  const [content,setContent]=useState("");
  const picture=/\.(png|jpe?g|webp)$/i.test(file.name);
  const pdf=/\.pdf$/i.test(file.name);
  useEffect(()=>{
    if (pdf || file.size>5_000_000) return;
    if (picture) {
      const url=URL.createObjectURL(file);
      Promise.resolve(url).then(setContent);
      return ()=>URL.revokeObjectURL(url);
    }
    file.slice(0,32000).text().then(setContent,()=>setContent("Preview unavailable."));
  },[file,picture,pdf]);
  if (pdf || file.size>5_000_000) return <p>Reference only · {Math.ceil(file.size/1024)} KB</p>;
  // Local blob URLs must stay in the browser.
  // eslint-disable-next-line @next/next/no-img-element
  if (picture) return content && <img alt={file.name} src={content}/>;
  return <pre>{content}{file.size>32000 && "… (preview truncated)"}</pre>;
}

export function Reader({file,resource,topic,items,save,close}:{
  file:File; resource:Resource; topic:string; items:Item[];
  save:(item:Item,related:string)=>void;close:()=>void;
}) {
  return <section className="card">
    <button className="float-right" onClick={close}>Close</button>
    <small>{topic}</small><h2>{resource.path}</h2>
    <Preview file={file}/>
    {resource.sourceId==="example-0" && <details>
      <summary>Practice with a hint</summary>
      Multiply each pair first. What do you get when you add the products?
      <details><summary>Show solution</summary>2 × 4 + 3 × 1 = 11</details>
    </details>}
    <form onSubmit={event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const field=(key:string)=>String(data.get(key)??"").trim();
      save({id:crypto.randomUUID(),title:field("title"),body:field("body"),
        topic:field("topic"),objective:field("objective"),section:field("section"),
        resource,created:new Date().toISOString()},field("related"));
    }}>
      <h2>New note</h2>
      <label>Title<input name="title" required pattern=".*\S.*"/></label>
      <label>Topic<input name="topic" defaultValue={topic} required pattern=".*\S.*"/></label>
      <label>Notes<textarea name="body" required rows={3}/></label>
      <label>Page or section<input name="section"/></label>
      <label>Exam objective<input name="objective"/></label>
      {!!items.length && <label>Related note<select name="related"><option value="">None</option>
        {items.map(i=><option key={i.id} value={i.id}>{i.title}</option>)}
      </select></label>}
      <button className="primary">Save linked note</button>
    </form>
  </section>;
}

