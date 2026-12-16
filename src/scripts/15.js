document.addEventListener("DOMContentLoaded",()=>{
(() => {
  // Before any component mounts, keep a pristine static page for the editor.
  const source = location.protocol==='file:' ? '<!doctype html>\n' + document.documentElement.outerHTML : '';
  const node = document.getElementById('site-content');
  const start = source.indexOf(node.outerHTML);
  const end = start + node.outerHTML.length;
  const data = JSON.parse(node.textContent);
  window.siteData = data;
  window.exportSite = next => {
    if (start < 0) throw new Error('Original site data could not be located.');
    const encoded = JSON.stringify(next, null, 2).replace(/</g, '\\u003c');
    return source.slice(0,start) + '<script type="application/json" id="site-content">' +
      encoded + '</' + 'script>' + source.slice(end);
  };
})();

});