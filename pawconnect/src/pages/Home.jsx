import {Link} from 'react-router-dom'
import {Heart,Home as HomeIcon,PawPrint,Search,MessageCircle,FileText,Dog,Cat,Rabbit,Baby,Sparkles} from 'lucide-react'
import Img from '../components/Img'
import PetCard from '../components/PetCard'
import {useApp} from '../context/AppContext'
import {STORIES} from '../data/pets'
const cats=[['Dog','Dogs',Dog],['Cat','Cats',Cat],['Puppy','Puppies',Baby],['Kitten','Kittens',Sparkles],['Rabbit','Rabbits',Rabbit],['Other','Other Pets',PawPrint]]
const steps=[[Search,'Discover','Browse adorable pets waiting for a home.'],[MessageCircle,'Connect','Explore pet details and learn about their needs.'],[FileText,'Apply','Submit your adoption application.'],[HomeIcon,'Welcome Home','Give your new friend a loving home.']]
export default function Home(){
  const {pets}=useApp()
  return <>
  <section className="relative overflow-hidden"><div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-butter"/><div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-sage/50"/>
    <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
      <div><span className="inline-flex items-center gap-2 rounded-full bg-sage px-4 py-1.5 text-sm font-semibold text-primary"><PawPrint size={15}/>Find Your Forever Friend</span>
        <h1 className="mt-5 text-4xl leading-tight sm:text-5xl lg:text-6xl">Find Your New Best Friend. Give Them a Forever Home.</h1>
        <p className="mt-5 max-w-lg text-lg text-ink/75">Every pet deserves love, care and a safe home. Meet adorable pets waiting for someone just like you.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/pets" className="btn-primary px-7 py-3">Explore Pets</Link><Link to="/#how" className="btn-ghost px-7 py-3">How Adoption Works</Link></div>
        <p className="mt-6 flex items-center gap-2 text-sm font-medium"><Heart size={16} className="fill-peach text-peach"/>Join 2,500+ loving pet parents.</p></div>
      <div className="relative mx-auto w-full max-w-lg"><Img src={pets[0]?.img} alt="Happy golden retriever" className="aspect-[4/5] w-full rounded-[3rem] object-cover shadow-2xl"/>
        <Img src={pets[1]?.img} alt="Siamese cat" className="absolute -bottom-6 -left-6 h-36 w-36 rounded-full border-8 border-cream object-cover shadow-xl sm:h-44 sm:w-44"/>
        <div className="card absolute -right-2 top-8 flex items-center gap-3 p-3 sm:-right-6"><Heart className="fill-peach text-peach"/><div><div className="font-head font-black">150+</div><div className="text-xs">Pets Adopted</div></div></div>
        <div className="card absolute bottom-10 right-0 flex items-center gap-3 p-3 sm:-right-6"><HomeIcon className="text-primary"/><div><div className="font-head font-black">50+</div><div className="text-xs">Loving Shelters</div></div></div></div></div></section>
  <section className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 lg:grid-cols-4">{[['2,500+','Happy Pet Parents'],['150+','Pets Adopted'],['50+','Partner Shelters'],['300+','Pets Waiting for Homes']].map(([n,l])=>
    <div key={l} className="card p-6 text-center"><div className="font-head text-3xl font-black text-primary">{n}</div><div className="mt-1 text-sm">{l}</div></div>)}</section>
  <section className="mx-auto max-w-7xl px-4 pt-20"><div className="mb-8 flex items-end justify-between"><h2 className="text-3xl">Meet Your Future Best Friend</h2><Link to="/pets" className="btn-ghost">View All Pets</Link></div>
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{pets.filter(p=>p.status==='Available').slice(0,4).map(p=><PetCard key={p.id} pet={p}/>)}</div></section>
  <section className="mx-auto max-w-7xl px-4 pt-20"><h2 className="mb-8 text-3xl">Browse by Category</h2>
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{cats.map(([t,l,I])=><Link key={t} to={`/pets?type=${t}`} className="card flex flex-col items-center gap-3 p-6 transition hover:-translate-y-1 hover:bg-butter"><I className="text-primary" size={32}/><span className="font-head font-bold">{l}</span><span className="text-xs text-ink/60">{pets.filter(p=>p.type===t).length} waiting</span></Link>)}</div></section>
  <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-20"><h2 className="mb-8 text-3xl">How It Works</h2>
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">{steps.map(([I,t,d],i)=><div key={t} className="card p-6"><div className="mb-4 flex items-center justify-between"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage text-primary"><I/></span><span className="font-head text-3xl font-black text-peach">0{i+1}</span></div><h3 className="text-xl">{t}</h3><p className="mt-2 text-sm text-ink/75">{d}</p></div>)}</div></section>
  <section id="stories" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-20"><h2 className="mb-8 text-3xl">Success Stories</h2>
    <div className="grid gap-6 md:grid-cols-3">{STORIES.map(s=><div key={s.pet} className="card overflow-hidden"><Img src={s.img} alt={s.pet} className="h-56 w-full object-cover"/><div className="p-5"><h3 className="text-xl">{s.pet} <span className="font-body text-sm font-normal text-ink/60">adopted by {s.family}</span></h3><p className="mt-2 text-sm text-ink/80">{s.text}</p><p className="mt-3 text-xs font-semibold text-primary">Adopted {s.date}</p></div></div>)}</div></section>
  <section className="mx-auto mt-20 max-w-7xl px-4"><div className="rounded-[2.5rem] bg-gradient-to-br from-primary to-[#3b6651] p-10 text-center text-white md:p-16"><h2 className="text-3xl md:text-4xl">Your New Best Friend Is Waiting for You.</h2><Link to="/pets" className="btn-peach mt-8 px-8 py-3">Find Your Companion</Link></div></section></>
}
