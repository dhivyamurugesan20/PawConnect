import {Link} from 'react-router-dom'
import {Heart,MapPin} from 'lucide-react'
import Img from './Img'
import {useApp} from '../context/AppContext'
const tone={Available:'bg-sage text-primary',Pending:'bg-butter text-[#8a6a10]',Adopted:'bg-ink/10 text-ink'}
export default function PetCard({pet,full=false}){
  const {favs,toggleFav}=useApp(),fav=favs.includes(pet.id)
  return <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-1">
    <div className="relative overflow-hidden"><Img src={pet.img} alt={`${pet.name}, ${pet.breed}`} className="h-56 w-full object-cover transition duration-500 group-hover:scale-105"/>
      <button aria-label={fav?'Remove from favourites':'Add to favourites'} onClick={()=>toggleFav(pet.id)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow"><Heart size={18} className={fav?'fill-red-500 text-red-500':''}/></button>
      <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${tone[pet.status]||tone.Available}`}>{pet.status}</span></div>
    <div className="flex flex-1 flex-col gap-2 p-5">
      <div className="flex items-baseline justify-between"><h3 className="text-xl">{pet.name}</h3><span className="text-sm text-ink/70">{pet.age}</span></div>
      <p className="text-sm font-medium text-primary">{pet.breed} · {pet.gender}</p>
      <p className="flex items-center gap-1 text-sm text-ink/70"><MapPin size={14}/>{pet.location}</p>
      {full&&<p className="line-clamp-2 text-sm text-ink/80">{pet.description}</p>}
      <div className="mt-auto flex gap-2 pt-3"><Link to={`/pets/${pet.id}`} className="btn-ghost flex-1">{full?'View Details':'View Profile'}</Link>
        {full&&<Link to={`/apply/${pet.id}`} aria-disabled={pet.status==='Adopted'} className={`btn-primary flex-1 ${pet.status==='Adopted'?'pointer-events-none opacity-50':''}`}>Adopt Me</Link>}</div>
    </div></article>
}
