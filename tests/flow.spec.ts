import {test,expect} from '@playwright/test'
import {db,issue} from '../server/db'
import {dt} from '../app/ui'
test('Accesso, sessione, pagamento, ranking e nuovo login',async({page,request})=>{
expect(process.env.DATABASE_URL).toMatch(/^postgres:\/\/[^/]*@127\.0\.0\.1:55439\/mastercess_test[0-9]*$/)
const api=async(action:string,data={})=>request.post('/api',{headers:{Origin:'http://localhost:3001'},data:{action,...data}})
expect((await api('read')).status()).toBe(401)
expect((await request.get('/api?asset=a.webp')).status()).toBe(401)
if((await db`select name from members`).every(m=>/^Test [0-9]+$/.test(m.name)))await db`truncate tokens,attempts,journal,seasons,members`;else throw Error("Database di test non isolato")
const name='Test '+Date.now(),now=Date.now()
const code=await db.begin(async q=>{
const [m]=await q`insert into members(name,admin,since) values(${name},true,now()-interval '2 days') returning id`
return issue(q,m.id,true)})
const button=(name:string)=>page.getByRole('button',{name,exact:true})
const click=async(name:string)=>button(name).click()
const fill=async(k:string,v:string)=>page.locator('input[name="'+k+'"]:visible').first().fill(v)
const ok=async()=>{await expect(page.getByRole('status')).toContainText('Operazione completata');await click('OK')}
page.on('pageerror',err=>console.log(err.message))
await page.goto('/')
await expect(button('Entra')).toBeEnabled()
for(const width of [320,375,390,768,1280]){
await page.setViewportSize({width,height:844})
expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width)
await page.screenshot({path:'/tmp/login'+width+'.png'})}
await page.setViewportSize({width:390,height:844})
await click('Primo accesso? Attiva account');await fill('code',code);await fill('pin','01234');await fill('confirm','01234');await click('Attiva account')
await click('Gestione')
if(await page.locator('input[name=start]').count()){
await fill('name','Campionato test');await fill('start',dt(now-86400000));await fill('end',dt(now+86400000*10));await click('Crea stagione →');await ok()}
await click('Sessioni')
await page.getByText('+ Allenamento',{exact:true}).click()
await fill('t',dt(now-60000));await click('Programma →');await ok()
await page.locator('button.wide').filter({hasText:'Prevista'}).first().click()
await click('Avvia sessione');await ok();await click('Tutti presenti')
await page.getByRole('button',{name:/Test /}).filter({hasText:name}).first().click()
for(let i=0;i<3;i++)await page.getByRole('button',{name:/Il Fenomeno/}).click()
await click('Anteprima chiusura');await click('Conferma operazione');await ok()
await page.reload();await page.getByRole('navigation').getByText('Cassa').click()
await page.locator('summary').filter({hasText:name}).click()
await click('Salda tutto →');await click('Conferma operazione');await ok()
await click('Ranking');await expect(page.locator('summary').filter({hasText:name})).toContainText('1,50')
await click('Profilo');await click('Esci');await fill('name',name);await fill('pin','01234');await click('Entra')
await expect(page.locator('.hero h2')).toContainText('0,00')
await page.screenshot({path:'/tmp/home.png',fullPage:true})
await page.context().setOffline(true);await expect(page.getByRole('status')).toContainText('offline')
await db.end()
})
