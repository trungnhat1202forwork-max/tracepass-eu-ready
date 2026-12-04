import type { ReactNode } from "react";

/**
 * A restricted Markdown renderer for AI-produced text. HTML is never parsed,
 * injected, or trusted: all content goes through React text nodes.
 * Supports headings, paragraphs, bold, inline code, lists, tables, and fences.
 */
export type AiMessageBlock =
  | {kind:"paragraph";text:string}
  | {kind:"heading";level:number;text:string}
  | {kind:"list";ordered:boolean;items:string[]}
  | {kind:"table";headers:string[];rows:string[][]}
  | {kind:"code";language:string;content:string};

function tableCells(line:string):string[]{
  const trimmed=line.trim().replace(/^\|/,"").replace(/\|$/,"");
  return trimmed.split(/(?<!\\)\|/).map(x=>x.replace(/\\\|/g,"|").trim());
}

function isTableDivider(line:string):boolean{
  const cells=tableCells(line);
  return cells.length>=2&&cells.every(cell=>/^:?-{3,}:?$/.test(cell));
}

function listMatch(line:string){
  return /^\s*((?:[-*•])|(?:\d+[.)]))\s+(.+)$/.exec(line);
}

function startsBlock(lines:string[],index:number):boolean{
  const text=lines[index]?.trim()??"";
  return /^#{1,4}\s+/.test(text) || /^\`\`\`/.test(text) ||
    !!listMatch(text) ||
    (index+1<lines.length && text.includes("|") && isTableDivider(lines[index+1]??""));
}

export function parseAiMessageMarkdown(input:string):AiMessageBlock[]{
  const lines=input.replace(/\r\n?/g,"\n").split("\n");
  const blocks:AiMessageBlock[]=[];
  let i=0;
  while(i<lines.length){
    const raw=lines[i]??"",line=raw.trim();
    if(!line){i++;continue;}
    if(/^\`\`\`/.test(line)){
      const language=line.slice(3).trim().slice(0,25);
      i++;
      const code:string[]=[];
      while(i<lines.length&&!/^\`\`\`/.test((lines[i]??"").trim())){code.push(lines[i]??"");i++;}
      if(i<lines.length)i++;
      blocks.push({kind:"code",language,content:code.join("\n")});
      continue;
    }
    const heading=/^(#{1,4})\s+(.+)$/.exec(line);
    if(heading){blocks.push({kind:"heading",level:heading[1]!.length,text:heading[2]!});i++;continue;}
    if(i+1<lines.length&&line.includes("|")&&isTableDivider(lines[i+1]??"")){
      const headers=tableCells(line);
      i+=2;
      const rows:string[][]=[];
      while(i<lines.length&&(lines[i]??"").trim().includes("|")){
        const cells=tableCells(lines[i]??"");
        if(cells.length!==headers.length)break;
        rows.push(cells);
        i++;
      }
      blocks.push({kind:"table",headers,rows});
      continue;
    }
    const list=listMatch(raw);
    if(list){
      const ordered=/^\d/.test(list[1]!);
      const items:string[]=[];
      while(i<lines.length){
        const item=listMatch(lines[i]??"");
        if(!item||/^\d/.test(item[1]!)!==ordered)break;
        items.push(item[2]!.trim());i++;
      }
      blocks.push({kind:"list",ordered,items});
      continue;
    }
    const paragraph:string[]=[];
    while(i<lines.length&&(lines[i]??"").trim()&&!((paragraph.length>0)&&startsBlock(lines,i))){
      paragraph.push((lines[i]??"").trim());
      i++;
    }
    if(paragraph.length)blocks.push({kind:"paragraph",text:paragraph.join("\n")});
    else i++;
  }
  return blocks;
}

function richInline(text:string):ReactNode[]{
  const nodes:ReactNode[]=[];
  const regex=/(\*\*[^*\n]+\*\*|\`[^\`\n]+\`)/g;
  let last=0;
  for(const match of text.matchAll(regex)){
    const start=match.index??0;
    if(start>last)nodes.push(text.slice(last,start));
    const part=match[0];
    if(part.startsWith("**"))nodes.push(<strong key={start} className="font-bold">{part.slice(2,-2)}</strong>);
    else nodes.push(<code key={start} className="rounded bg-muted px-1 py-0.5 font-mono text-[.9em]">{part.slice(1,-1)}</code>);
    last=start+part.length;
  }
  if(last<text.length)nodes.push(text.slice(last));
  return nodes;
}

export function AiMessageContent({content}:{content:string}){
  const blocks=parseAiMessageMarkdown(content);
  return <div className="min-w-0 space-y-3 text-sm leading-7">
    {blocks.map((block,i)=>{
      if(block.kind==="heading")return <h3 key={i} className="pt-1 font-bold text-foreground">{richInline(block.text)}</h3>;
      if(block.kind==="paragraph")return <p key={i} className="whitespace-pre-line break-words">{richInline(block.text)}</p>;
      if(block.kind==="code")return <pre key={i} className="overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100"><code>{block.content}</code></pre>;
      if(block.kind==="table")return <div key={i} className="min-w-0 overflow-x-auto rounded-xl border border-border">
        <table className="min-w-full border-collapse text-left text-xs leading-5">
          <thead className="bg-muted/70"><tr>{block.headers.map((h,j)=><th key={j} scope="col" className="min-w-[110px] border-b border-border px-3 py-2 font-bold">{richInline(h)}</th>)}</tr></thead>
          <tbody>{block.rows.map((row,j)=><tr key={j} className="border-b border-border/60 last:border-b-0">{row.map((cell,k)=><td key={k} className="break-words px-3 py-2 align-top">{richInline(cell)}</td>)}</tr>)}</tbody>
        </table>
      </div>;
      const ListTag=block.ordered?"ol":"ul";
      return <ListTag key={i} className={"space-y-1 pl-5 "+(block.ordered?"list-decimal":"list-disc")}>
        {block.items.map((item,j)=><li key={j} className="pl-1">{richInline(item)}</li>)}
      </ListTag>;
    })}
  </div>;
}
