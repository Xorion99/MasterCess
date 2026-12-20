import {z} from 'zod'
import {DateTime} from 'luxon'
export const zone='Europe/Rome',hour=3600000
export const local=(t:number)=>DateTime.fromMillis(t,{zone})
export const stamp=(v:string)=>DateTime.fromISO(v,{zone}).toMillis()
export const when=(t:number)=>local(t).setLocale('it').toFormat('ccc dd LLL yyyy · HH:mm')
export const money=(c:number)=>(c/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'})
export function check(value:unknown,message='Dati non validi'):asserts value{if(!value)throw Error(message)}
const cents=z.int().min(0).max(10000000),positive=z.int().positive().max(10000),time=z.int().positive().max(4102444800000)
export const name=z.string().trim().min(2).max(50)
const kind=z.object({label:name,description:z.string().max(300),price:cents,coach:z.boolean(),challenge:z.boolean(),active:z.boolean()})
const type=(label:string,price:number,coach=false,challenge=false,description='')=>({label,price,coach,challenge,active:true,description})
export const catalog={
UNDER_NET:type('Paste / Sotto rete',300,false,false,'Gesto offensivo sotto rete. Puoi portare da mangiare.'),
PHENOMENON:type('Il Fenomeno',50,false,false,'Dice «Facile!» e poi sbaglia.'),
CHALLENGE:type('Sfida persa',50,false,true),
VS_COACH_LOSS:type('Contro il mister',50,false,true),
COACH_CHALLENGE_LOSS:type('Voi contro di me',300,true,true),
COACH_ACE:type('Paradise · Ace subito',100,true),
COACH_DEMO:type('Maestro di tecnica… forse',100,true)}
export const params={tolleranza:5,secondaFascia:10,terzaFascia:15,lieve:100,medio:200,grave:300,orePreavviso:3,sconto:100,assenza:300,assenzaAvvisata:100,oreJolly:168,pagliaccio:200,frase:100,raddoppio:100,quarta:100,ottava:300,maggiorazione:100,oreScatto:168}
export const rules=z.object({version:positive,p:z.object(Object.fromEntries(Object.keys(params).map(k=>[k,cents])) as Record<keyof typeof params,typeof cents>),types:z.record(z.string().regex(/^[A-Z][A-Z_0-9]{1,39}$/),kind),days:z.array(z.int().min(1).max(7)).min(1).max(7),clock:z.iso.time({precision:-1})}).refine(({p,types})=>p.tolleranza<p.secondaFascia&&p.secondaFascia<p.terzaFascia&&p.oreJolly&&p.oreScatto&&p.assenzaAvvisata<=p.assenza&&Object.keys(catalog).every(k=>types[k]))
export type Rules=z.infer<typeof rules>
export const defaults:Rules={version:1,p:params,types:catalog,days:[1,5],clock:'21:30'}
export const order=['Immunità','Eroe','Vita','Credito']
export const row=z.object({poll:z.enum(['Ignoto','Confermato','Assente','Nessuna risposta']),status:z.enum(['In attesa','Presente','Assente']),notice:time.optional(),arrival:time.optional(),decision:z.enum(['Esente','Applica tariffa']).optional(),reason:z.string().max(300).optional(),phrase:z.enum(['Sì','No']).optional(),clown:z.enum(['Vita','Multa','Pareggio']).optional(),order:z.array(z.string()).length(4).refine(a=>order.every(k=>a.includes(k))),allocation:z.record(z.string(),cents).optional(),events:z.array(z.object({id:z.uuid(),code:z.string().max(40),outcome:z.enum(['Persa','Raddoppio perso','Raddoppio vinto','Rifiutato']).optional()})).max(500)})
export type Row=z.infer<typeof row>
export const blank=():Row=>({status:'In attesa',poll:'Ignoto',order,events:[]})
export const draft=z.object({rows:z.record(z.uuid(),row),hero:z.union([z.uuid(),z.literal('')]),mvp:z.union([z.uuid(),z.literal('')])})
export type Draft=z.infer<typeof draft>
export type Game=Draft&{id:string,t:number,state:'Prevista'|'Live'|'Chiusa'|'Annullata',key?:string,manual?:boolean,history?:boolean,coach:Record<string,boolean>,rules:Rules,closed?:number,reason?:string}
export const opening=z.object({cash:cents,debt:cents,rank:cents,extra:cents,at:time,cut:time,last:time.optional(),streak:z.int().min(0).max(11),hero:z.boolean(),mvp:z.boolean(),life:z.boolean()})
export type Member={id:string,name:string,active:boolean,coach:boolean,admin:boolean,photo:string|null,since:number}
export type Season={id:string,name:string,start:number,end:number,members:Record<string,Member>,games:Game[],open:Record<string,z.infer<typeof opening>>,payments:{id:string,uid:string,t:number,amount:number,by:string,changes:{delta:number,reason:string,by:string,t:number}[]}[],food:Record<string,number>,voids:Record<string,string>,global?:{amount:number,note:string},final?:{king:string,shit:string,dinner:string}}
export function calendar(s:Season,r:Rules,now:number){
const list:number[]=[]
for(let day=local(Math.max(now,s.start)).startOf('day');day.toMillis()<=Math.min(s.end,now+56*24*hour);day=day.plus({days:1})){
const t=stamp(day.toISODate()+'T'+r.clock)
if(t>=now&&t<=s.end&&r.days.includes(day.weekday)&&!s.games.some(g=>g.key===day.toISODate()||g.t===t))list.push(t)}
return list}
export function initial(){return {streak:0,best:0,cycles:0,last:0,next:0,hero:false,mvp:false,life:false}}
export type Progress=ReturnType<typeof initial>
export function assess(old:Progress,r:Row,coach:boolean,t:number,rule=defaults,hero=false,mvp=false,close=t+24*hour){
const p=rule.p,a={...old},here=r.status==='Presente'
check(r.status!=='In attesa','Completa le presenze')
check(here||(!r.events.length&&!r.arrival&&!r.clown&&!hero&&!mvp&&!r.phrase),'Verifica eventi e premi degli assenti')
check(coach?!hero&&!mvp&&!r.clown:!r.phrase,'Ruolo incompatibile')
check(!r.notice||r.notice<=(r.arrival||close),'Avviso successivo all’evento')
check(!r.arrival||r.arrival>=t&&r.arrival<=close,'Arrivo fuori sessione')
const fine=(id:string,code:string,label:string,base:number,challenge=false)=>({id,code,label,base,net:base,challenge,steps:[] as {bonus:string,before:number,discount:number,after:number}[]})
const fines:ReturnType<typeof fine>[]=[]
function reduce(f:ReturnType<typeof fine>,bonus:string,discount:number){
check(discount>=0&&discount<=f.net,'Allocazione non valida')
const before=f.net;f.net-=discount
if(discount)f.steps.push({bonus,before,discount,after:f.net})}
const minutes=Math.floor(((r.arrival||t)-t)/60000)
const late=minutes<=p.tolleranza?0:minutes<=p.secondaFascia?p.lieve:minutes<=p.terzaFascia?p.medio:p.grave
const unknown=!here&&!coach&&['Ignoto','Nessuna risposta'].includes(r.poll)
if(unknown)check(r.decision&&r.reason?.trim(),'Decidi e motiva l’assenza senza risposta')
const base=here?late:!coach&&(r.poll==='Confermato'||unknown&&r.decision==='Applica tariffa')?p.assenza:0
if(base||r.arrival){
const f=fine('auto',here?'LATE':'ABSENCE',here?'Ritardo':'Assenza',base)
if(!coach&&r.notice&&t>=old.next){
reduce(f,'Jolly',r.notice<=t-p.orePreavviso*hour?base:here?Math.min(base,p.sconto):base-p.assenzaAvvisata)
if(f.net<base){a.last=t;a.next=t+p.oreJolly*hour}}
fines.push(f)}
check(new Set(r.events.map(e=>e.id)).size===r.events.length)
for(const e of r.events){
const k=rule.types[e.code]
check(Object.hasOwn(rule.types,e.code)&&k.active&&k.coach===coach,'Multa non applicabile')
check(!e.outcome||e.code==='CHALLENGE')
fines.push(fine(e.id,e.code,k.label+(e.outcome?' · '+e.outcome:''),e.outcome==='Raddoppio perso'?p.raddoppio:e.outcome==='Raddoppio vinto'?0:k.price,k.challenge))}
if(r.clown==='Multa')fines.push(fine('clown','CLOWN','Pagliaccio',p.pagliaccio))
if(r.phrase==='No')fines.push(fine('phrase','CATCH','U PACCHIU',p.frase))
const streak=here&&!coach?old.streak+1:0
a.streak=streak%12;a.best=Math.max(old.best,streak);if(streak===12)a.cycles++
let credit=streak===4?p.quarta:streak===8?p.ottava:0
const useful=!coach&&(here||fines.some(f=>f.net>0))
const active=useful&&old.mvp?['MVP']:r.order.filter(k=>({Immunità:streak===12,Eroe:useful&&old.hero,Vita:here&&!coach&&old.life,Credito:credit>0}[k]))
if(r.allocation)check(active.includes('Credito')&&Object.keys(r.allocation).every(id=>fines.some(f=>f.id===id)),'Rivedi allocazione credito')
for(const k of active)for(const f of fines){
if(k==='Credito'){const n=r.allocation?r.allocation[f.id]??0:Math.min(f.net,credit);check(n<=credit,'Credito superato');reduce(f,k,n);credit-=n}
else if(k==='Vita'){if(f.net){reduce(f,k,f.net);break}}
else if(k==='Eroe')reduce(f,k,Math.floor(f.net/2))
else if(k==='MVP'||!f.challenge)reduce(f,k,f.net)}
if(useful){a.hero=hero;a.mvp=mvp}
if(here)a.life=r.clown==='Vita'
return {a,fines,credit,active,streak}}

