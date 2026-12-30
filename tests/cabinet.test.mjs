import test from 'node:test'
import assert from 'node:assert/strict'
import {build,inch,parseLength,arch,presets,limits,dxf,csv} from '../case.js'
const m=build(presets.wall)
test('every imperial dimension on the grid round-trips',()=>{
  for(let n=0;n<=768;n++) {
    assert.equal(parseLength(inch(n)),n)
    assert.equal(parseLength(arch(n)),n)
    assert.equal(parseLength(n/16),n)
  }
  assert.equal(parseLength("2' 6-1/2\""),488)
  for(const bad of ['3 1/3','4/2','-7','0.12','22 mm','bad',''])assert.throws(()=>parseLength(bad))
})
test('reference cut schedule',()=>{
  assert.deepEqual(m.gaps,[176,176,176])
  assert.deepEqual(m.levels,[188,376])
  assert.equal(m.area,(36*11.75*2+28.5*11.75*2+28.375*11.5*2+30*36)/144)
  assert.equal(m.count,7)
  assert.equal(m.sw,454)
  assert.equal(m.sd,184)
  assert.equal(m.depth+m.b,m.d)
})
test('2,160 size combinations preserve panel boundaries without part collisions',()=>{
  for(const t of [8,10,12])for(const b of [4,8])for(const w of [192,373,480,768])
    for(const h of [192,269,524,575,576,768])for(const d of [128,225,320])for(let n=0;n<5;n++){
      const a=build({...presets.wall,t,b,w,h,d,n})
      assert.equal(a.gaps.reduce((a,b)=>a+b,0)+(n+2)*t,h)
      assert.ok(Math.max(...a.gaps)-a.shortest<=1)
      assert.equal(a.count,5+n)
      assert.equal(a.ok,h>=a.needed)
      a.boards.forEach((p,i)=>{
        for(let j=1;j<=3;j++)assert.ok(p[j]>=0&&p[j+3]>0&&p[j]+p[j+3]<=[0,w,d,h][j])
        for(const q of a.boards.slice(i+1)) {
          assert.ok([1,2,3].some(k=>p[k]+p[k+3]<=q[k]||q[k]+q[k+3]<=p[k]))
        }
      })
    }
})
test('failed dimensions and clearances cannot be exported',()=>{
  for(const [k,[l,h]] of Object.entries(limits)){
    for(const v of [l-1,h+1,l+.5])assert.throws(()=>build({...presets.wall,[k]:v}))
  }
  const invalid=build({...presets.wall,min:192})
  assert.ok(!invalid.ok)
  assert.throws(()=>csv(invalid))
  assert.throws(()=>dxf(invalid))
})
test('each blank has one closed CUT outline, including zero-shelf variants',()=>{
  for(const n of [0,1,2,3,4]){
    const p=build({...presets.wall,n,min:32})
    assert.equal(dxf(p).split('\r\n8\r\nCUT\r\n').length-1,5+n)
    assert.equal(csv(p).trim().split('\n').length,n?5:4)
  }
})