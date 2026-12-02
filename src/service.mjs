const badLink = 'x.com veya twitter.com üzerindeki bir gönderinin bağlantısını yapıştır.';
function fail(message,status){return Response.json({error:message},{status,headers:{'cache-control':'no-store'}});}
async function resolveVideo(url) {
  const post=parsePost(url.searchParams.get('url')?.trim());
  if(!post)return fail(badLink,400);
  const first=await lookup(post,'embed');
  const result=first.state==='ready'?first:await lookup(post,'fx');
  if(result.state!=='ready') {
    const states=[first.state,result.state];
    if(states.includes('no-mp4'))return fail('Bu video için bir MP4 sürümü bulunamadı.',422);
    if(states.includes('no-video'))return fail('Bu bağlantıda indirilebilir bir video bulunamadı.',422);
    if(states.every(state=>state==='missing'))return fail('Gönderi herkese açık kaynaklarda bulunamadı. Bağlantıyı kontrol et.',404);
    return fail('Şu anda video bilgisi alınamıyor. Biraz sonra tekrar dene.',503);
  }
  const source=result.source;
  const filename='klipcep-'+post.id+(post.index===null?'':'-'+(post.index+1))+'.mp4';
  return Response.json({filename,download:'/indir/'+filename+'?src='+encodeURIComponent(source)},{headers:{'cache-control':'no-store'}});
}
async function sendVideo(request,url) {
  const filename=url.pathname.slice(7);
  const source=url.searchParams.get('src');
  if(!/^klipcep-\d{2,20}(?:-[1-4])?\.mp4$/.test(filename)||!isMedia(source))return fail('Video bağlantısı geçersiz.',400);
  const headers=new Headers();
  const range=request.headers.get('range');
  if(range && /^bytes=\d*-\d*$/.test(range))headers.set('range',range);
  const response=await fetch(source,{method:request.method,headers,redirect:'error',signal:request.signal});
  if(!response.ok || !/^(video\/mp4|application\/octet-stream)/i.test(response.headers.get('content-type')||''))return fail('Video dosyası alınamadı. Gönderi bağlantısını tekrar yapıştır.',502);
  const out=new Headers({'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="'+filename+'"','X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'});
  for(const key of ['content-length','content-range','accept-ranges'])if(response.headers.has(key))out.set(key,response.headers.get(key));
  return new Response(response.body,{status:response.status,headers:out});
}
async function instagramSource(url) {
  const post=url.searchParams.get('post') || '';
  if(!/^(?:reel|p|tv)\/[\w-]{1,64}$/.test(post))return fail('Instagram gönderi bağlantısı geçersiz.',400);
  const response=await fetch('https://d.oginstagram.com/'+post+'/',{
    redirect:'manual',headers:{accept:'video/mp4',range:'bytes=0-31'},signal:AbortSignal.timeout(12000)
  });
  const location=response.headers.get('location');
  await response.body?.cancel();
  if(!location || response.status<300 || response.status>399)return fail('Instagram videosuna şu anda ulaşılamıyor.',502);
  const media=new URL(location);
  if(media.protocol!=='https:' || media.username || media.password || media.port ||
     !/(?:^|\.)(?:cdninstagram\.com|fbcdn\.net)$/.test(media.hostname) ||
     !/\.mp4$/i.test(media.pathname))return fail('Bu gönderide indirilebilir video bulunamadı.',422);
  return Response.json({source:media.href},{headers:{'cache-control':'no-store'}});
}
export default {async fetch(request) {
  const url=new URL(request.url);
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  try{
    if(url.pathname==='/api/instagram')return await instagramSource(url);
    if(url.pathname==='/api/video')return await resolveVideo(url);
    if(url.pathname.startsWith('/indir/'))return await sendVideo(request,url);
    const asset=Object.hasOwn(assets,url.pathname)&&assets[url.pathname];
    if(!asset)return new Response('Bulunamadı',{status:404});
    return new Response(request.method==='HEAD'?null:asset[1],{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  }catch{return fail('Video servisine bağlanılamadı. Biraz sonra tekrar dene.',503);}
}};

