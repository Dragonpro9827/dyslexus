document.addEventListener("DOMContentLoaded",()=>{
(() => {
  const d=window.siteData;
  const heading=document.querySelector(".signature h1");
  document.title=heading.textContent=d.name;
  document.body.dataset.font=d.font;
  const bio=document.getElementById("site-tagline");
  bio.textContent=bio.dataset.fallback=d.bio;
  bio.hidden=!d.bio;
  const links=document.getElementById("profile-links");
  for (const [label,handle,host] of [["GitHub",d.github,"github.com"],["Instagram",d.instagram,"www.instagram.com"]]) {
    const id=(handle||"").replace(/^@/,"").trim();
    if (!/^[a-zA-Z0-9._-]+$/.test(id)) continue;
    const link=document.createElement("a");
    link.href="https://"+host+"/"+encodeURIComponent(id);
    link.textContent=label;
    links.append(link);
  }
  const search = document.querySelector(".dx-search input");
  const button = document.querySelector(".find-toggle");
  const fixed=!document.body.hasAttribute('data-studio');
  if(fixed){
    search.parentElement.hidden=false;
    button.hidden=true;
    search.placeholder='Search books';
    const key=document.createElement('kbd');
    key.textContent='/';key.setAttribute('aria-hidden','true');
    search.parentElement.append(key);
  }
  function find(open) {
    if(fixed){
      if(open) search.focus({preventScroll:true});
      else if(!search.value) search.blur();
      return;
    }
    button.setAttribute("aria-expanded",String(open));
    search.parentElement.hidden = !open;
    if (open) search.focus({preventScroll:true});
    else {
      if (search.value) {
        search.value = "";
        search.dispatchEvent(new Event("input"));
      }
      button.focus({preventScroll:true});
    }
  }
  button.onclick = () => find(search.parentElement.hidden);
  search.addEventListener("keydown",event => {
    if (event.key === "Escape") {
      event.preventDefault();
      find(false);
    }
  });
  document.addEventListener("keydown", event => {
    if (document.body.classList.contains("exploring") || event.key !== "/" || event.metaKey || event.altKey || event.ctrlKey ||
        document.querySelector("dialog[open]") || document.getElementById("library").hidden ||
        event.target.closest("input,textarea,select,[contenteditable]")) return;
    event.preventDefault();
    find(true);
  });

})();

});