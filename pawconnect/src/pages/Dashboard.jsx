import {useState} from 'react'
import {useNavigate,Link} from 'react-router-dom'
import {LayoutDashboard,User,FileText,Heart,History,Bell,Settings,CheckCircle2,Clock,CalendarDays} from 'lucide-react'
import DashboardSidebar from '../components/DashboardSidebar'
import StatisticsCard from '../components/StatisticsCard'
import ApplicationCard from '../components/ApplicationCard'
import PetCard from '../components/PetCard'
import {useApp} from '../context/AppContext'
const items=[['overview','Overview',LayoutDashboard],['profile','My Profile',User],['apps','My Applications',FileText],['favs','Favourite Pets',Heart],['history','Adoption History',History],['notes','Notifications',Bell],['settings','Settings',Settings]]
const Empty=({icon:I,t,d,to,cta})=><div className="card flex flex-col items-center gap-2 p-12 text-center"><I size={36} className="text-primary"/><h3 className="text-lg">{t}</h3><p className="text-sm text-ink/70">{d}</p><Link to={to} className="btn-primary mt-2">{cta}</Link></div>
export default function Dashboard(){
  const {user,apps,pets,favs,logout,updateUser,setVisit,toast}=useApp(),nav=useNavigate(),[tab,setTab]=useState('overview'),[p,setP]=useState({name:user.name,phone:user.phone||'',city:user.city||''})
  const mine=apps.filter(a=>a.email===user.email||a.userEmail===user.email),approved=mine.filter(a=>a.status==='Approved'),pending=mine.filter(a=>a.status==='Pending'),favPets=pets.filter(x=>favs.includes(x.id))
  const done=Math.round([p.name,user.email,p.phone,p.city].filter(Boolean).length/4*100)
  const list=a=>a.length?<div className="space-y-3">{a.map(x=><ApplicationCard key={x.id} app={x}/>)}</div>:<Empty icon={FileText} t="Nothing here yet" d="Applications you submit will show up here." to="/pets" cta="Find a pet"/>
  const views={
    overview:<div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatisticsCard icon={FileText} value={mine.length} label="Total Applications"/><StatisticsCard icon={CheckCircle2} value={approved.length} label="Approved"/><StatisticsCard icon={Clock} value={pending.length} label="Pending" tone="bg-butter"/><StatisticsCard icon={Heart} value={favPets.length} label="Favourite Pets" tone="bg-peach/40"/></div>
      <div className="card p-5"><div className="mb-2 flex justify-between text-sm font-semibold"><span>Profile completion</span><span>{done}%</span></div><div className="h-2 rounded-full bg-sage/50"><div className="h-2 rounded-full bg-primary" style={{width:done+'%'}}/></div></div>
      <div><h3 className="mb-3 text-xl">Recent applications</h3>{list(mine.slice(0,3))}</div>
      <div><h3 className="mb-3 text-xl">Meet and greet visits</h3>{approved.length?<div className="space-y-3">{approved.map(a=>{const pt=pets.find(x=>x.id===a.petId);return <div key={a.id} className="card flex flex-wrap items-center gap-3 p-4"><CalendarDays className="text-primary"/><span className="flex-1 text-sm">{a.visit?`Visit for ${pt?.name}: ${new Date(a.visit).toLocaleString('en-IN')}`:`Pick a time to meet ${pt?.name}`}</span><input type="datetime-local" aria-label="Visit time" className="input !w-auto" min={new Date().toISOString().slice(0,16)} value={a.visit||''} onChange={e=>e.target.value&&setVisit(a.id,e.target.value)}/></div>})}</div>:<p className="text-sm text-ink/70">You can book a visit once a shelter approves your application.</p>}</div></div>,
    profile:<form className="card grid max-w-xl gap-4 p-6" onSubmit={e=>{e.preventDefault();updateUser(p);toast('Profile updated')}}>{[['name','Full name'],['phone','Phone'],['city','City']].map(([k,l])=><div key={k}><label className="label">{l}</label><input className="input" value={p[k]} onChange={e=>setP({...p,[k]:e.target.value})}/></div>)}<div><label className="label">Email</label><input className="input bg-cream" value={user.email} disabled/></div><button className="btn-primary">Save profile</button></form>,
    apps:list(mine),
    favs:favPets.length?<div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{favPets.map(x=><PetCard key={x.id} pet={x}/>)}</div>:<Empty icon={Heart} t="No favourites yet" d="Tap the heart on any pet to save them here." to="/pets" cta="Browse pets"/>,
    history:approved.length?list(approved):<Empty icon={History} t="No adoptions yet" d="Approved adoptions will be listed here." to="/pets" cta="Find your companion"/>,
    notes:mine.length?<div className="space-y-3">{mine.map(a=>{const pt=pets.find(x=>x.id===a.petId);return <div key={a.id} className="card flex items-center gap-3 p-4 text-sm"><Bell size={18} className="text-primary"/>Your application for {pt?.name} is {a.status.toLowerCase()}.</div>})}</div>:<Empty icon={Bell} t="You're all caught up" d="Status updates will appear here." to="/pets" cta="Browse pets"/>,
    settings:<div className="card max-w-xl space-y-4 p-6">{['Email me about application updates','Send new pet alerts'].map(l=><label key={l} className="flex items-center justify-between text-sm">{l}<input type="checkbox" defaultChecked onChange={()=>toast('Preference saved')}/></label>)}<button className="btn-ghost" onClick={()=>toast('Password reset link sent (demo)')}>Change password</button></div>}
  return <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row"><DashboardSidebar title={`Hi, ${user.name.split(' ')[0]}`} items={items} tab={tab} setTab={setTab} onLogout={()=>{logout();nav('/')}}/><section className="min-w-0 flex-1"><h1 className="mb-6 text-3xl">{items.find(i=>i[0]===tab)[1]}</h1>{views[tab]}</section></div>
}
