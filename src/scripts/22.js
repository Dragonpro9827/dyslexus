document.addEventListener("DOMContentLoaded",()=>{
(() => {
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const button=(name,action)=>{
    const b=node("button",name);
    b.type="button";b.onclick=action;return b;
  };
  function trace(){
    const row=node("div",null,"trace");
    const out=node("output"), word="bookkeeper";
    const tape=node("div",null,"tape");
    const cells=[...word].map(c=>node("span",c));
    tape.setAttribute("aria-label",word);tape.append(...cells);
    let i=0;
    const back=button("Back",()=>update(i-1)),next=button("Next character",()=>update(i+1)),reset=button("Reset",()=>update(0));
    function update(k){
      i=Math.min(word.length,Math.max(0,k));
      const kept=word.slice(0,i).replaceAll("e","");
      cells.forEach((c,j)=>c.className=j===i?"cursor":j<i?(word[j]==="e"?"removed":"kept"):"");
      out.textContent="read = "+i+"   write = "+kept.length+"   output = “"+kept+"”";
      back.disabled=reset.disabled=!i;next.disabled=i===word.length;
    }
    update(0);row.append(tape,out,back,next,reset);return row;
  }
  function pdf(){
    const a=node("a",null,"reference");
    a.href=window.dxPerfAsset("assets/perf/d2f4a65101ffea63446cf13a.pdf");
    a.target="_blank";a.rel="noopener noreferrer";
    const thumb=node("img");
    thumb.alt="";thumb.loading="lazy";thumb.src=window.dxPerfAsset("assets/perf/fb33753fcef5ff5c7778a5e5.png");
    const title=node("span","Signals and Systems cheat sheet");
    title.append(node("span","Open draft PDF ↗"));
    a.append(thumb,title);
    return a;
  }
  function codeBlock(target,spec,source){
    const [lang,name]=spec.trim().split(/\s+/);
    const pre=node("pre"), code=node("code");
    pre.tabIndex=0;
    if(!name&&lang==="text")pre.className="matrix";
    if(name){
      const bar=node("div",null,"source-bar");
      const copy=button("Copy",async()=>{
        try{await navigator.clipboard.writeText(source);copy.textContent="Copied";setTimeout(()=>copy.textContent="Copy",1200)}
        catch{prompt("Copy source",source)}
      });
      const link=node("a","Download");
      link.download=name.split('/').pop();
      link.href=URL.createObjectURL(new Blob([source],{type:"text/plain;charset=utf-8"}));
      bar.append(node("span",name),copy,link);target.append(bar);
    }
    if(window.highlightSource)window.highlightSource(code,source,lang==="text"?"Text":lang);
    else code.textContent=source;
    pre.append(code);target.append(pre);
  }
  // The posts are plain text. All user writing stays out of HTML parsing.
  function body(article,text){
    let target=article;
    const lines=text.replace(/\r/g,"").split("\n");
    for(let i=0;i<lines.length;i++){
      const line=lines[i].trim();
      if(!line)continue;
      if(line.startsWith("~~~")||line.startsWith("```")){
        const marker=line.slice(0,3),start=++i;
        while(i<lines.length && lines[i].trim()!==marker)i++;
        codeBlock(target,line.slice(3),lines.slice(start,i).join("\n")+"\n");
      }else if(line.startsWith("? ")){
        target=node("details");
        target.append(node("summary",line.slice(2)));article.append(target);
      }else if(line.startsWith("## ")){
        target=article;target.append(node("h4",line.slice(3)));
      }else if(line==="[signals]"){
        target.append(pdf());
      }else if(line==="[trace]"){
        target.append(trace());
      }else if(line.startsWith("= ")){
        target.append(node("p",line.slice(2),"equation"));
      }else if(line.startsWith("[") && /^\[.+?\]\(https:\/\/[^\s]+\)$/.test(line)){
        const split=line.indexOf("](");
        if(!line.slice(split+2).startsWith("https://"))continue;
        const link=node("a",line.slice(1,split)+" ↗","journal-link");
        link.href=line.slice(split+2,-1);link.rel="noopener noreferrer";link.target="_blank";
        target.append(link);
      }else target.append(node("p",line));
    }
  }
  window.renderJournal=(section,data)=>{
    for(const a of section.querySelectorAll("a[download]")) if(a.href.startsWith("blob:"))URL.revokeObjectURL(a.href);
    const id=section.dataset.section,projects=id==="projects";
    const posts=projects?data.projects:data.posts[id];
    section.replaceChildren();
    for(const post of posts||[]){
      const article=node("article",null,projects?"project":"notes");
      if(post.date){
        const date=node("time",new Date(post.date+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}));
        date.dateTime=post.date;article.append(date);
      }
      article.append(node("h3",post.title));
      body(article,post.body);
      section.append(article);
    }
  };
})();

});