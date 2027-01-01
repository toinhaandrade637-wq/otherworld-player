// Reuse only the project's five previously published wardrobe cutouts of Lin Xu.
import fs from 'node:fs'
import path from 'node:path'
const here = process.cwd()
const cast = path.resolve(here, '../..')
if(!fs.existsSync(path.join(cast,'r11','profile-0.bin'))) throw Error('Run at characters/lab/lin-xu on review/lin-xu-native')
const r11='repo/characters/r11'
fs.mkdirSync(r11,{recursive:true})
for(const f of ['anatomy.bin','profile-0.bin','dermis-0.webp'])fs.copyFileSync(path.join(cast,'r11',f),path.join(r11,f))
fs.mkdirSync('data17',{recursive:true})
fs.mkdirSync('lin17/studio/textures',{recursive:true})
for(const [file,fields] of [['archive.html',['face']],['photos-404b5758c84b.js',['side','half','back','full']]]){
 const raw=fs.readFileSync(path.join(cast,file),'utf8')
 for(const k of fields){
  const image=raw.match(new RegExp('p00'+k+'[^>]{0,35}[>"]data:image/webp;base64,([A-Za-z0-9+/=]+)'))
  if(!image)throw Error(k)
  fs.writeFileSync('app17/p00'+k+'.webp',Buffer.from(image[1],'base64'))
 }
}
