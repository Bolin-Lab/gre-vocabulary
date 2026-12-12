export function speak(text,rate){
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance)
    return alert('此浏览器不支持发音，请用 Safari 或 Chrome 打开。')
  const api=window.speechSynthesis
  api.cancel()
  const u=new SpeechSynthesisUtterance(text)
  u.lang='en-US'
  u.rate=rate
  const voices=api.getVoices()
  const voice=voices.find(x=>x.lang==='en-US' && /Samantha|Alex|Google US English|English/i.test(x.name))
    || voices.find(x=>x.lang==='en-US') || voices.find(x=>x.lang.startsWith('en'))
  if(voice) u.voice=voice
  u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error)) alert('发音失败，请检查系统英语语音包和浏览器权限。')}
  api.speak(u)
}
