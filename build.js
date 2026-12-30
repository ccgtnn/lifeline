// Standalone offline build for mobile play. No runtime dependencies.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const css=read('style.css').replace('rooms.webp','data:image/webp;base64,'+readFileSync('rooms.webp').toString('base64'))
const js=read('engine.js').replace(/^export /gm,'')+'\n'+read('app.js').replace(/^import .*$/m,'')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Lifeline-v0.1.0.html',read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>'<script>(()=>{'+js+'})();</script>'))
