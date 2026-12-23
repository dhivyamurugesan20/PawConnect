import {useState} from 'react'
import PetCard from '../components/PetCard'
import {useApp} from '../context/AppContext'
const qs=[['home','Where do you live?',['Apartment','House with a yard']],['time','Free time each day?',['Under 1 hour','1 to 3 hours','More than 3 hours']],['exp','Have you had a pet before?',['No','Yes']]]
export default function Match(){
  const {pets}=useApp(),[a,setA]=useState({})
  const score=p=>(a.home==='Apartment'?(p.size==='Small'?3:p.size==='Medium'?1:0):2)+(a.time==='Under 1 hour'?(['Cat','Rabbit','Other'].includes(p.type)?3:0):a.time==='More than 3 hours'?(['Dog','Puppy'].includes(p.type)?3:1):2)+(a.exp==='No'?(['Puppy','Kitten'].includes(p.type)?0:2):1)
  const done=qs.every(([k])=>a[k])
  const top=pets.filter(p=>p.status==='Available').sort((x,y)=>score(y)-score(x)).slice(0,3)
  return <div className="mx-auto max-w-5xl px-4 py-12"><h1 className="text-4xl">Find your pet match</h1>
    {qs.map(([k,q,o])=><fieldset key={k} className="mt-6"><legend className="mb-2 font-semibold">{q}</legend><div className="flex flex-wrap gap-2">{o.map(x=><button key={x} aria-pressed={a[k]===x} onClick={()=>setA({...a,[k]:x})} className={a[k]===x?'btn-primary':'btn-ghost'}>{x}</button>)}</div></fieldset>)}
    {done&&<><h2 className="mb-4 mt-10 text-2xl">Your best matches</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{top.map(p=><PetCard key={p.id} pet={p} full/>)}</div></>}</div>
}
