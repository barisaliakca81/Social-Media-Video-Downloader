const paths = {
  link:'<path d="m10 13 4-4m-6 4-1 1a3.5 3.5 0 0 0 5 5l3-3a3.5 3.5 0 0 0 0-5m1 0 1-1a3.5 3.5 0 0 0-5-5L9 8a3.5 3.5 0 0 0 0 5"/>',
  paste:'<path d="M9 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-3"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h5"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
};
for (const icon of document.querySelectorAll('[data-icon]')) {
  icon.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+paths[icon.dataset.icon]+'</svg>';
}
const field=document.querySelector('#url');
const statusLine=document.querySelector('#status');
const retry=document.querySelector('#retry');
const submit=document.querySelector('#submit');
const paste=document.querySelector('#paste');
function feedback(text,error=false) {
  statusLine.classList.toggle('error',error);
  statusLine.textContent=text;
}
let fileUrl;
function clearDownload() {
  retry.replaceChildren();
  if(fileUrl)URL.revokeObjectURL(fileUrl);
  fileUrl=null;
}
field.addEventListener('input',()=>{feedback('');clearDownload();field.removeAttribute('aria-invalid');});
paste.addEventListener('click',async()=>{
  try {
    const value=await navigator.clipboard.readText();
    if(!value.trim())throw Error();
    field.value=value.trim();field.dispatchEvent(new Event('input'));field.focus();
  }catch{field.focus();feedback('Bağlantıyı alana elle yapıştırabilirsin.');}
});
async function prepareDownload(value) {
  const {socialVideo,prepareSocial}=await import('/platforms.js');
  const social=socialVideo(value);
  if(social){
    const result=await prepareSocial(social,feedback);
    if(result.blob){
      fileUrl=URL.createObjectURL(result.blob);
      return {download:fileUrl,filename:result.filename};
    }
    return result;
  }
  const {parsePost,lookup}=await import('/media.js');
  const post=parsePost(value);
  if(!post){
    field.setAttribute('aria-invalid','true');
    field.focus();
    throw new Error('TikTok, Instagram, YouTube veya X üzerinden bir video bağlantısı yapıştır.');
  }
  // Public media can be reachable on the visitor's connection even when
  // a provider temporarily refuses requests from the hosting region.
  let found=await lookup(post,'fx');
  if(found.state!=='ready')found=await lookup(post,'embed');
  if(found.state==='ready'){
    feedback('Video bulundu. MP4 dosyası alınıyor…');
    try {
      const media=await fetch(found.source,{credentials:'omit',referrerPolicy:'no-referrer'});
      if(!media.ok || !/^(video\/mp4|application\/octet-stream)/i.test(media.headers.get('content-type')||''))throw new Error();
      const blob=await media.blob();
      if(!blob.size)throw new Error();
      fileUrl=URL.createObjectURL(blob);
      return {download:fileUrl,filename:'klipcep-'+post.id+(post.index===null?'':'-'+(post.index+1))+'.mp4'};
    }catch{
      feedback('Dosya sunucu üzerinden hazırlanıyor…');
    }
  }
  const response=await fetch('/api/video?url='+encodeURIComponent(value));
  const result=await response.json();
  if(!response.ok)throw new Error(result.error);
  return result;
}
document.querySelector('form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(submit.disabled)return;
  clearDownload();
  if(!field.value.trim()){feedback('Önce bir gönderi bağlantısı yapıştır.',true);field.setAttribute('aria-invalid','true');field.focus();return;}
  submit.disabled=true;paste.disabled=true;field.readOnly=true;
  document.querySelector('#action').textContent='Hazırlanıyor…';
  feedback('Gönderideki video aranıyor…');
  try{
    const result=await prepareDownload(field.value.trim());
    const link=document.createElement('a');
    link.href=result.download;link.download=result.filename;link.textContent='İndirmeyi yeniden başlat';
    retry.append(link);link.click();
    feedback('Video hazır. İndirme başlamazsa aşağıdaki bağlantıyı kullan.');
  }catch(error){feedback(error.message==='Failed to fetch'?'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.':error.message||'Video hazırlanamadı. Tekrar dene.',true);}
  finally{submit.disabled=false;paste.disabled=false;field.readOnly=false;document.querySelector('#action').textContent='Videoyu indir';}
});

