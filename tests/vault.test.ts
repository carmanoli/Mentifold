import {it,expect,vi} from "vitest";
import {initial,type Item} from "@/knowledge/model";
import {canPick,index,openFile,pick,type Directory,type Source} from "@/sources/local";
import {nextRevision} from "@/storage/vault";
import {rows} from "@/views/queries";

function fixture(permission="granted") {
  const hidden=vi.fn();
  const file=new File(["sample"],"lesson.md");
  const root={
    name:"Study",queryPermission:vi.fn(async()=>permission),
    requestPermission:vi.fn(),isSameEntry:async()=>false,resolve:async()=>null,
    async *values(){
      yield {kind:"directory",name:".git",values:hidden};
      for (const name of ["token.txt","credentials.json",".env","config.json","lesson.md"])
        yield {kind:"file",name};
    },
    getFileHandle:vi.fn(async()=>({getFile:async()=>file}))
  };
  const handle=root as unknown as Directory;
  const source:Source={id:"a",name:"Study",mode:"read",sync:"off",kind:"folder",
    root:handle,status:"ready",paths:["lesson.md"]};
  return {source,root,handle,hidden};
}

it("supports imports without folder picking",async()=>{
  expect(canPick({})).toBe(false);
  const s:Source={...initial().sources[0],kind:"import"};
  expect(await index(s)).toEqual(["Vectors.md"]);
  expect(await (await openFile(s,"Vectors.md")).text()).toContain("dot product");
});

it("only requests read access and skips private entries",async()=>{
  const {handle,source,hidden,root}=fixture();
  const showDirectoryPicker=vi.fn(async()=>handle);
  await pick({showDirectoryPicker},[]);
  expect(showDirectoryPicker).toHaveBeenCalledWith({mode:"read"});
  expect(await index(source)).toEqual(["lesson.md"]);
  expect(hidden).not.toHaveBeenCalled();
  await openFile(source,"lesson.md");
  expect(root.getFileHandle).toHaveBeenCalledWith("lesson.md");
  await expect(openFile({...source,paths:["../a.md"]},"../a.md")).rejects.toThrow();
});

it.each(["denied","prompt"])("blocks access after permission becomes %s",async state=>{
  const {source,root}=fixture(state);
  await expect(index(source)).rejects.toThrow();
  await expect(openFile(source,"lesson.md")).rejects.toThrow();
  expect(root.requestPermission).not.toHaveBeenCalled();
  expect(root.getFileHandle).not.toHaveBeenCalled();
});

it("rejects nested roots in either order",async()=>{
  const a=fixture().handle,b=fixture().handle;
  a.resolve=async()=>["child"];
  for (const [first,second] of [[a,b],[b,a]]) {
    await expect(pick({showDirectoryPicker:async()=>second},[first])).rejects.toThrow("Overlapping");
  }
});

it("preserves the index when a drive disappears",async()=>{
  const {source,root}=fixture();
  root.getFileHandle.mockRejectedValue(new DOMException("Offline","NotFoundError"));
  await expect(openFile(source,"lesson.md")).rejects.toThrow();
  expect(source.paths).toEqual(["lesson.md"]);
});

it("refuses stale local writes",()=>{
  const draft=initial();
  expect(()=>nextRevision(nextRevision(undefined,draft),draft)).toThrow("Conflict");
});

it("uses the same note in views and records only actual reviews",()=>{
  const v=initial();
  const item:Item={id:"1",topic:"Math",objective:"Vectors",title:"Product",body:"example",
    resource:{sourceId:v.sources[0].id,path:"Vectors.md"},section:"",created:"2026-01-01"};
  v.items.push(item);
  expect(rows(v,"Topics")[0].item).toBe(item);
  expect(rows(v,"Objectives")[0].item).toBe(item);
  expect(rows(v,"History")).toHaveLength(0);
  v.assessments.push({itemId:item.id,at:"2026-02-01",result:"revise"});
  expect(rows(v,"Revision")[0].item).toBe(item);
});
