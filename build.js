// Standalone offline build for mobile play. No runtime dependencies.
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
writeFileSync('dist/Lifeline-v'+version+'.html',read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+bundledCss+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script>(()=>{'+js+'})();</script>'))
