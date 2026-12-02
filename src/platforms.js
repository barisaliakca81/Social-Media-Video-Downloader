const videoApi = 'https://save.brianrianrehan.com';
const jobs = new Map();

// Canonical URLs keep tracking parameters and unrelated share text out of requests.
export function socialVideo(input) {
  const value = input.trim();
  if (value.length > 2500) return null;
  let url;
  try {
    url = new URL(value.includes('://') ? value : 'https://' + value);
  } catch { return null; }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname;
  if (['youtube.com','m.youtube.com','youtu.be'].includes(host)) {
    let id;
    if (host === 'youtu.be') id = path.match(/^\/([\w-]+)\/?$/)?.[1];
    else if (path === '/watch') id = url.searchParams.get('v');
    else id = path.match(/^\/(?:shorts|live|embed)\/([\w-]+)\/?$/)?.[1];
    if (/^[\w-]{11}$/.test(id || '')) return {platform:'YouTube', id, url:'https://www.youtube.com/watch?v=' + id};
  }
  if (host === 'instagram.com' || host === 'instagr.am') {
    const match = path.match(/^\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)\/?$/);
    if (match) {
      const kind = match[1] === 'reels' ? 'reel' : match[1];
      return {platform:'Instagram', id:match[2], url:'https://www.instagram.com/' + kind + '/' + match[2] + '/'};
    }
  }
  if (host === 'tiktok.com' || host === 'm.tiktok.com') {
    const match = path.match(/^\/@([\w.]+)\/video\/(\d{10,22})\/?$/);
    if (match) return {platform:'TikTok', id:match[2], url:'https://www.tiktok.com/@' + match[1] + '/video/' + match[2]};
    if (/^\/t\/[a-zA-Z0-9]+\/?$/.test(path)) return {platform:'TikTok', url:'https://www.tiktok.com' + path};
  }
  if (['vm.tiktok.com','vt.tiktok.com'].includes(host) && /^\/[a-zA-Z0-9]+\/?$/.test(path)) {
    return {platform:'TikTok', url:'https://' + host + path};
  }
  return null;
}

async function tiktokFile(post, feedback) {
  const endpoint = new URL('https://www.tikwm.com/api/');
  endpoint.searchParams.set('url', post.url);
  const response = await fetch(endpoint, {credentials:'omit', signal:AbortSignal.timeout(12000)});
  if (!response.ok) return null;
  const {code, data} = await response.json();
  if (code !== 0 || !data || data.images?.length || (post.id && String(data.id) !== post.id)) return null;
  const media = new URL(data.wmplay || data.play, endpoint);
  if (media.protocol !== 'https:' || media.username || media.password ||
      !/(?:^|\.)(?:tikwm\.com|tiktokcdn(?:-us|-eu)?\.com|tiktokv\.com)$/.test(media.hostname)) return null;
  feedback('TikTok videosu bulundu. MP4 dosyası alınıyor…');
  const file = await fetch(media, {credentials:'omit', referrerPolicy:'no-referrer',signal:AbortSignal.timeout(120000)});
  if (!file.ok || !/^(video\/mp4|application\/octet-stream)/i.test(file.headers.get('content-type') || '')) return null;
  const blob = await file.blob();
  if (await blob.slice(4,8).text() !== 'ftyp') return null;
  return {blob,filename:'klipcep-tiktok-' + data.id + '.mp4'};
}

async function requestJob(path, options) {
  const reply = await fetch(videoApi + path, {credentials:'omit',referrerPolicy:'no-referrer',
    signal:AbortSignal.timeout(100000), ...options});
  if (reply.status === 429) throw new Error('İndirme servisinin kullanım sınırına ulaşıldı. Biraz sonra tekrar dene.');
  if (reply.status === 413) throw new Error('Bu video indirme servisinin boyut sınırını aşıyor.');
  const payload = await reply.json().catch(() => ({}));
  if (!reply.ok || payload.success === false) {
    if ([400,404,422].includes(reply.status)) throw new Error('Video bulunamadı. Gönderinin herkese açık ve video içerdiğinden emin ol.');
    throw new Error('İndirme servisi şu anda yanıt veremiyor. Biraz sonra tekrar dene.');
  }
  return payload.data || payload;
}

export async function prepareSocial(post, feedback) {
  if (post.platform === 'Instagram') {
    const path=new URL(post.url).pathname.slice(1,-1);
    try {
      const response=await fetch('/api/instagram?post='+encodeURIComponent(path));
      if(response.ok){
        const {source}=await response.json();
        feedback('Instagram videosu bulundu. MP4 dosyası alınıyor…');
        const file=await fetch(source,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(120000)});
        if(file.ok && file.headers.get('content-type')?.startsWith('video/mp4')){
          const blob=await file.blob();
          if(await blob.slice(4,8).text()==='ftyp')return {blob,filename:'klipcep-instagram-'+post.id+'.mp4'};
        }
      }
    } catch { /* Try the video processing service when the CDN is unavailable. */ }
  }
  if (post.platform === 'TikTok') {
    const fast = await tiktokFile(post, feedback).catch(() => null);
    if (fast) return fast;
  }
  feedback(post.platform + ' videosu hazırlanıyor…');
  const endpoint = '/api/v1/download';
  let id = jobs.get(post.url);
  let job;
  if (!id) {
    job = await requestJob(endpoint + '?wait=false', {method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({url:post.url, format:'video', quality:'720p', outputFormat:'mp4'})});
    id = job.downloadId;
    if (!/^[\w-]{1,100}$/.test(id || '')) throw new Error('Video için indirme isteği oluşturulamadı.');
    jobs.set(post.url,id);
  }
  for (let attempt = 0; attempt < 90; attempt++) {
    if (!job) job = await requestJob(endpoint + '/' + id);
    if (job.status === 'completed') {
      jobs.delete(post.url);
      const file = new URL(job.downloadUrl || '/',videoApi);
      if (file.origin !== videoApi || !file.pathname.startsWith('/api/download/') ||
          !/\.mp4$/i.test(job.fileName || '')) throw new Error('Bu gönderi için MP4 dosyası hazırlanamadı.');
      return {download:file.href,filename:job.fileName};
    }
    if (['failed','cancelled','expired'].includes(job.status)) {
      jobs.delete(post.url);
      throw new Error(post.platform + ' bu video için indirilebilir dosya sağlamadı.');
    }
    const progress = Math.min(99,Math.max(0,Math.round(Number(job.progress)||0)));
    feedback((job.status === 'pending' ? 'Video sırada' : post.platform + ' videosu hazırlanıyor') + (progress ? ' · %' + progress : '…'));
    await new Promise(resolve => setTimeout(resolve,2500));
    job = null;
  }
  throw new Error('Video hâlâ hazırlanıyor. Aynı bağlantıyla tekrar denediğinde durumunu kontrol edeceğiz.');
}
