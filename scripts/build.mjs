import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = path => fs.readFileSync(path,'utf8');
const hash = data => createHash('sha256').update(data).digest('hex').slice(0,16);
const template = read('src/index.template.html');
const source = /@@DX_SOURCE:(src\/[\w/.-]+)@@/g;
const inline = template.replace(source,(_,path)=>read(path));
if(process.argv.includes('--standalone')){
  fs.writeFileSync('standalone.html',inline);
  process.exit(0);
}

const dir='assets/build';
fs.mkdirSync(dir,{recursive:true});
const files=[];
function emit(name,ext,data){
  data=data.replace(/[ \t]+$/gm,'').trimEnd()+'\n';
  const path=dir+'/'+name+'.'+hash(data)+'.'+ext;
  fs.writeFileSync(path,data);
  files.push(path);
  return path;
}
const css=[...template.matchAll(source)].map(m=>m[1]).filter(p=>p.endsWith('.css')&&!/\/(editor|owner)\.css$/.test(p))
  .map(path=>path.endsWith('/08.css')?read(path):read(path).replace(/\/\*[\s\S]*?\*\//g,''))
  .join('\n').replaceAll('url(assets/', 'url(../');
const style=emit('site','css',css);
// Leave research data in the source catalog. Exclude unused lookup URLs from the bundle.
function publicScript(id){
  const source=read('src/scripts/'+id+'.js');
  if(id!==20)return source;
  const skip=new Set(['lookupLinks','coverCandidates','repairCovers','editionBasis',
    'editionSource','coverStatus','referenceSource','coverReview','coverSourceCheck',
    'coverEdition','editionFamily','coverFamilyConfirmed']);
  return source.replace(/, fixture=(\[.*?\]), series=/,(_,data)=>{
    const rows=JSON.parse(data);
    return ', fixture='+JSON.stringify(rows,(k,v)=>skip.has(k)?undefined:v)+', series=';
  });
}
function bundle(name,ids){
  return emit(name,'js',ids.map(publicScript).join('\n;\n'));
}
const scripts=[bundle('shelf',[15,16,17,18,19,20]),bundle('sky',[21,24]),bundle('journal',[22,23,27])];
const owner=bundle('owner',[26]);
const ownerStyle=emit('owner','css',read('src/styles/owner.css'));
// Static Pages and local previews use relative URLs. The Worker serves the
// same document from another origin. Limit its temporary base to head assets.
const head=[
  '<script>if(location.hostname.endsWith(".workers.dev")&&!document.querySelector("base")){const base=document.createElement("base");base.id="dx-assets";base.href="https://dragonpro9827.github.io/dyslexus/";document.head.append(base)}</script>',
  '<link rel="stylesheet" href="'+style+'">',
  ...scripts.map(path=>'<script defer src="'+path+'"></script>'),
  '<script>document.getElementById("dx-assets")?.remove()</script>'
].join('\n');
const editor='<script>if(document.body.matches("[data-owner],[data-owner-preview]")){const root=location.hostname.endsWith(".workers.dev")?"https://dragonpro9827.github.io/dyslexus/":"";const css=document.createElement("link");css.rel="stylesheet";css.href=root+"'+ownerStyle+'";document.head.append(css);const script=document.createElement("script");script.src=root+"'+owner+'";document.head.append(script)}</script>';
const html=template.replace(/<style[^>]*>@@DX_SOURCE:src\/styles\/[\w.-]+@@<\/style>\s*/g,'')
  .replace('</head>',head+'\n</head>')
  .replace(/<script>@@DX_SOURCE:src\/scripts\/(?!01)[\w.-]+@@<\/script>\s*/g,'')
  .replace(source,(_,path)=>read(path))
  .replace('id="edit-trigger"','id="edit-trigger" hidden')
  .replace('</body>',editor+'\n</body>');
fs.writeFileSync('index.html',html);
const worker=read('src/service-worker.js').replace('__VERSION__',hash(html))
  .replace('__FILES__',JSON.stringify(files.filter(f=>f!==owner&&f!==ownerStyle)));
fs.writeFileSync('sw.js',worker);
for(const file of fs.readdirSync(dir)){
  if(/^(site|sky|shelf|journal|owner)\.[a-f0-9]{16}\.(js|css)$/.test(file)&&!files.includes(dir+'/'+file))
    fs.unlinkSync(dir+'/'+file);
}
console.log('Built',Buffer.byteLength(html),'bytes of HTML and',files.length,'versioned assets.');
