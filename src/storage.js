import {fresh,words,deck} from './core.js'

export const key='bolin.gre.preview.v1'
export function parseBook(text){
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
  if(/^(word|单词)[,\t](meaning|释义|中文)$/i.test(lines[0])) lines.shift()
  if(!lines.length || lines.length>5000) throw Error('请导入 1–5000 行，保持词书顺序。')
  return lines.map((line,i)=>{
    const pair=line.match(/^("(?:[^"]|"")*"|[^,\t]+)[,\t](.+)$/)
    const clean=s=>s.trim().replace(/^"(.*)"$/,'$1').replaceAll('""','"').trim()
    if(!pair || !clean(pair[1]) || !clean(pair[2])) throw Error('数据第 '+(i+1)+' 行需要单词和释义，请用逗号或 Tab 分隔。')
    return {word:clean(pair[1]),meaning:clean(pair[2])}
  })
}
export function extend(old,rows){
  if(old.some((r,i)=>r.word!==rows[i]?.word || r.meaning!==rows[i]?.meaning))
    throw Error('已有词条不一致。为保护进度，只接受包含原有内容的顺序追加。')
  return rows
}
const date=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s
const count=n=>Number.isSafeInteger(n)&&n>=0
const dict=o=>o && typeof o==='object'&&!Array.isArray(o)
export function restore(text){
  const s=JSON.parse(text)
  const fail=()=>{throw Error('备份格式或版本不符，数据未替换。')}
  if(s?.version!==1||!date(s.first)||(s.bookStart!==undefined&&!date(s.bookStart))||(s.exam!==''&&!date(s.exam)) || !Array.isArray(s.rows)||s.rows.length>5000||!dict(s.cards)||!dict(s.days)||
    !Number.isFinite(s.rate)||s.rate<0.65||s.rate>1.15) fail()
  for(const r of s.rows) if(!dict(r)||![r.word,r.meaning].every(x=>typeof x==='string'&&x.trim())) fail()
  const ids=new Set([...words,...deck(s.rows)].map(x=>x.id))
  for(const [id,c] of Object.entries(s.cards)){
    if(!ids.has(id)||!dict(c)||(c.star!==undefined&&typeof c.star!=='boolean')||
      (c.due!==undefined && (!date(c.due)||!count(c.level)||c.level>5))) fail()
  }
  for(const [d,a] of Object.entries(s.days)){
    if(!date(d)||!dict(a)||!Array.isArray(a.seen)||!a.seen.every(id=>ids.has(id))||
      ![a.right,a.total,a.reviews].every(count)||a.right>a.total||typeof a.checked!=='boolean') fail()
  }
  return s
}
export function load(){
  const raw=localStorage.getItem(key)
  return raw===null?fresh():restore(raw)
}
export function save(state){
  localStorage.setItem(key,JSON.stringify(state))
}
