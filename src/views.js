import {add,words,split,empty,streak} from './core.js'

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const tabs={home:'今日',library:'词库',study:'背诵',quiz:'等价测试',stars:'生词本',stats:'统计'}
const button=(act,label,cls='')=>`<button class="${cls}" data-act="${act}">${label}</button>`
export const go=(where,label,cls='')=>`<button class="${cls}" data-go="${where}">${label}</button>`
const title=(name,desc='')=>`<h1>${name}</h1><p>${desc}</p>`

const audio=text=>`<button class="audio" data-say="${esc(text)}" aria-label="播放 ${esc(text)}">${esc(text)} <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg></button>`
const details=x=>`<p class="definition">${esc(x.meaning)}</p><div class="tags">${split(x).map(audio).join('')}</div>`


export function buildViews({data,date,p,view,source,day,query,session,test,book,due,stars,log,batch,unseen,filtered,page}){
  const star=x=>button('star:'+x.id,data.cards[x.id]?.star?'★ 已收藏':'☆ 收藏','star')
  const speed=()=>`<label>语速 <input id="rate" type="range" min=".65" max="1.15" step=".01" value="${data.rate}"> <output>${data.rate.toFixed(2)}×</output></label>`
  function home(){
    const a=log(), n=due().length, b=batch(), count=b.length-unseen(b).length
    const tasks=[
      ['间隔复习',n?`${n} 个词到期，先回忆再看释义`:'今天没有到期词，可以回顾收藏',n?button('due','开始复习'):go('stars','看生词本')],
      ...(p.start<0?[]:!data.rows.length
        ?[['个人词书','选择自己的 CSV 或 TSV 文件，保存在此浏览器。',go('settings','导入词书')]]
        :b.length
          ?[['个人词书快筛',`第 ${p.start+1}–${p.start+b.length} 词 · 已学 ${count}/${b.length}`,button('batch','开始快筛')]]
          :[['个人词书','计划范围已结束，可继续自选或补学。',go('study','自主背诵')]]),
      ...(p.quiz?[['等价词测试',`已练 ${a.total} / ${p.quiz} 组 · 错题自动收藏`,button('test','开始测试')]]:[])
    ]
    const i=(Math.max(p.i,0)*5)%words.length
    const pick=words[i]
    return `<section class="hero">
      <div class="eyebrow">BOLIN GRE &nbsp; / &nbsp; ${p.exam || "公开预览"}</div>
      <h1>${p.left===null?'每天学一点，积少成多':p.left>0?'距考试还有 <strong>'+p.left+'</strong> 天':p.left===0?'今天考试，祝你顺利':'保持练习'}</h1>
      <p>${date.replaceAll('-','.')} &nbsp; · &nbsp; ${p.label} ${p.i>=0?'  /  第 '+(p.i+1)+' 天':''}</p>
      ${button(n?'due':unseen(b).length?'batch':p.start>=0?'new':'dueOrStars',p.quiz?(n?'复习到期词':!b.length&&p.start>=0?'背等价词':'开始学习')+'　→':'自由练习　→','light')}
      <div class="land" aria-hidden="true"><i></i></div>
    </section>
    <div class="metrics">${[['今日学习',a.seen.length,'词'],['待复习',n,'词'],['测试正确率',a.total?Math.round(a.right/a.total*100)+'%':'—',''],['连续打卡',streak(data.days,date),'天']].map(([t,v,u])=>`<div>${t}<b>${v} <small>${u}</small></b></div>`).join('')}</div>
    <div class="layout"><section><div class="row"><h2>今日任务</h2>${a.checked?'<b>✓ 已打卡</b>':button('check','今日打卡','primary')}</div>
    <p>${!p.quiz?'考试日，休息优先。':p.start<0?'今天不安排新词，优先回忆错词。':!data.rows.length?'练习 50 组原创示例，或在设置中导入个人词书。':'先快筛，再回顾第 1、3、7 天的错词。'}</p>
    ${tasks.map(([t,d,c],i)=>`<div class="task"><span>0${i+1}</span><div><b>${t}</b><p>${d}</p></div>${c}</div>`).join('')}</section>
    <section class="pick"><div class="eyebrow">WORD OF THE DAY</div><h2>${audio(pick.word)}</h2>${details(pick)}<hr>${star(pick)}</section></div>`
  }
  function results(){
    const list=filtered(), pages=Math.max(1,Math.ceil(list.length/30))
    page=Math.min(page,pages-1)
    const nav=`<div class="row pager"><span>共 ${list.length} 组</span><div><button data-act="prev" ${page===0?'disabled':''}>上一页</button> ${page+1} / ${pages} <button data-act="next" ${page+1===pages?'disabled':''}>下一页</button></div></div>`
    return nav+(list.length?`<div class="grid">${list.slice(page*30,page*30+30).map(x=>`<section><div class="row"><small>${x.day?'DAY '+x.day:'个人词书 · '+(+x.id.slice(1)+1)} ${data.cards[x.id]?.due?' · '+data.cards[x.id].due+' 复习':''}</small>${star(x)}</div><h3>${audio(x.word)}</h3>${details(x)}</section>`).join('')}</div>`+nav:
      `<section>${view==='library'&&source==='zw'&&!data.rows.length?go('settings','导入个人词书'):'暂无匹配词条。可在词库收藏，或调整搜索条件。'}</section>`)
  }
  function library(){
    return title(tabs[view],view==='stars'?'收藏与答错的词都会出现在这里。':'点击英文点读，支持搜索原词、等价词和中文。')+
      `<section class="tools">${view==='library'?`<select aria-label="词书" id="source"><option value="eq">示例等价词</option><option value="zw" ${source==='zw'?'selected':''}>个人词书</option></select>${source==='eq'?`<select id="day" aria-label="天数">${[0,1,2,3,4,5].map(n=>`<option value="${n}" ${n===day?'selected':''}>${n?'第 '+n+' 天':'全部 5 天'}</option>`).join('')}</select>`:''}`:''}
      <input type="search" id="query" placeholder="搜索单词或释义" aria-label="搜索" value="${esc(query)}">${button('filtered','背诵结果','primary')}${speed()}</section><div id="list">${results()}</div>`
  }
  function study(){
    if(!session) return title('单词背诵','自主选择范围，每次先回忆，再核对释义。')+`<div class="grid">${[
      ['new','等价词 · 未学',unseen(words).length],['zw','个人词书 · 未学',unseen(book()).length],
      ...(data.rows.length>3000?[['extra','补充词汇 · 选学',data.rows.length-3000]]:[]),
      ['due','到期复习',due().length],['stars','生词本',stars().length],['random','随机抽背',20]
    ].map(([act,t,n])=>`<section><h2>${t}</h2><p>${n} 词</p>${act==='zw'&&!data.rows.length?go('settings','导入词书'):button(act,'开始 →')}</section>`).join('')}</div>`
    const {list,label,index,show,known}=session, x=list[index]
    if(!x) return finish(label,`认识 ${known} / ${index} 词，不熟的词已加入生词本。`)
    return frame(label,index,list.length,`<div class="row">${speed()} ${star(x)}</div>
      <h1>${audio(x.word)}</h1>${show?details(x)+`<div class="actions">${button('miss','不熟 · 收藏')}${button('know','认识','primary')}</div>`:button('reveal','显示释义','primary')}`)
  }
  function frame(label,i,n,body){
    return `<section class="practice"><div class="row"><b>${label}</b>${i+1} / ${n} ${button('exit','退出')}</div><progress value="${i+1}" max="${n}"></progress>${body}</section>`
  }
  function finish(t,d){
    return `<section class="practice">${title(t+'完成',d)}${button('exit','继续练习')} ${go('home','返回今日','primary')}</section>`
  }
  function quiz(){
    if(!test) return title('等价词测试','选出原词条收录的等价词。其他选项也可能在不同语境中近义。')+
      `<section class="tools"><select id="range" aria-label="测试范围">${[0,1,2,3,4,5].map(n=>`<option value="${n}">${n?'第 '+n+' 天':'全部 5 天'}</option>`).join('')}</select>${[p.quiz||3,10,20].map(n=>button('test:'+n,n+' 题','primary')).join('')}${button('retry','生词本专项')}</section>`
    const {list,index,score,choice}=test, q=list[index]
    if(!q) return finish('等价测试',`答对 ${score} / ${index} 题，错词已安排复习。`)
    return frame('选择词表收录的等价词',index,list.length,`<h1>${audio(q.g.word)}</h1>
      <div class="options">${q.options.map((w,i)=>`<button data-act="choose:${i}" ${choice?'disabled':''} class="${!choice?'':w===q.answer?'yes':w===choice?'no':''}">${esc(w)}</button>`).join('')}</div>
      ${choice?`<h3>${choice===q.answer?'正确':'本题答案 · '+esc(q.answer)}</h3>${details(q.g)}${button('advance','下一步 →','primary')}`:''}`)
  }
  function stats(){
    const logs=Object.values(data.days), sum=k=>logs.reduce((n,a)=>n+a[k],0)
    return title('学习统计',`累计打卡 ${logs.filter(d=>d.checked).length} 天 · 测试答对 ${sum('right')} / ${sum('total')} 题 · 完成到期复习 ${sum('reviews')} 次`)+
      `<div class="layout"><section><h2>近 7 天 · 每日学习词数</h2>${Array.from({length:7},(_,i)=>{
        const d=add(date,i-6), a=data.days[d]||empty()
        return `<div class="row track"><span>${d.slice(5)} ${a.checked?'✓':''}</span><progress max="${Math.max(100,a.seen.length)}" value="${a.seen.length}"></progress>${a.seen.length}</div>`
      }).join('')}</section><section><h2>词书进度</h2>${[words,book()].map((list,i)=>{
        const n=list.length-unseen(list).length
        return `<p>${i?'个人词书':'示例等价词'} · 已学 ${n} / ${list.length}</p><progress max="${list.length||1}" value="${n}"></progress>`
      }).join('')}${go('settings','备份学习记录')}</section></div>`
  }
  function settings(){
    return title('设置与数据','词书和进度仅保存在当前浏览器。清除网站数据前请备份，换设备可手动恢复。')+
      `<div class="layout"><section><h2>个人词书 · 已导入 ${data.rows.length} 词</h2>
      <p>从首次导入当天起每天安排 100 词，也可从背诵页自主学习。仅使用你有权使用的资料。按原书顺序，从第一词开始，上传 UTF-8 CSV 或 TSV（上限 5000 行）。每行是单词和中文释义，用逗号或制表符分隔。可带 word,meaning 表头。追加时请重新导入含原词条的完整文件。</p>
      <input aria-label="导入词书" type="file" id="import" accept=".txt,.csv,.tsv"><hr>${speed()}</section>
      <section><h2>考试倒计时</h2><p>可选，个人设置保存在当前浏览器。</p><label>考试日期 <input id="exam" type="date" max="9999-12-31" value="${p.exam}"></label><hr><h2>备份与恢复</h2><p>JSON 备份包含私人词库、打卡和学习进度，请勿公开分享。</p>${button('export','导出备份','primary')} ${button('copy','查看备份文本')}<textarea hidden readonly aria-label="备份文本" id="backup"></textarea><hr><label>恢复并替换当前数据<input type="file" id="restore" accept=".json"></label></section></div>`
  }

  return {home,library,stars:library,study,quiz,stats,settings,results}
}
