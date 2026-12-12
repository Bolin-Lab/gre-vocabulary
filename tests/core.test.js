import test from 'node:test'
import assert from 'node:assert/strict'
import raw from '../src/groups.js'
import {words,plan,today,add,record,fresh,question,split,streak} from '../src/core.js'
import {parseBook,extend,restore} from '../src/storage.js'

const d='2025-01-01'
test('five days of original sample cards',()=>{
  assert.equal(raw.length,50)
  assert.equal(new Set(raw.map(g=>g.word)).size,50)
})
test('exactly one listed answer per question',()=>{
  for(const g of words){
    const q=question(g)
    assert.equal(new Set(q.options).size,4)
    assert.deepEqual(q.options.filter(v=>split(g).includes(v)),[q.answer])
  }
})
test('personal countdown and batches',()=>{
  assert.equal(plan(d).left,null)
  assert.equal(plan(add(d,1),d).start,100)
  assert.equal(plan(d,d,d).quiz,0)
  assert.equal(plan(d,d,add(d,2)).left,2)
})
test('review intervals, repeat practice, lapse and quiz counters',()=>{
  const s=fresh()
  record(s,d,'e0',false,true)
  assert.equal(s.cards.e0.star,true)
  assert.equal(s.days[d].total,1)
  for(const [i,next] of [[0,1],[1,3],[3,7],[7,14],[14,30],[30,60]]){
    record(s,add(d,i),'e0',true)
    record(s,add(d,i),'e0',true)
    assert.equal(s.cards.e0.due,add(d,next))
    assert.equal(s.days[add(d,i)].seen.length,1)
    assert.equal(s.days[add(d,i)].reviews,i?1:0)
  }
  record(s,add(d,31),'e0',false)
  assert.equal(s.cards.e0.due,add(d,32))
  s.days[d].checked=s.days[add(d,1)].checked=true
  assert.equal(streak(s.days,add(d,2)),2)
  assert.equal(streak(s.days,add(d,3)),0)
  assert.deepEqual(restore(JSON.stringify(s)),s)
})
test('private imports are validated, stable and append only',()=>{
  const rows=parseBook('\uFEFFword,meaning\r\n"fixture","a,b"\r\nsecond\t测试')
  assert.equal(rows[0].meaning,'a,b')
  assert.equal(extend(rows.slice(0,1),rows).length,2)
  assert.throws(()=>extend(rows,rows.slice(1)))
  assert.throws(()=>parseBook('bad'))
  assert.throws(()=>parseBook('x,y\n'.repeat(5001)))
  assert.throws(()=>restore('{}'))
  assert.throws(()=>restore(JSON.stringify({...fresh(),cards:{e9999:{}}})))
})
