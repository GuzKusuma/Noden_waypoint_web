import {test} from 'node:test'
import assert from 'node:assert/strict'
import feedback from './api/feedback.js'
const post=(body,headers={})=>feedback.fetch(new Request('https://demo.example/api/feedback',{
  method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)
}))
const item={id:'0'.repeat(32),suggestion:'  Keep the floor labels.  '}

test('Reject invalid methods, origins, content and suggestions',async()=>{
  assert.equal((await feedback.fetch(new Request('https://demo.example/api/feedback'))).status,405)
  assert.equal((await post(item,{origin:'https://different.example'})).status,403)
  assert.equal((await post(item,{'Content-Type':'text/plain'})).status,415)
  for(const value of [null,{}, {...item,suggestion:' '},{...item,suggestion:'x'.repeat(701)},{...item,id:'invalid'}]){
    assert.equal((await post(value)).status,400)
  }
})

test('Only report success after provider acceptance and use a fixed recipient',async t=>{
  const saved=process.env.FEEDBACK_TO
  t.after(()=>{if(saved===undefined)delete process.env.FEEDBACK_TO;else process.env.FEEDBACK_TO=saved})
  process.env.FEEDBACK_TO='owner@example.com'
  const original=process.env.RESEND_API_KEY
  t.after(()=>{if(original===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=original})
  const mail=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'mock-id'}))
  delete process.env.RESEND_API_KEY
  assert.equal((await post(item)).status,503)
  assert.equal(mail.mock.callCount(),0)
  process.env.RESEND_API_KEY='test-only'
  for(let i=0;i<2;i++){
    const res=await post({...item,to:'someone@example.com'})
    assert.equal(res.status,202)
    assert.equal((await res.json()).ok,true)
    const [url,options]=mail.mock.calls[i].arguments
    assert.equal(url,'https://api.resend.com/emails')
    const payload=JSON.parse(options.body)
    assert.deepEqual(payload.to,['owner@example.com'])
    assert.equal(payload.text,item.suggestion.trim())
    assert.equal(options.headers['Idempotency-Key'],'noden-feedback/'+item.id)
  }
  mail.mock.mockImplementation(async()=>Response.json({error:'private provider info'},{status:403}))
  const failure=await post(item)
  assert.equal(failure.status,502)
  assert.doesNotMatch(await failure.text(),/private provider info/)
  mail.mock.mockImplementation(async()=>{throw Error('network')})
  assert.equal((await post(item)).status,502)
  assert.equal((await post(item)).status,502)
  assert.equal((await post(item)).status,429)
})

