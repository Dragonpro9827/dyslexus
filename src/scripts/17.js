document.addEventListener("DOMContentLoaded",()=>{
(()=>{const studio=document.body.hasAttribute("data-studio");
  const allTabs = [...document.querySelectorAll('[role="tab"]')];
  const courses = allTabs.slice(3);
  const tabs=studio?allTabs.filter(tab=>tab.id!=='tab-arcade'):allTabs.slice(0,3);
  allTabs[2].hidden=studio;
  if(location.hostname.endsWith('.workers.dev'))
    for(const a of document.querySelectorAll('#arcade a'))a.href='https://dragonpro9827.github.io/dyslexus/'+a.getAttribute('href');
  const group = document.createElement("button"),
    sub = document.createElement("div");
  group.textContent = "University";
  group.id = "university";
  group.setAttribute("aria-controls", "courses");
  sub.id = "courses";
  sub.setAttribute("aria-label", "Courses");
  sub.setAttribute("role", "group");
  const main = tabs[0].parentNode;
  main.after(sub);
  main.append(group);
  sub.append(...courses);
  if(!studio){group.hidden=true;sub.hidden=true;for(const tab of courses)document.getElementById(tab.getAttribute("aria-controls")).hidden=true;}
  let lastCourse = courses[0];
  group.onclick = () =>
    selectTab(lastCourse.getAttribute("aria-controls"), true);
  const page=document.querySelector(".page");
  const sectionName=()=>location.hash.replace(/^#\/?/,"");
  function preserveViewport(){
    // Keep the new document tall enough while a shorter panel is selected.
    const y=window.scrollY;
    if(y>0) page.style.minHeight=Math.ceil(y+window.innerHeight)+"px";
    else page.style.removeProperty("min-height");
  }
  window.addEventListener("scroll",()=>{
    if(window.scrollY<1 && page.style.minHeight)page.style.removeProperty("min-height");
  },{passive:true});
  function selectTab(id, updateURL) {
    const before=window.scrollY;
    if (!studio) preserveViewport();
    const current =
      tabs.find((t) => t.getAttribute("aria-controls") === id) || tabs[0];
    sub.hidden = !studio||!courses.includes(current);
    group.setAttribute("aria-expanded", String(!sub.hidden));
    if (!sub.hidden) lastCourse = current;
    tabs.forEach((tab) => {
      const selected = tab === current;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden =
        !selected;
    });
    if (studio) {
      window.dispatchEvent(
        new CustomEvent("orbit:section", {
          detail: current.getAttribute("aria-controls"),
        }),
      );
    } else {
      const row = current.parentElement;
      if (
        current.offsetLeft < row.scrollLeft ||
        current.offsetLeft + current.offsetWidth >
          row.scrollLeft + row.clientWidth - 32
      ) {
        row.scrollLeft =
          current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2;
      }
    }
    if (
      updateURL &&
      location.hash !== "#" + current.getAttribute("aria-controls")
    ) {
      const url=new URL(location.href);url.search="";url.hash=current.getAttribute("aria-controls");history.pushState(null,"",url);
    }
    if(!studio)window.dispatchEvent(new CustomEvent('dx:tab-selected',{detail:current.getAttribute('aria-controls')}));
    if(!studio && updateURL && window.scrollY!==before)
      window.scrollTo({top:before,behavior:"instant"});
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      if (!tab.isContentEditable)
        selectTab(tab.getAttribute("aria-controls"), true);
    });
    tab.addEventListener("keydown", (event) => {
      let index = i;
      if (event.key === "ArrowRight") index = (i + 1) % tabs.length;
      else if (event.key === "ArrowLeft")
        index = (i + tabs.length - 1) % tabs.length;
      else if (event.key === "Home") index = 0;
      else if (event.key === "End") index = tabs.length - 1;
      else return;
      event.preventDefault();

      selectTab(tabs[index].getAttribute("aria-controls"), true);tabs[index].focus({preventScroll:true});
    });
  });
  function restore(){
    if (sectionName() !== "edit") selectTab(sectionName(),false);
  }
  window.addEventListener("popstate", restore);
  window.addEventListener("hashchange", restore);
  selectTab(sectionName(), false);
})();

});