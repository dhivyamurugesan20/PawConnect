import {useState,useEffect} from 'react'
import {useSearchParams,Link} from 'react-router-dom'
import {Search,SearchX} from 'lucide-react'
import PetCard from '../components/PetCard'
import {useApp} from '../context/AppContext'
const Sel=({l,v,on,o})=><div><label className="label">{l}</label><select className="input" value={v} onChange={e=>on(e.target.value)}><option value="">All</option>{o.map(x=><option key={x[0]??x} value={x[0]??x}>{x[1]??x}</option>)}</select></div>
const init={q:'',type:'',age:'',gender:'',loc:'',size:'',status:'',sort:'new'}
export default function FindPet(){
  const {pets}=useApp(),[sp]=useSearchParams(),[f,setF]=useState({...init,type:sp.get('type')||''}),[loading,setLoading]=useState(true)
  useEffect(()=>{const t=setTimeout(()=>setLoading(false),450);return()=>clearTimeout(t)},[])
  useEffect(()=>setF(p=>({...p,type:sp.get('type')||''})),[sp])
  const set=k=>v=>setF(p=>({...p,[k]:v}))
  const ageOk=p=>!f.age||(f.age==='u1'?p.ageYrs<1:f.age==='13'?p.ageYrs>=1&&p.ageYrs<=3:p.ageYrs>3)
  const list=pets.filter(p=>(!f.q||(p.name+p.breed).toLowerCase().includes(f.q.toLowerCase()))&&(!f.type||p.type===f.type)&&ageOk(p)&&(!f.gender||p.gender===f.gender)&&(!f.loc||p.location===f.loc)&&(!f.size||p.size===f.size)&&(!f.status||p.status===f.status)).sort((a,b)=>f.sort==='new'?b.created-a.created:a.created-b.created)
  return <div className="mx-auto max-w-7xl px-4 py-12"><h1 className="text-4xl">Find a Pet</h1><p className="mt-2 text-ink/70">{list.length} pets looking for a home.</p>
    <div className="relative mt-6"><Search className="absolute left-4 top-3 text-ink/50" size={18}/><input className="input pl-11" placeholder="Search by name or breed" value={f.q} onChange={e=>set('q')(e.target.value)}/></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
      <aside className="card h-fit space-y-4 p-5"><Sel l="Pet type" v={f.type} on={set('type')} o={['Dog','Cat','Puppy','Kitten','Rabbit','Other']}/><Sel l="Age" v={f.age} on={set('age')} o={[['u1','Under 1 year'],['13','1–3 years'],['4','4+ years']]}/><Sel l="Gender" v={f.gender} on={set('gender')} o={['Male','Female']}/>
        <Sel l="Location" v={f.loc} on={set('loc')} o={[...new Set(pets.map(p=>p.location))].sort()}/><Sel l="Size" v={f.size} on={set('size')} o={['Small','Medium','Large']}/><Sel l="Adoption status" v={f.status} on={set('status')} o={['Available','Pending','Adopted']}/>
        <div><label className="label">Sort by</label><select className="input" value={f.sort} onChange={e=>set('sort')(e.target.value)}><option value="new">Newest</option><option value="old">Oldest</option></select></div>
        <button className="btn-ghost w-full" onClick={()=>setF(init)}>Clear filters</button></aside>
      <div>{loading?<div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{[...Array(6)].map((_,i)=><div key={i} className="skel h-96"/>)}</div>
        :list.length?<div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{list.map(p=><PetCard key={p.id} pet={p} full/>)}</div>
        :<div className="card flex flex-col items-center gap-3 p-14 text-center"><SearchX size={40} className="text-primary"/><h3 className="text-xl">No pets match these filters</h3><p className="text-sm text-ink/70">Try removing a filter or searching a different breed.</p><button className="btn-primary" onClick={()=>setF(init)}>Clear filters</button></div>}</div></div></div>
}
