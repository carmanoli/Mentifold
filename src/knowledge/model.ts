import type {Source} from "@/sources/local";

export type Resource = {sourceId:string; path:string};
export type Item = {
  id:string; title:string; topic:string; body:string; objective:string;
  resource:Resource; section:string; created:string;
};
export type Relationship = {from:string; to:string; type:"related-to"|"prerequisite"};
export type LearningEvent = {itemId:string; at:string; action:"review"};
export type Assessment = {itemId:string; at:string; result:"revise"|"recalled"};
export type Vault = {
  revision:number; sources:Source[]; items:Item[]; links:Relationship[];
  history:LearningEvent[]; assessments:Assessment[];
};

export function initial():Vault {
  const sources = [
    ["Linear Algebra","Vectors.md","A dot product sums matching component products. Try (2, 3) · (4, 1)."],
    ["AWS SAA-C03","Storage.md","Compare object storage with block storage. Describe a workload for each."]
  ].map(([name,path,text],i):Source=>({
    id:"example-"+i,name,kind:"example",mode:"read",sync:"off",status:"ready",
    paths:[path],files:[new File([text],path)]
  }));
  return {revision:0,sources,items:[],links:[],history:[],assessments:[]};
}
