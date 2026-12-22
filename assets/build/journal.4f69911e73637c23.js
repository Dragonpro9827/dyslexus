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
;
document.addEventListener("DOMContentLoaded",()=>{
(() => {
  "use strict";
  const apiConfig = document
    .querySelector('meta[name="orbit-service"]')
    ?.content.trim();
  const admin = document.getElementById("admin-in");
  const studio = document.body.hasAttribute("data-studio");
  let service = studio ? location.origin : undefined;
  try {
    const url = new URL(studio ? location.origin : apiConfig);
    if (
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname))
    )
      service = url.origin;
  } catch {}
  if (!service && (studio || window.siteData?.cloud)) return;
  if (admin && service) {
    if (studio) admin.hidden = true;
    admin.href = service + "/admin";
  }
  const libraryLink = document.getElementById("library-in");
  if (studio && libraryLink) libraryLink.href = service + "/admin/library";

  const ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const sections = [...document.querySelectorAll(".entry-list")];
  let entries;
  let settings;
  const renderedSections = new Map();
  let appliedMotion;

  function drawBoard(panel, blocks = []) {
    let board = panel.querySelector(".board");
    if (!board) {
      board = document.createElement("div");
      board.className = "board";
      panel.querySelector(".entry-list").before(board);
    }
    const state = JSON.stringify(blocks);
    if (board.dataset.state === state) return;
    board.dataset.state = state;
    const previous = new Map(
      [...board.children].map((node) => [node.dataset.key, node]),
    );
    const seen = new Set();
    let next = board.firstElementChild;
    for (const block of blocks) {
      const layer =
        previous.get(block.id) || element("div", undefined, "layer");
      previous.delete(block.id);
      // Older data can contain duplicate IDs. Keep each layer visible.
      seen.add(layer);
      layer.dataset.key = block.id;
      layer.style.left = block.x + "%";
      layer.style.top = block.y + "px";
      layer.style.width = block.w + "%";
      layer.style.minHeight = block.h + "px";
      layer.style.fontSize = block.size + "px";
      layer.style.color = block.color;
      const url = safeURL(block.url);
      const tag =
        block.kind === "image" && url
          ? "IMG"
          : block.kind === "code"
            ? "PRE"
            : block.kind === "link" && url
              ? "A"
              : "DIV";
      let content = layer.firstElementChild;
      if (
        content?.tagName !== tag ||
        !content.classList.contains("layer-content")
      ) {
        const replacement =
          tag === "IMG"
            ? image(url, block.text)
            : element(tag.toLowerCase(), block.text, "layer-text");
        replacement.classList.add("layer-content");
        if (content?.classList.contains("layer-content"))
          content.replaceWith(replacement);
        else layer.prepend(replacement);
        content = replacement;
      }
      if (tag === "IMG") {
        if (content.getAttribute("src") !== url) content.src = url;
        content.alt = block.text || "";
      } else {
        setText(content, block.text);
        if (tag === "A") content.href = url;
      }
      if (layer !== next) board.insertBefore(layer, next);
      next = layer.nextElementSibling;
    }
    for (const node of [...board.children]) if (!seen.has(node)) node.remove();
    board.observer?.disconnect();
    board.observer = new ResizeObserver(measure);
    for (const child of board.children) board.observer.observe(child);
    measure();
    if (studio)
      window.dispatchEvent(new CustomEvent("orbit:board", { detail: board }));

    function measure() {
      let bottom = 0;
      for (const node of board.children)
        bottom = Math.max(bottom, node.offsetTop + node.offsetHeight + 24);
      board.style.height = bottom + "px";
    }
  }

  function setText(node, value) {
    if (!node.isContentEditable && node.textContent !== value)
      node.textContent = value;
  }

  function applyDesign(settings) {
    if (!settings) return;
    document.body.dataset.background = settings.background;
    document.body.dataset.width = settings.width;
    document.body.style.setProperty(
      "--scene-intensity",
      settings.intensity / 100,
    );
    document.body.style.setProperty("--accent", settings.accent);
    document.body.style.setProperty('--shelf-width',(settings.shelfWidth||1000)+'px');
    if(settings.proseWidth)document.body.style.setProperty('--content-width',settings.proseWidth+'px');
    document.body.style.fontSize=((settings.typeSize||17) * (studio ? 1 : 16/17))+'px';
    document.body.toggleAttribute('data-flat',!!settings.flat);
    document.querySelector(".dx-stats")?.toggleAttribute("hidden", settings.showStats === false);
    if (settings.showStats === false) document.querySelector(".dx-report")?.setAttribute("hidden", "");
    document.body.dataset.goal=settings.goal||0;
    window.dispatchEvent(new CustomEvent('sky-design',{detail:settings}));
    document.title = settings.title;
    setText(document.querySelector(".page h1"), settings.title);
    const tagline = document.getElementById("site-tagline");
    const bio = settings.tagline || (!studio && tagline.dataset.fallback) || "";
    setText(tagline, bio);
    tagline.hidden = !bio && !tagline.isContentEditable;
    if (appliedMotion !== settings.motion) {
      appliedMotion = settings.motion;
      window.dispatchEvent(
        new CustomEvent("orbit-motion", { detail: settings.motion }),
      );
    }
    for (const section of sections) {
      const panel = section.closest('[role="tabpanel"]');
      const options = settings.sections[section.dataset.section];
      if (!studio && section.dataset.section === "projects") continue;
      setText(
        document.getElementById(panel.getAttribute("aria-labelledby")),
        options.label,
      );
      setText(panel.querySelector("h2"), options.heading);
      const intro = panel.querySelector(".section-intro");
      setText(intro, options.intro);
      intro.hidden = !options.intro && !intro.isContentEditable;
      section.dataset.layout = options.layout;
      drawBoard(panel, options.layers);
    }
  }

  if (!studio && window.siteData?.cloud)
    fetch(service + "/api/site", { credentials: "omit" })
      .then(async (response) =>
        response.ok ? (await response.json()).settings : null,
      )
      .then((value) => {
        if (!settings && value) updateDesign(value);
      })
      .catch(() => {});

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function read(path) {
    const storageKey = "dx:public:" + service + path;
    try {
      const response = await fetch(service + "/api/entries" + path, {
        credentials: "omit",
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw Error("Unavailable");
      const result = await response.json();
      if (!studio)
        try {
          localStorage.setItem(storageKey, JSON.stringify(result));
        } catch {}
      return result;
    } catch (error) {
      if (!studio)
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (saved) return { ...saved, offline: true };
        } catch {}
      throw error;
    }
  }
  const languageFor = {
    js: "JavaScript",
    mjs: "JavaScript",
    cjs: "JavaScript",
    ts: "TypeScript",
    tsx: "TypeScript",
    py: "Python",
    c: "C",
    h: "C",
    cpp: "C++",
    cc: "C++",
    cxx: "C++",
    hpp: "C++",
    m: "MATLAB",
    java: "Java",
    rs: "Rust",
    go: "Go",
    sh: "Shell",
    bash: "Shell",
    html: "HTML",
    htm: "HTML",
    xml: "XML",
    css: "CSS",
    json: "JSON",
    sql: "SQL",
    yaml: "YAML",
    yml: "YAML",
    md: "Markdown",
    txt: "Text",
  };
  const words = new Set(
    "abstract as assert auto await bool boolean break byte case catch char class const continue def default defer del do double elif else enum except export extends extern false False final finally float fn for foreach from func function global goto if impl import in include int interface is lambda let long match mod module mutable namespace new nil None nonlocal not null nullptr of or override package pass private protected pub public raise ref repeat require return select self short signed sizeof static str struct super switch this throw true True try type typedef typeof uint union unsafe unsigned use using var virtual void volatile where while with yield".split(
      " ",
    ),
  );

  function highlight(code, source, language) {
    if (language === "Text" || language === "Markdown") {
      code.textContent = source;
      return;
    }
    const comments = ["Python", "Shell", "YAML"].includes(language)
      ? "#[^\n]*"
      : language === "MATLAB"
        ? "%[^\n]*"
        : ["HTML", "XML"].includes(language)
          ? "<!--[\\s\\S]*?(?:-->|$)"
          : language === "SQL"
            ? "--[^\n]*|/\\*[\\s\\S]*?(?:\\*/|$)"
            : language === "JSON"
              ? "(?!)"
              : "//[^\n]*|/\\*[\\s\\S]*?(?:\\*/|$)";
    const tokens = new RegExp(
      "(?<comment>" +
        comments +
        ")|(?<string>\"(?:\\\\.|[^\"\\\\\n])*\"|'(?:\\\\.|[^'\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`)|(?<number>\\b(?:0x[0-9a-fA-F]+|\\d+(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?\\b)|(?<word>[A-Za-z_$][\\w$]*)",
      "g",
    );
    const fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of source.matchAll(tokens)) {
      const { comment, string, number, word } = match.groups;
      const type = comment
        ? "comment"
        : string
          ? "string"
          : number
            ? "number"
            : words.has(word)
              ? "keyword"
              : null;
      if (!type) continue;
      fragment.append(
        source.slice(end, match.index),
        element("span", match[0], "syntax-" + type),
      );
      end = match.index + match[0].length;
    }
    fragment.append(source.slice(end));
    code.replaceChildren(fragment);
  }

  window.highlightSource = highlight;

  function fileBrowser(files,entryId) {
    const browser = element("div", undefined, "file-browser");
    const tree = element("nav", undefined, "file-tree");
    tree.setAttribute("aria-label", "Source files");
    const viewer = element("div", undefined, "file-viewer");
    const bar = element("div", undefined, "file-bar");
    const pathLabel = element("span", undefined, "file-path");
    const languageLabel = element("small");
    const copy = element("button", "Copy");
    const download = element("button", "Download");
    const pre = element("pre");
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", "Source code");
    const code = element("code");
    pre.append(code);
    const wrap = element("button", "Wrap"),
      expand = element("button", "Expand");
    wrap.onclick = () => {
      pre.classList.toggle("wrapped");
      wrap.textContent = pre.classList.contains("wrapped") ? "Unwrap" : "Wrap";
    };
    expand.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else browser.requestFullscreen?.().catch(() => {});
    };
    browser.onfullscreenchange = () =>
      (expand.textContent = document.fullscreenElement ? "Exit" : "Expand");
    if (!document.fullscreenEnabled) expand.hidden = true;
    bar.append(pathLabel, languageLabel, wrap, expand, copy, download);
    const feedback = element("p", "", "sr-only");
    feedback.setAttribute("role", "status");
    viewer.append(bar, pre, feedback);
    browser.append(tree, viewer);
    let active;
    let activeButton;
    const params=new URL(location.href).searchParams;
    const direct=params.get('entry')===entryId?params.get('file'):null;
    const memory='dx:file:'+entryId;
    let lastFile;try{lastFile=sessionStorage.getItem(memory)}catch{}
    const find=element('input');find.type='search';find.placeholder='Filter files';find.setAttribute('aria-label','Filter files');tree.prepend(find);
    const share=element('button','Link');bar.append(share);
    let lineStart=0,lineEnd=0;
    share.onclick=async()=>{
      const u=new URL(location.href);u.search='';u.searchParams.set('entry',entryId);u.searchParams.set('file',active.path);
      if(lineStart)u.searchParams.set('lines',[lineStart,lineEnd].join('-'));
      u.hash=browser.closest('[role=tabpanel]')?.id||'projects';
      try{await navigator.clipboard.writeText(u.href);share.textContent='Copied'}catch{prompt('File link',u.href)}
    };
    find.oninput=()=>{
      for(const {file,button} of leafButtons){
        button.parentElement.hidden=!file.path.toLowerCase().includes(find.value.toLowerCase());
      }
      for(const folder of [...tree.querySelectorAll('details')].reverse()){
        folder.parentElement.hidden=![...folder.querySelectorAll('button')].some(b=>!b.parentElement.hidden);
        if(find.value)folder.open=true;
      }
    };
    const root = { folders: new Map(), files: [] };
    const leafButtons = [];
    for (const file of files) {
      const parts = file.path.split("/");
      const name = parts.pop();
      let folder = root;
      for (const part of parts) {
        if (!folder.folders.has(part))
          folder.folders.set(part, { folders: new Map(), files: [] });
        folder = folder.folders.get(part);
      }
      folder.files.push({ file, name });
    }
    function show(file, button) {
      active = file;
      activeButton?.setAttribute("aria-pressed", "false");
      activeButton = button;
      button.setAttribute("aria-pressed", "true");
      pathLabel.textContent = file.path;
      const extension = file.path
        .split("/")
        .at(-1)
        .split(".")
        .at(-1)
        .toLowerCase();
      languageLabel.textContent = Object.hasOwn(languageFor, extension)
        ? languageFor[extension]
        : "Text";
      try{sessionStorage.setItem(memory,file.path)}catch{}
      share.textContent='Link';lineStart=lineEnd=0;
      const lines=file.text.split('\n');
      if(lines.length>2500)highlight(code,file.text,languageLabel.textContent);
      else{
       code.replaceChildren();
       const select=(a,b)=>{
        lineStart=Math.min(a,b);lineEnd=Math.max(a,b);
        for(const row of code.children)row.classList.toggle('line-selected',+row.dataset.line>=lineStart&&+row.dataset.line<=lineEnd);
       };
       lines.forEach((value,i)=>{
        const row=element('span',undefined,'source-line');row.dataset.line=i+1;
        highlight(row,value||' ',languageLabel.textContent);
        row.onclick=e=>select(e.shiftKey&&lineStart?lineStart:i+1,i+1);code.append(row);
       });
       const [a,b]=String(params.get('lines')||'').split('-').map(Number);
       if(file.path===direct&&a>0&&b>=a&&b<=lines.length){
        select(a,b);requestAnimationFrame(()=>code.children[a-1]?.scrollIntoView({block:'center'}));
       }
      }
      feedback.textContent = "";
      pre.scrollTo(0, 0);
    }
    function renderFolder(folder, parent) {
      const list = element("ul");
      for (const [name, subfolder] of [...folder.folders].sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const row = element("li");
        const details = element("details");
        details.append(element("summary", name));
        renderFolder(subfolder, details);
        row.append(details);
        list.append(row);
      }
      for (const { file, name } of folder.files.sort((a, b) =>
        a.name.localeCompare(b.name),
      )) {
        const row = element("li");
        const button = element("button", name);
        button.type = "button";
        button.setAttribute("aria-pressed", "false");
        button.title = file.path;
        button.addEventListener("click", () => show(file, button));
        row.append(button);
        list.append(row);
        leafButtons.push({ file, button });
      }
      parent.append(list);
    }
    renderFolder(root, tree);
    const first =
      leafButtons.find(({file})=>file.path===(direct||lastFile))||
      leafButtons.find(({ file }) => /(?:^|\/)README\.md$/i.test(file.path)) ||
      leafButtons[0];
    if (first) {
      for (
        let ancestor = first.button.parentElement;
        ancestor !== tree;
        ancestor = ancestor.parentElement
      ) {
        if (ancestor.tagName === "DETAILS") ancestor.open = true;
      }
      show(first.file, first.button);
    }
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(active.text);
        feedback.textContent = "Source copied.";
        copy.textContent = "Copied";
        setTimeout(() => {
          copy.textContent = "Copy";
        }, 1000);
      } catch {
        feedback.textContent =
          "Clipboard unavailable. The source can be selected or downloaded.";
        pre.focus();
        const selection = getSelection();
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    download.type = "button";
    download.addEventListener("click", () => {
      const url = URL.createObjectURL(
        new Blob([active.text], { type: "text/plain;charset=utf-8" }),
      );
      const link = element("a");
      link.href = url;
      link.download = active.path.split("/").at(-1);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    });
    return browser;
  }

  function safeURL(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function image(url, alt, className = "entry-image") {
    const node = element("img", undefined, className);
    node.alt = alt || "";
    node.loading = "lazy";
    node.referrerPolicy = "no-referrer";
    node.src = url;
    return node;
  }

  function appendBlocks(container, blocks) {
    for (const block of blocks || []) {
      const url = safeURL(block.url);
      if (block.type === "heading" && block.label)
        container.append(element("h3", block.label));
      if (block.type === "text" && block.text)
        container.append(element("p", block.text, "entry-body"));
      if(block.type==='solution'){
        const details=element('details');details.append(element('summary','Show solution'),element('p',block.text,'entry-body'));container.append(details);
      }
      if(block.type==='formula'){
        const row=element('div',undefined,'math-row'),copy=element('button','Copy');
        const math=name=>document.createElementNS('http://www.w3.org/1998/Math/MathML',name);
        const expr=math('math'),body=math('mrow');
        const tokens=block.text.match(/(?:[0-9.]+|[a-zA-Z]+|[^ ])/gu)||[];
        for(let i=0;i<tokens.length;i++){
          const t=tokens[i],node=math(/^[0-9]/.test(t)?'mn':/^[a-zA-Z]/.test(t)?'mi':'mo');
          node.textContent=t;
          if(['^','_'].includes(tokens[i+1])&&tokens[i+2]){
            const power=math(tokens[i+1]==='^'?'msup':'msub'),v=math('mtext');v.textContent=tokens[i+2];power.append(node,v);body.append(power);i+=2;
          }else body.append(node);
        }
        expr.append(body);copy.onclick=async()=>{try{await navigator.clipboard.writeText(block.text);copy.textContent='Copied'}catch{prompt('Equation',block.text)}};
        row.append(expr,copy);container.append(row);
      }
      if(block.type==='pdf'&&url){
        const d=element('details'),a=element('a','Open PDF ↗');a.href=url;a.rel='noopener noreferrer';a.target='_blank';
        d.append(element('summary',block.label||'PDF'),a);
        d.ontoggle=()=>{if(d.open&&!d.querySelector('iframe')){const frame=element('iframe');frame.title=block.label||'PDF';frame.src=url;frame.referrerPolicy='no-referrer';d.append(frame)}};
        container.append(d);
      }
      if (block.type === "code" && block.text) {
        const pre = element("pre", undefined, "entry-code");
        pre.tabIndex = 0;
        const copy=element('button','Copy code');copy.onclick=async()=>{try{await navigator.clipboard.writeText(block.text);copy.textContent='Copied'}catch{prompt('Source',block.text)}};
        container.append(copy);pre.append(element("code", block.text));
        container.append(pre);
      }
      if (block.type === "link" && url) {
        const link = element(
          "a",
          block.label || new URL(url).hostname,
          "entry-link",
        );
        link.href = url;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        container.append(link);
      }
      if (block.type === "image" && url)
        container.append(image(url, block.label));
    }
  }

  function renderEntryContent(content, entry, layout) {
    const design = entry.design || {};
    const sourceFiles = Array.isArray(entry.files)
      ? entry.files.filter((file) => file.path)
      : [];
    const files = sourceFiles.length ? fileBrowser(sourceFiles,entry.id) : null;
    content.replaceChildren();
    content.dataset.template = design.layout || "article";
    const links=element('div',undefined,'actions');
    for(const [key,label] of [['demo','Open demo'],['repo','GitHub'],['download','Download']]){
      if(!safeURL(design[key]))continue;
      const a=element('a',label+' ↗');a.href=design[key];a.target='_blank';a.rel='noopener noreferrer';links.append(a);
    }
    if(design.release||design.status)links.append(element('span',[design.status,design.release].filter(Boolean).join(' — ')));
    if(links.children.length)content.append(links);
    if(design.changelog){const d=element('details');d.append(element('summary','Changelog'),element('p',design.changelog,'entry-body'));content.append(d)}

    if (design.layout === "code" && files) content.append(files);
    const primaryImage = safeURL(design.cover);
    if (primaryImage && layout !== "cards")
      content.append(image(primaryImage, design.coverAlt));
    if (entry.body) content.append(element("p", entry.body, "entry-body"));
    appendBlocks(content, design.blocks);
    const headings=[...content.querySelectorAll('h3')];
    if(headings.length>1){
      const toc=element('details');toc.append(element('summary','Contents'));
      headings.forEach(h=>{
       const a=element('button',h.textContent);a.type='button';a.onclick=()=>h.scrollIntoView({block:'start'});toc.append(a);
      });
      content.prepend(toc);
    }
    if (files && design.layout !== "code") content.append(files);
  }

  function entryRow(item, layout, draft) {
    const details = element("details", undefined, "published-entry");
    details.classList.toggle("is-featured", Boolean(item.featured));
    const summary = element("summary");
    const project = item.section === "projects";
    const prefix = !project && item.week && !/^week\s*\d/i.test(item.title)
      ? "Week " + item.week + " — " : "";
    summary.append(element("span", prefix + item.title, "entry-title"));
    if (project && item.summary)
      summary.append(element("span", item.summary, "entry-summary"));
    details.append(summary);
    const academic=[item.academicYear,item.quartile,item.course].filter(Boolean);
    if(academic.length)details.append(element('small',academic.join(' — ')));
    const cover = safeURL(item.cover);
    if (cover && layout === "cards")
      details.append(image(cover, item.coverAlt, "entry-thumb"));
    if ((!project && item.summary) || item.tags?.length) {
      const meta = element("div", undefined, "entry-meta");
      if (!project && item.summary)
        meta.append(element("p", item.summary, "entry-summary"));
      if (item.tags?.length) {
        const tags = element("div", undefined, "entry-tags");
        tags.append(...item.tags.map((tag) => element("span", tag)));
        meta.append(tags);
      }
      details.append(meta);
    }
    const content = element("div", undefined, "entry-content");
    details.append(content);
    let loaded = false;
    let loading = false;
    details.addEventListener("toggle", async () => {
      if (draft || !details.open || loaded || loading) return;
      loading = true;
      content.replaceChildren(element("p", "Loading…"));
      try {
        const entry = await read("/" + item.id);
        renderEntryContent(content, entry, layout);
        if (entry.offline)
          content.prepend(element("small", "Saved copy — offline"));
        loaded = !entry.offline;
      } catch {
        const retry = element("button", "Retry");
        retry.onclick = () => {
          details.open = false;
          requestAnimationFrame(() => (details.open = true));
        };
        content.replaceChildren(
          element("p", "Could not load this entry."),
          retry,
        );
      } finally {
        loading = false;
      }
    });
    if (!studio || draft) {if(!draft&&document.body.hasAttribute('data-owner')){const edit=element('button','Edit','owner-edit-button owner-inline-edit');edit.type='button';edit.onclick=e=>{e.preventDefault();e.stopPropagation();window.ownerEditor?.editEntry(item);};details.append(edit);}return details;}
    const shell = element("div", undefined, "studio-entry");
    shell.dataset.entryId = item.id;
    const edit = element("button", "Edit", "studio-entry-action");
    edit.type = "button";
    edit.setAttribute("aria-label", "Edit " + item.title);
    edit.addEventListener("click", () =>
      window.dispatchEvent(
        new CustomEvent("orbit:edit-entry", { detail: item }),
      ),
    );
    shell.append(details, edit);
    return shell;
  }

  function orderEntries(items, sort) {
    if (sort === "title")
      return items.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "recent") return items;
    return items.sort(
      (a, b) =>
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        (a.position ?? 100) - (b.position ?? 100),
    );
  }

  function localSection(section) {
    window.renderJournal(section,window.siteData);
  }

  function renderSection(section) {
    if (!entries) return;
    const id = section.dataset.section;
    const options = settings?.sections[id];
    let items = entries.filter(
      (entry) => entry.section === id && ID.test(entry.id) && entry.id!=="dc71b2bf-75f4-4d7e-91de-f683f22ec1a9" && (studio || id!=="projects" || !/^CGG\s*\+$/i.test(String(entry.title||"").trim())),
    );
    renderedSections.set(id, [options?.layout, options?.sort]);
    if (!items.length) {
      if (!studio) {
        if (!section.hasAttribute("data-local-content")) {
          section.parentElement.querySelector(".browse")?.remove();
          localSection(section);
          section.setAttribute("data-local-content", "");
        }
        return;
      }
      const label = section
        .closest('[role="tabpanel"]')
        .querySelector("h2").textContent;
      const message =
        id === "projects"
          ? "No projects published yet."
          : "No notes published for " + label + " yet.";
      section.replaceChildren(element("p", message, "empty-section"));
      if (studio)
        window.dispatchEvent(
          new CustomEvent("orbit:entries-rendered", { detail: id }),
        );
      return;
    }
    section.removeAttribute("data-local-content");
    const open = studio
      ? new Set(
          [...section.querySelectorAll(".studio-entry")]
            .filter((row) => row.querySelector("details").open)
            .map((row) => row.dataset.entryId),
        )
      : new Set();
    const ordered = orderEntries(items, options?.sort);
    const rows = ordered.map((item) => {
      const row = entryRow(item, options?.layout);
      if (open.has(item.id))
        (studio ? row.querySelector("details") : row).open = true;
      return row;
    });
    if(!studio && id==="projects"){localSection(section);section.append(...rows);}else section.replaceChildren(...rows);
    if (!studio) browse(section, ordered, rows);
    if (options?.layout === "open" && !open.size)
      (studio ? rows[0].querySelector("details") : rows[0]).open = true;
    if (studio)
      window.dispatchEvent(
        new CustomEvent("orbit:entries-rendered", { detail: id }),
      );
  }

  function updateDesign(next) {
    settings = next;
    applyDesign(settings);
    for (const section of sections) {
      const key = section.dataset.section;
      const before = renderedSections.get(key);
      const after = settings.sections[key];
      if (!before || before[0] !== after.layout || before[1] !== after.sort)
        renderSection(section);
    }
  }

  function browse(section, items, rows) {
    const id = section.dataset.section,
      projects = id === "projects";
    const parent = section.parentElement;
    parent.querySelector(".browse")?.remove();
    const tools = element("div", undefined, "browse");
    const search = element("input"),
      filter = element("select"),
      count = element("small");
    search.type = "search";
    search.placeholder = projects ? "Search projects" : "Search notes";
    search.setAttribute("aria-label", search.placeholder);
    filter.setAttribute("aria-label", "Filter by tag");
    filter.add(new Option("All tags", ""));
    const tags = new Set(items.flatMap((item) => item.tags || []));
    for (const tag of [...tags].sort()) filter.add(new Option(tag, tag));
    filter.hidden = !tags.size;
    const courseFilters=[];
    if(!projects){
      for(const field of ['academicYear','quartile','course','week']){
        const values=[...new Set(items.map(item=>item[field]).filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
        if(values.length < 2)continue;
        const label={academicYear:'Years',quartile:'Quartiles',course:'Courses',week:'Weeks'}[field];
        const control=element('select');control.add(new Option(label,''));
        control.setAttribute('aria-label',label);
        for(const v of values)control.add(new Option(field==='week'?'Week '+v:v,v));
        control.onchange=apply;courseFilters.push([field,control]);tools.append(control);
      }
    }
    const tokens = items.map((item) =>
      [item.title, item.summary,item.academicYear,item.quartile,item.course,item.week, ...(item.tags || [])].join(" ").toLowerCase(),
    );
    let bodyHits=new Set(),timer,serial=0;
    function apply() {
      let n = 0;
      rows.forEach((row, i) => {
        row.hidden =
          (!tokens[i].includes(search.value.trim().toLowerCase())&&!bodyHits.has(items[i].id)) ||
          courseFilters.some(([k,control])=>control.value&&control.value!==String(items[i][k]))||
          (!!filter.value && !items[i].tags?.includes(filter.value));
        if (!row.hidden) n++;
      });
      count.textContent = n + " / " + items.length;
    }
    tools.append(search, filter, count);
    if (items.length > 5) section.before(tools);
    filter.onchange=apply;
    search.oninput=()=>{
      const query=search.value.trim(),n=++serial;clearTimeout(timer);bodyHits.clear();apply();
      if(!projects&&query.length>1)timer=setTimeout(async()=>{
       try{const r=await fetch(service+'/api/entries/search?q='+encodeURIComponent(query),{credentials:'omit'});
         if(!r.ok)return;const data=await r.json();if(n===serial){bodyHits=new Set(data.ids);apply()}
       }catch{}
      },300);
    };
    apply();
    const url = new URL(location.href);
    rows.forEach((row, i) => {
      const item = items[i],
        actions = element("div", undefined, "actions");
      const link = element("button", "Copy link");
      link.onclick = async () => {
        const address = new URL(location.href);
        address.search = "";
        address.hash = id;
        address.searchParams.set("entry", item.id);
        try {
          await navigator.clipboard.writeText(address.href);
          link.textContent = "Copied";
        } catch {
          prompt("Entry URL", address.href);
        }
      };
      actions.append(link);
      if (!projects) {
        for (const [delta, label] of [
          [-1, "Previous"],
          [1, "Next"],
        ]) {
          const btn = element("button", label);
          btn.onclick = () => {
            let k = i + delta;
            while (rows[k]?.hidden) k += delta;
            if (rows[k]) {
              rows[k].open = true;
              rows[k].scrollIntoView({ block: "start" });
            }
          };
          if (rows[i + delta]) actions.append(btn);
        }
      }
      row.append(actions);
      if (
        url.searchParams.get("entry") === item.id &&
        location.hash === "#" + id
      ) {
        row.open = true;
        requestAnimationFrame(() => row.scrollIntoView());
      }
    });
  }

  async function refreshEntries() {
    const data = await read("");
    entries = data.entries;
    if (data.offline)
      for (const section of sections)
        section.before(element("small", "Saved listing — offline"));
    sections.forEach(renderSection);
  }

  window.refreshPublicEntries=refreshEntries;
  if (studio) {
    for (const section of sections) {
      const heading = section.closest('[role="tabpanel"]').querySelector("h2");
      const editSection = element("button", "⋯", "studio-section-action");
      editSection.setAttribute("aria-label", "Section settings");
      editSection.setAttribute("aria-controls", "section-menu");
      editSection.setAttribute("aria-expanded", "false");
      editSection.type = "button";
      editSection.addEventListener("click", () =>
        window.dispatchEvent(
          new CustomEvent("orbit:edit-section", {
            detail: editSection,
          }),
        ),
      );
      heading.after(editSection);
    }
    window.addEventListener("orbit:design-preview", (event) =>
      updateDesign(event.detail),
    );
    window.addEventListener("orbit:entry-preview", (event) => {
      const target = document.getElementById("entry-preview");
      const entry = event.detail;
      target.replaceChildren();
      if (!entry) return;
      const design = entry.design || {};
      const layout = settings?.sections[entry.section]?.layout;
      const row = entryRow(
        { ...entry, ...design, title: entry.title || "Untitled entry" },
        layout,
        true,
      );
      renderEntryContent(row.querySelector(".entry-content"), entry, layout);
      row.open = true;
      target.append(row);
    });
    window.addEventListener("orbit:published", () =>
      refreshEntries().catch(() => {}),
    );
  }

  if (!studio && !window.siteData?.cloud) {
    sections.forEach(localSection);
    return;
  }
  if (!studio) {
    try {
      const cached = JSON.parse(localStorage.getItem("dx:public:" + service));
      if (Array.isArray(cached?.entries)) entries = cached.entries;
    } catch {}
    entries ||= [];
    sections.forEach(renderSection);
  }

  function start() {
    refreshEntries().catch(() => {
      if (!studio) return;
      for (const section of sections) {
        const retry = element("button", "Retry");
        retry.onclick = start;
        section.replaceChildren(element("p", "Could not load entries."), retry);
      }
    });
  }
  if (studio || location.hash && location.hash !== "#library") start();
  else {
    let pending = true;
    const load = () => {
      if (pending) {
        pending = false;
        start();
      }
    };
    for (const tab of document.querySelectorAll(".tabs button"))
      if (tab.id !== "tab-library") {
        tab.addEventListener("pointerenter", load);
        tab.addEventListener("click", load);
      }
    window.addEventListener('dx:tab-selected',e=>{if(e.detail!=='library')load();});
 document.getElementById('university')?.addEventListener('pointerenter',load);
 if('requestIdleCallback' in window)requestIdleCallback(load,{timeout:3500});
 else setTimeout(load,1800);
  }
})();

});
;
/* DX_CLEANUP_20261216: keep the archive, not the experimental demos. */
(()=>{'use strict';
const ID='dc71b2bf-75f4-4d7e-91de-f683f22ec1a9',TITLE='Library wishlist',FORMAT='dyslexus-wishlist-v1';
const CGG='Track counting streaks, accuracy and pace. Review past sessions to see where a streak ended and how your speed changed over time.';
const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined)a.textContent=text;if(cls)a.className=cls;return a};
const button=(text,fn)=>{const a=el('button',text);a.type='button';a.onclick=fn;return a};
const validISBN=x=>!x||(/^97[89]\d{10}$/.test(x)&&[...x].reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10===0);
function parse(entry){if(entry.id&&entry.id!==ID||entry.title!==TITLE||entry.section!=='projects')throw Error('The saved wishlist entry is not recognised. Nothing was changed.');const data=JSON.parse(entry.body);if(data.format!==FORMAT||!Array.isArray(data.books)||data.books.length>250)throw Error('Invalid wishlist data.');const ids=new Set();return data.books.map(b=>{if(typeof b.id!=='string'||ids.has(b.id)||typeof b.title!=='string'||!b.title.trim()||b.title.length>200||typeof b.author!=='string'||b.author.length>160||typeof b.isbn!=='string'||!validISBN(b.isbn))throw Error('Invalid wishlist record.');ids.add(b.id);return {id:b.id,title:b.title,author:b.author,isbn:b.isbn}})}
function install(){
 const studio=document.body.hasAttribute('data-studio'),preview=document.body.hasAttribute('data-owner-preview'),owner=document.body.hasAttribute('data-owner');
 const project=document.querySelector('#projects .entry-list');if(project&&!studio){const article=el('article',undefined,'dx-clean-cgg');article.append(el('h3','CGG+'),el('p',CGG));project.before(article)}
 const shelf=document.getElementById('library');if(!shelf)return;
 let origin;try{origin=new URL(document.querySelector('meta[name="orbit-service"]').content).origin}catch{}
 const liveOwner=owner&&!preview&&location.origin===origin,canEdit=liveOwner||preview;
 const list=el('section',undefined,'dx-wishlist'),head=el('header'),h=el('h3','Wishlist'),status=el('p','', 'dx-wish-status'),rows=el('div',undefined,'dx-wish-rows'),form=el('form',undefined,'dx-wish-form');
 const title=el('input'),author=el('input'),isbn=el('input');title.placeholder='Book title';title.required=true;title.maxLength=200;title.setAttribute('aria-label','Wishlist book title');author.placeholder='Author';author.maxLength=160;author.setAttribute('aria-label','Wishlist author');isbn.placeholder='ISBN (optional)';isbn.inputMode='numeric';isbn.maxLength=24;isbn.setAttribute('aria-label','Wishlist ISBN');
 const submit=el('button','Add to wishlist');submit.type='submit';const cancel=button('Cancel',reset);cancel.hidden=true;form.append(title,author,isbn,submit,cancel);form.hidden=true;
 const add=button('Add book',()=>{reset();form.hidden=false;title.focus()});add.hidden=!canEdit;head.append(h,add);list.append(head,rows,form,status);list.hidden=!canEdit;shelf.append(list);
 let books=[],revision=0,loaded=false,busy=false,editing=null;
 function reset(){editing=null;form.reset();submit.textContent='Add to wishlist';cancel.hidden=true;form.hidden=true}
 function lock(state){busy=state;for(const x of list.querySelectorAll('button,input'))x.disabled=state||(!loaded&&canEdit)}
 function draw(){list.hidden=!canEdit&&!books.length;rows.replaceChildren();if(!books.length){if(loaded)rows.append(el('p','No books on the wishlist yet.','dx-wish-empty'));return}for(const b of books){const row=el('div',undefined,'dx-wish-row'),copy=el('div');copy.append(el('strong',b.title));if(b.author)copy.append(el('small',b.author));row.append(copy);if(canEdit){const actions=el('div',undefined,'dx-wish-actions');actions.append(button('Edit',()=>{editing=b.id;title.value=b.title;author.value=b.author;isbn.value=b.isbn;submit.textContent='Save';cancel.hidden=false;form.hidden=false;title.focus()}),button('Remove',()=>{if(confirm('Remove '+b.title+' from the wishlist?'))save(books.filter(x=>x.id!==b.id))}));row.append(actions)}rows.append(row)}}
 async function request(method='GET',payload){const response=await fetch(origin+'/api/entries/'+ID,{method,credentials:liveOwner?'same-origin':'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json',...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(12000)});if(method==='GET'&&response.status===404)return null;let data;try{data=await response.json()}catch{throw Error('The wishlist service returned an unexpected response.')}if(!response.ok)throw Error(data.error||data.message||'Wishlist service unavailable.');return data}
 async function load(){if(preview){loaded=true;status.textContent='Local preview only — nothing is published.';draw();lock(false);return}if(!origin){status.textContent='Wishlist service unavailable.';return}status.textContent='Loading wishlist…';lock(true);try{const data=await request();if(data===null){books=[];revision=0}else{const entry=data.entry||data;books=parse(entry);revision=entry.revision;if(liveOwner&&!Number.isInteger(revision))throw Error('Wishlist revision unavailable.');}loaded=true;draw();status.textContent=''}catch(e){list.hidden=false;status.textContent='Could not load wishlist. '+e.message;const retry=button('Retry',load);status.append(' ',retry);retry.disabled=false;}finally{lock(false);const retry=status.querySelector('button');if(retry)retry.disabled=false}}
 async function save(next){if(!canEdit||!loaded||busy)return;if(next.length>250){status.textContent='Wishlist limit is 250 books.';return}lock(true);status.textContent=preview?'Updating preview…':'Saving wishlist…';try{if(!preview){const payload={section:'projects',title:TITLE,summary:'',body:JSON.stringify({format:FORMAT,books:next}),files:[],design:{},revision};if(payload.body.length>39000)throw Error('Wishlist is too long.');const result=await request('PUT',payload);if(result.revision!==revision+1)throw Error('The server did not confirm the save. Reload before retrying.');revision=result.revision}books=next;draw();reset();status.textContent=preview?'Local preview only — nothing is published.':'Saved.';}catch(e){status.textContent=e.message;}finally{lock(false)}}
 form.onsubmit=e=>{e.preventDefault();const n=isbn.value.replace(/[\s-]/g,'');if(!validISBN(n)){status.textContent='Check the ISBN-13 checksum.';return}const t=title.value.trim();if(!t)return;const b={id:editing||crypto.randomUUID(),title:t,author:author.value.trim(),isbn:n};save(editing?books.map(x=>x.id===editing?b:x):[...books,b])};
 if(canEdit)load();
 else if(window.requestIdleCallback)requestIdleCallback(()=>load(),{timeout:2500});
 else setTimeout(load,700);
 if(!owner&&!preview&&!studio&&location.origin==='https://dragonpro9827.github.io'&&location.pathname.startsWith('/dyslexus/')&&'serviceWorker'in navigator)navigator.serviceWorker.register('/dyslexus/sw.js').catch(()=>{});
}
document.addEventListener('DOMContentLoaded',install,{once:true});
})();
