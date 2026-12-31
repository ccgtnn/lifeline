// Standalone offline build for mobile play. No runtime dependencies.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const bundledCss=['rooms','city','people','flat','housing','excursions','hobbies'].reduce((css,id)=>{
  const file=id+'.webp'
  return css.replaceAll(file,'data:image/webp;base64,'+readFileSync(file).toString('base64'))
},read('style.css'))
const js=['schedule','time-off','gifts','referrals','gigs','recovery','economy','housing','city','requests','occasions','social','companions','excursions','career','home','physiology','psyche','hobbies','behavior','life','engine','lab','excursions-ui','time-off-ui','social-ui','city-ui','economy-ui','referrals-ui','career-ui','housing-ui','home-ui','life-ui','hobbies-ui','app'].map(mod=>
  read(mod+'.js').replace(/^(?:import |export \{).*$/gm,'').replace(/^export /gm,'')
).join('\n')
mkdirSync('dist',{recursive:true})
const {version}=JSON.parse(read('package.json'))
const template=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+bundledCss+'</style>')
function bundle(html, code){
  return html.replace('<script type="module" src="app.js"></script>',()=>'<script>(()=>{'+code+'})();</script>')
}
writeFileSync('dist/Lifeline-v'+version+'.html',bundle(template,js))

// Keep the downloadable file self-contained. Only the hosted game needs a worker.
const web=template.replace('</head>',()=>`<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png">
<link rel="icon" sizes="192x192" href="./icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Lifeline">
<style>${read('install.css')}</style>
</head>`)
const page=bundle(web,js+'\n'+read('install.js')+'\nsetupInstall(show)')
const site='dist/site/'
mkdirSync(site,{recursive:true})
writeFileSync(site+'index.html',page)
const hash=createHash('sha256').update(page)
for(const file of ['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']){
  const data=readFileSync(file)
  hash.update(data)
  writeFileSync(site+file,data)
}
const worker=read('sw.js')
writeFileSync(site+'sw.js',worker.replace('__BUILD__',hash.update(worker).digest('hex').slice(0,16)))
