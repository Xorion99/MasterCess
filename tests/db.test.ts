import {test,expect,afterAll} from 'vitest'
import {db,issue,hash,verify,derive} from '../server/db'
import {change} from '../server/service'
import {defaults,type Member} from '../domain'
afterAll(()=>db.end())
test('Ruoli, revoca e unicità invito',async()=>{
expect(process.env.DATABASE_URL).toContain('@127.0.0.1:55439/')
await expect(db.begin(async q=>{
const [m]=await q<Member[]>`insert into members(name) values(${'Prova '+crypto.randomUUID()}) returning *`
const raw=await issue(q,m.id,true)
expect((await q`select * from tokens where hash=${hash(raw)}`).length).toBe(1)
const c={request:crypto.randomUUID(),version:0,uid:m.id,action:'reset',data:{}}
for(const coach of [false,true])await expect(change(q,{...m,coach},c,undefined,defaults)).rejects.toThrow('Vietato')
await change(q,{...m,admin:true},c,undefined,defaults)
expect(await q`select * from tokens where hash=${hash(raw)}`).toHaveLength(0)
throw Error('rollback')
})).rejects.toThrow('rollback')
})
test('Il PIN mantiene gli zeri',async()=>{const v=await derive('0012');expect(await verify('0012',v)).toBe(true);expect(await verify('12',v)).toBe(false)})
