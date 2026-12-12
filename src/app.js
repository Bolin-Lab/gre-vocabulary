import {buildViews,go,tabs} from './views.js'
import {today,plan,words,deck,shuffle,question,record,empty} from './core.js'
import {load,save,restore,extend,parseBook,key} from './storage.js'
import {speak} from './speech.js'

const $=sel=>document.querySelector(sel)
const main=$('main')
let data
try { data=load() } catch(e){
  main.textContent='无法读取本地记录，已停止写入。请检查浏览器存储权限或保留原数据后恢复。'
  throw e
}
function calendar(){
  const result=plan(date,data.first,data.exam)
  if(data.bookStart) result.start=plan(date,data.bookStart,data.exam).start
  return result
}
let date=today(), p=calendar(), view='home', source='eq', day=0, query='', page=0
let session, test, timer, stale=false
const book=()=>deck(data.rows)
const all=()=>[...words,...book()]
const due=()=>all().filter(x=>data.cards[x.id]?.due<=date)
const stars=()=>all().filter(x=>data.cards[x.id]?.star)
const log=()=>data.days[date]||empty()
const batch=()=>p.start<0?[]:book().slice(p.start,p.start+100)
const unseen=list=>list.filter(x=>!data.cards[x.id]?.due)
const done=()=>log().total+log().seen.length>0
function notify(message){
  clearTimeout(timer)
  $('#status').textContent=message
  timer=setTimeout(()=>$('#status').textContent='',3200)
}
function persist(){
  try {save(data)} catch {alert('保存失败。请立即到设置导出备份，并检查浏览器存储空间。')}
}
function filtered(){
  const list=view==='stars'?stars():source==='eq'?words:book()
  return list.filter(x=>(view==='stars'||!day||source==='zw'||x.day===day)&&
    [x.word,x.meaning,x.equivalents].some(s=>s.toLowerCase().includes(query.trim().toLowerCase())))
}
function start(list,label){
  if(!list.length) return notify('当前没有可练习的词')
  session={list,label,index:0,show:false,known:0}
  navigate('study')
}
function views(){
  if(view==='library'||view==='stars') page=Math.min(page,Math.max(0,Math.ceil(filtered().length/30)-1))
  return buildViews({data,date,p,view,source,day,query,session,test,book,due,stars,log,batch,unseen,filtered,page})
}
function render(){
  $('nav').innerHTML=Object.entries(tabs).map(([k,v])=>go(k,v,k===view?'active':'')).join('')
  main.innerHTML=views()[view]()
}
function navigate(to){
  view=to
  query=''
  page=0
  render()
  window.scrollTo(0,0)
}
function refresh(){
  if(today()!==date){
    date=today()
    p=calendar()
    render()
  }
}
window.addEventListener('focus',refresh)
setInterval(refresh,30000)
window.addEventListener('storage',e=>{
  if(e.key===key||e.key===null){
    stale=true
    main.textContent='其他页面已修改数据。请刷新本页后继续。'
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||stale) return
  if(today()!==date) return refresh()
  if(b.dataset.go) return navigate(b.dataset.go)
  if(b.dataset.say) return speak(b.dataset.say,data.rate)
  const [act,arg]=b.dataset.act.split(':')
  switch(act){
    case 'check':
      if(!done()) return notify('先完成至少一次背诵或答题，再来打卡')
      data.days[date].checked=true
      break
    case 'star': {
      const c=data.cards[arg]??={}
      c.star=!c.star
      break
    }
    case 'prev': case 'next':
      page+=act==='next'?1:-1
      window.scrollTo(0,0)
      return render()
    case 'filtered': return start(filtered(),'筛选词汇')
    case 'batch': return start(unseen(batch()).length?unseen(batch()):batch(),'今日快筛')
    case 'new': return start(unseen(words).length?unseen(words).slice(0,20):shuffle(words).slice(0,20),'等价词新学')
    case 'extra': return start(book().slice(3000),'补充词汇')
    case 'zw': return start(unseen(book()).slice(0,100),'个人词书')
    case 'random': return start(shuffle(all()).slice(0,20),'随机抽背')
    case 'due': return start(due(),'间隔复习')
    case 'dueOrStars': return start(stars().length?stars():shuffle(words).slice(0,3),'自由回忆')
    case 'stars': return start(stars(),'生词本')
    case 'reveal': session.show=true; return render()
    case 'know': case 'miss':
      record(data,date,session.list[session.index++].id,act==='know')
      if(act==='know') session.known++
      session.show=false
      break
    case 'exit':
      session=test=null
      return render()
    case 'test': case 'retry': {
      const range=Number($('#range')?.value||0)
      const list=words.filter(x=>act==='retry'?data.cards[x.id]?.star:!range||x.day===range)
      if(!list.length) return notify('生词本里还没有等价词')
      test={list:shuffle(list).slice(0,Number(arg)||p.quiz||3).map(question),score:0,index:0}
      return navigate('quiz')
    }
    case 'choose': {
      if(test.choice) return
      const q=test.list[test.index]
      test.choice=q.options[arg]
      const good=test.choice===q.answer
      if(good) test.score++
      record(data,date,q.g.id,good,true)
      break
    }
    case 'advance': test.index++; test.choice=null; return render()
    case 'copy': {
      const box=$('#backup')
      box.hidden=false
      box.value=JSON.stringify(data)
      box.select()
      return notify('请复制选中文本并另存为 UTF-8 JSON 文件')
    }
    case 'export': {
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
      link.download='bolin-gre-'+date+'.json'
      document.body.append(link)
      link.click()
      link.remove()
      return setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    }
  }
  persist()
  render()
})
main.oninput=e=>{
  if(stale) return
  if(e.target.id==='query'){
    query=e.target.value
    page=0
    $('#list').innerHTML=views().results()
  }
  if(e.target.id==='rate'){
    data.rate=+e.target.value
    $('output').textContent=data.rate.toFixed(2)+'×'
    persist()
  }
}
main.onchange=async e=>{
  if(stale) return
  const {id,value,files}=e.target
  if(id==='exam'){
    if(!e.target.validity.valid || (value && value.length!==10)) return
    data.exam=value
    p=calendar()
    persist()
    notify(value?'已设置考试日期':'已取消倒计时')
    return
  }
  if(id==='day') day=+value
  else if(id==='source'){source=value;day=0}
  else if(files?.length){
    try{
      if(files[0].size>4000000) throw Error('文件超过 4 MB')
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await files[0].arrayBuffer())
      if(stale) return
      if(id==='import'){
        const firstImport=!data.rows.length
        data.rows=extend(data.rows,parseBook(text))
        if(firstImport) data.bookStart=date
        p=calendar()
      }
      else{
        const restored=restore(text)
        if(!confirm('恢复将覆盖本设备现有词书和进度，确定继续？')) return
        data=restored
        p=calendar()
        session=test=null
      }
      persist()
      notify('已读取 '+data.rows.length+' 个 个人词书 词条')
    }catch(err){alert(err.message)}
  }else return
  page=0
  render()
}
render()
