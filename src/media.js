function parsePost(value) {
  if(!value || value.length>2500)return null;
  let url;
  try{url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);}catch{return null;}
  if(!/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/.test(url.hostname)||url.username||url.password||url.port)return null;
  const post=url.pathname.match(/^\/(?:(?:[\w]+|i\/web)\/status|statuses|i\/status)\/(\d{2,20})(?:\/(?:video|photo)\/([1-4]))?\/?$/);
  return post && {id:post[1],index:post[2]?Number(post[2])-1:null};
}
function isMedia(value) {
  try{const u=new URL(value);return u.origin==='https://video.twimg.com'&&!u.username&&!u.password&&/\.mp4$/i.test(u.pathname);}catch{return false;}
}
function embedUrl(id) {
  const url=new URL('https://cdn.syndication.twimg.com/tweet-result');
  url.searchParams.set('id',id);
  url.searchParams.set('lang','tr');
  url.searchParams.set('token',(Number(id)/1e15*Math.PI).toString(36).replace(/[0.]/g,''));
  return url;
}

function selectVideo(items,index) {
  const playable=item=>['video','gif','animated_gif'].includes(item?.type);
  const video=index===null?items.find(playable):items[index];
  if(!playable(video))return {state:'no-video'};
  const variants=video.video_info?.variants ?? video.formats ?? [];
  const sorted=variants.filter(item=>isMedia(item.url)).sort((a,b)=>(b.bitrate??0)-(a.bitrate??0));
  const source=sorted[0]?.url ?? video.url;
  return isMedia(source)?{state:'ready',source}:{state:'no-mp4'};
}

async function lookup(post,provider) {
  const embed=provider==='embed';
  const endpoint=embed?embedUrl(post.id):'https://api.fxtwitter.com/2/status/'+post.id;
  try {
    const res=await fetch(endpoint,{headers:{accept:'application/json'},signal:AbortSignal.timeout(7500)});
    if(res.status===404)return {state:'missing'};
    if(!res.ok)return {state:'unavailable'};
    const data=await res.json();
    if(embed) {
      if(data.__typename==='TweetTombstone'||Object.keys(data).length===0)return {state:'missing'};
      if(data.id_str!==post.id)return {state:'unavailable'};
      const items=data.mediaDetails??(data.video?[{type:'video',video_info:data.video}]:[]);
      return selectVideo(items,post.index);
    }
    if(data.code===404||data.status?.type==='tombstone')return {state:'missing'};
    if(data.code!==200||data.status?.id!==post.id)return {state:'unavailable'};
    return selectVideo(data.status.media?.all??data.status.media?.videos??[],post.index);
  } catch {return {state:'unavailable'};}
}

export {parsePost, lookup, isMedia};