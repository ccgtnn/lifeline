import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, mkdtempSync, rmSync, readdirSync, copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

test('Сборка Pages устанавливается из подпапки, автономный HTML остаётся независимым', t=>{
  const dir=mkdtempSync(join(tmpdir(),'lifeline-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  for(const file of readdirSync('.', {withFileTypes:true})){
    if(file.isFile()) copyFileSync(file.name,join(dir,file.name))
  }
  execFileSync(process.execPath,['build.js'],{cwd:dir})
  const read=path=>readFileSync(join(dir,path),'utf8')
  const {version}=JSON.parse(read('package.json'))
  const html=read('dist/site/index.html')
  assert.match(html,/rel="manifest" href="\.\/manifest.webmanifest"/)
  assert.match(html,/register\('\.\/sw\.js'/)
  assert.doesNotMatch(read('dist/site/sw.js'), /__BUILD__/)
  assert.doesNotMatch(read('dist/Lifeline-v'+version+'.html'),/manifest.webmanifest|serviceWorker|setupInstall/)
  const manifest=JSON.parse(read('dist/site/manifest.webmanifest'))
  const base='https://example.org/lifeline/'
  for(const field of ['id','scope','start_url'])assert.equal(new URL(manifest[field],base).href,base)
  assert.equal(manifest.display,'standalone')
  for(const size of [180,192,512]){
    const src='icon-'+size+'.png'
    if(size===180)assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="./'+src+'"'))
    else assert.ok(manifest.icons.some(icon=>icon.src===src && icon.sizes===size+'x'+size && icon.type==='image/png' && (!icon.purpose || icon.purpose==='any')))
    const png=readFileSync(join(dir,'dist/site',src))
    assert.equal(png.readUInt32BE(16),size)
    assert.equal(png.readUInt32BE(20),size)
  }
})
