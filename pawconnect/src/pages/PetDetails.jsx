import {useParams,Link} from 'react-router-dom'
import {MapPin,ShieldCheck,HeartPulse,Phone,Mail,Heart} from 'lucide-react'
import Img from '../components/Img'
import PetCard from '../components/PetCard'
import {useApp} from '../context/AppContext'
export default function PetDetails(){
  const {id}=useParams(),{pets,favs,toggleFav}=useApp(),pet=pets.find(p=>String(p.id)===id)
  if(!pet)return <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-3xl">This pet is no longer listed</h1><p className="mt-2 text-ink/70">They may have found a home already.</p><Link to="/pets" className="btn-primary mt-6">Browse other pets</Link></div>
  const similar=pets.filter(p=>p.type===pet.type&&p.id!==pet.id)
  const info=[['Breed',pet.breed],['Age',pet.age],['Gender',pet.gender],['Size',pet.size]]
  return <div className="mx-auto max-w-7xl px-4 py-12"><div className="grid gap-10 lg:grid-cols-2">
    <div><Img src={pet.img} alt={pet.name} className="aspect-[4/3] w-full rounded-[2rem] object-cover shadow-xl"/></div>
    <div><div className="flex items-start justify-between"><div><h1 className="text-4xl">{pet.name}</h1><p className="mt-1 flex items-center gap-1 text-ink/70"><MapPin size={16}/>{pet.location}</p></div>
      <button onClick={()=>toggleFav(pet.id)} aria-label="Favourite" className="grid h-11 w-11 place-items-center rounded-full bg-white shadow"><Heart className={favs.includes(pet.id)?'fill-red-500 text-red-500':''}/></button></div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{info.map(([k,v])=><div key={k} className="rounded-2xl bg-butter p-3"><div className="text-xs text-ink/60">{k}</div><div className="font-semibold">{v}</div></div>)}</div>
      <h3 className="mt-6 text-xl">About {pet.name}</h3><p className="mt-2 text-ink/80">{pet.description}</p>
      <div className="mt-3 flex flex-wrap gap-2">{pet.personality.map(t=><span key={t} className="rounded-full bg-sage px-3 py-1 text-sm text-primary">{t}</span>)}</div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="card p-4"><HeartPulse className="mb-1 text-primary"/><div className="font-semibold">Health</div><p className="text-sm text-ink/75">{pet.health}</p></div><div className="card p-4"><ShieldCheck className="mb-1 text-primary"/><div className="font-semibold">Vaccination</div><p className="text-sm text-ink/75">{pet.vaccination}</p></div></div>
      <h3 className="mt-6 text-xl">Adoption requirements</h3><p className="mt-1 text-sm text-ink/80">{pet.requirements}</p>
      <div className="card mt-6 p-4"><div className="font-semibold">{pet.shelter?.name||pet.shelter}</div>{pet.shelter?.phone&&<><p className="mt-1 flex items-center gap-2 text-sm"><Phone size={14}/>{pet.shelter.phone}</p><p className="flex items-center gap-2 text-sm"><Mail size={14}/>{pet.shelter.email}</p><a className="btn-ghost mt-3" target="_blank" rel="noreferrer" href={`https://wa.me/${pet.shelter.phone.replace(/\D/g,'')}?text=${encodeURIComponent(`Hi, I'd like to know more about ${pet.name}.`)}`}>Chat on WhatsApp</a></>}</div>
      <Link to={`/apply/${pet.id}`} className={`btn-primary mt-6 w-full py-3 ${pet.status==='Adopted'?'pointer-events-none opacity-50':''}`}>{pet.status==='Adopted'?'Already adopted':'Adopt Me'}</Link></div></div>
    {similar.length>0&&<section className="mt-16"><h2 className="mb-6 text-2xl">Similar pets</h2><div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{similar.slice(0,4).map(p=><PetCard key={p.id} pet={p}/>)}</div></section>}</div>
}
