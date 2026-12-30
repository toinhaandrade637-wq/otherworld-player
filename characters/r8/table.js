export async function surface(file){
 const url=new URL('./textures/'+file,import.meta.url)
 const img=new Image()
 img.src=(await import(url.href)).default
 await img.decode()
 const out=document.createElement('canvas')
 out.width=img.naturalWidth;out.height=img.naturalHeight
 const ctx=out.getContext('2d')
 ctx.drawImage(img,0,0)
 return new Uint8Array(ctx.getImageData(0,0,out.width,out.height).data.buffer)
}
