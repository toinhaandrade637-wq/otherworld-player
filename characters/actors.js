// Public, camera-free entry. The same neutral costume can be brought to any set.
// Earlier episode fittings remain explicitly addressable via the archive.
import {build} from './r11/cast.js'
export {roster,episodes,actions} from './r11/cast.js'
export function createCharacter(options={}){
 const episode=options.episode??0
 const n=typeof episode==='string'&&/^ep0[0-8]$/i.test(episode)?Number(episode.slice(-1)):episode
 if(n>2&&n<=8&&![6,7,'徐主任','林序哥哥'].includes(options.id)&&options.allowDraft!==true&&options.costume!=='daily')
  throw RangeError('本集暂未定妆。需要跨场复用日常造型时，请传入 costume="daily"。')
 return build(options)
}
