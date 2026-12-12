import groups from './groups.js'

const DAY = 86400000
export const today = (ms = Date.now()) => new Date(ms + 8*3600000).toISOString().slice(0,10)
export const add = (date,n) => new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10)

export function plan(date,first=date,exam=''){
  const i=Math.max(0,(Date.parse(date)-Date.parse(first))/DAY)
  const left=exam?(Date.parse(exam)-Date.parse(date))/DAY:null
  const rest=left===0
  const label=rest?'GRE 考试日':left===1?'考前减量':'词汇积累'
  return {i,start:rest||left===1?-100:i*100,label,left,quiz:rest?0:left===1?3:5,exam}
}
export const words = groups.map((g,i)=>({...g,id:'e'+i}))
export const split = g => g.equivalents.split(/,\s*/).filter(Boolean)
export const deck = rows => rows.map((r,i)=>({...r,id:'z'+i,equivalents:''}))
export const fresh = () => ({version:1,first:today(),exam:'',rows:[],cards:{},days:{},rate:0.82})
export const empty = () => ({seen:[],reviews:0,total:0,right:0,checked:false})

export function record(state,date,id,good,quiz=false){
  const day = state.days[date] ??= empty()
  const c = state.cards[id] ??= {}
  if(quiz){
    day.total++
    if(good) day.right++
    if(good) return
  }else{
    if(c.due && c.due<=date) day.reviews++
    if(!day.seen.includes(id)) day.seen.push(id)
  }
  if(!good) c.star=true
  // Cumulative recall points at 1, 3, 7, 14 and 30 days.
  if(!good || !c.due || c.due<=date){
    c.level = good && c.due ? Math.min(c.level+1,5) : 0
    c.due = add(date,[1,2,4,7,16,30][c.level])
  }
}
export function shuffle(items){
  const a=items.slice()
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
export function question(g){
  const valid=split(g)
  const norm=s=>s.toLowerCase().trim()
  const used=new Set([g.word,...valid].map(norm))
  const answer=shuffle(valid)[0], options=[answer]
  for(const item of shuffle(words)){
    if(used.has(norm(item.word)) || item.meaning===g.meaning) continue
    used.add(norm(item.word))
    options.push(item.word)
    if(options.length===4) break
  }
  return {g,answer,options:shuffle(options)}
}
export function streak(days,date){
  let d=days[date]?.checked?date:add(date,-1), n=0
  while(days[d]?.checked){ n++; d=add(d,-1) }
  return n
}
