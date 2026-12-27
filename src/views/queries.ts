import type {Vault} from "@/knowledge/model";

export const views = ["Topics","Objectives","Revision","Related","History"] as const;
export type View = typeof views[number];

export function rows(v:Vault, view:View) {
  if (view==="History") return v.history.flatMap(event=>{
    const item=v.items.find(i=>i.id===event.itemId);
    return item ? [{item,group:new Date(event.at).toLocaleString()}] : [];
  });
  return v.items.flatMap(item=>{
    let group=item.topic;
    if (view==="Objectives") group=item.objective;
    if (view==="Revision") group=v.assessments.find(a=>a.itemId===item.id)?.result==="revise" ? "Review again":"";
    if (view==="Related") group=v.links.filter(l=>l.from===item.id || l.to===item.id)
      .map(l=>v.items.find(i=>i.id===(l.from===item.id?l.to:l.from))?.title).join(", ");
    return group ? [{item,group}] : [];
  }).sort((a,b)=>a.group.localeCompare(b.group));
}
