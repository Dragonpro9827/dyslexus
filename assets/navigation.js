(()=>{const studio=document.body.hasAttribute("data-studio");
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const courses = tabs.slice(2);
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
  let lastCourse = courses[0];
  group.onclick = () =>
    selectTab(lastCourse.getAttribute("aria-controls"), true);
  function selectTab(id, updateURL) {
    const current =
      tabs.find((t) => t.getAttribute("aria-controls") === id) || tabs[0];
    sub.hidden = !courses.includes(current);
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

      selectTab(tabs[index].getAttribute("aria-controls"), true);tabs[index].focus();
    });
  });
  window.addEventListener("popstate", () =>
    selectTab(location.hash.slice(1), false),
  );
  window.addEventListener("hashchange", () =>
    selectTab(location.hash.slice(1), false),
  );
  selectTab(location.hash.slice(1), false);
})();
