// Start-up: load the library, then show the page for the current URL.

window.addEventListener("hashchange", showPage);

loadLibrary().then(async () => {
  applyCourses();
  await books.load();
  showPage();
  if (photosPending) {
    await loadPhotos().then(showLoadedPhotos, () => {});
  }
  sync.start();
});
