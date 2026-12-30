// Standalone offline build for mobile play. No runtime dependencies.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const css=read('style.css').replace('rooms.webp','data:image/webp;base64,'+readFileSync('rooms.webp').toString('base64'))
const bundledCss=css.replace('flat.webp','data:image/webp;base64,'+readFileSync('flat.webp').toString('base64'))
const js=['schedule','economy','career','home','physiology','psyche','behavior','engine','lab','economy-ui','career-ui','home-ui','app'].map(mod=>
  read(mod+'.js').replace(/^(?:import |export \{).*$/gm,'').replace(/^export /gm,'')
).join('\n')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Lifeline-v0.7.0.html',read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+bundledCss+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script>(()=>{'+js+'})();</script>'))
