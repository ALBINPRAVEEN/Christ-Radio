// HEAD metadata only. The app never downloads a broadcast during discovery.
export async function checkStreamHeaders(url, fetcher=fetch){
  try {
    const parsed=new URL(url);
    if(parsed.protocol!=="https:" || parsed.username || parsed.password) return "unknown";
    const response=await fetcher(parsed.href,{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(6000),headers:{"User-Agent":"radio-stream-health"}});
    if(response.ok && /^(audio\/|application\/(ogg|vnd\.apple\.mpegurl|x-mpegurl))/i.test(response.headers.get("content-type")||""))return "ready";
    // HEAD is often unsupported or redirected by broadcast hosts. That is not proof of a broken stream.
    if([404,410,500,502,503,504].includes(response.status))return "unavailable";
    return "unknown";
  }catch{return "unknown";}
}
export function directoryReportsAvailable(item){
  return Number(item?.lastcheckok)===1;
}
