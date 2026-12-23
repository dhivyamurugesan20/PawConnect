import {useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {LayoutDashboard,List,PlusCircle,Inbox,BadgeCheck,Wrench,Settings,PawPrint,Clock,Trash2,Pencil} from 'lucide-react'
import DashboardSidebar from '../components/DashboardSidebar'
import StatisticsCard from '../components/StatisticsCard'
import ApplicationCard from '../components/ApplicationCard'
import PetForm from '../components/PetForm'
import Img from '../components/Img'
import {useApp} from '../context/AppContext'
const items=[['overview','Overview',LayoutDashboard],['list','My Pet Listings',List],['add','Add New Pet',PlusCircle],['req','Adoption Requests',Inbox],['ok','Approved Adoptions',BadgeCheck],['manage','Manage Pets',Wrench],['settings','Profile Settings',Settings]]
const none=t=><div className="card p-12 text-center text-sm text-ink/70">{t}</div>
const Bars=({title,data})=><div className="card p-5"><h3 className="mb-3 text-lg">{title}</h3>{data.map(([l,n])=><div key={l} className="mb-2 flex items-center gap-3 text-sm"><span className="w-20">{l}</span><div className="h-3 flex-1 rounded-full bg-sage/40"><div className="h-3 rounded-full bg-primary" style={{width:n/Math.max(1,...data.map(d=>d[1]))*100+'%'}}/></div><span className="w-5 text-right">{n}</span></div>)}</div>
export default function ShelterDashboard(){
  const {user,pets:allPets,apps:allApps,addPet,updatePet,deletePet,logout,updateUser,toast}=useApp(),nav=useNavigate(),[tab,setTab]=useState('overview'),[edit,setEdit]=useState(null),[name,setName]=useState(user.name)
  const pets=allPets.filter(p=>p.shelter?.name===user.name),apps=allApps.filter(a=>pets.some(p=>p.id===a.petId))
  const pending=apps.filter(a=>a.status==='Pending'),ok=apps.filter(a=>a.status==='Approved')
  const save=d=>{edit?updatePet(edit.id,d):addPet(d);setEdit(null);setTab('list')}
  const views={
    overview:<div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatisticsCard icon={PawPrint} value={pets.length} label="Total Pets"/><StatisticsCard icon={List} value={pets.filter(p=>p.status==='Available').length} label="Available Pets"/><StatisticsCard icon={Clock} value={pending.length} label="Pending Applications" tone="bg-butter"/><StatisticsCard icon={BadgeCheck} value={pets.filter(p=>p.status==='Adopted').length} label="Successfully Adopted" tone="bg-peach/40"/></div>
      <div className="grid gap-4 lg:grid-cols-2"><Bars title="Pets by type" data={['Dog','Cat','Puppy','Kitten','Rabbit','Other'].map(t=>[t,pets.filter(p=>p.type===t).length])}/><Bars title="Applications by status" data={['Pending','Approved','Rejected'].map(t=>[t,apps.filter(a=>a.status===t).length])}/></div>
      <div className="card p-5"><h3 className="mb-2 text-lg">Upcoming visits</h3>{ok.filter(a=>a.visit&&new Date(a.visit)>new Date()).sort((a,b)=>a.visit.localeCompare(b.visit)).map(a=><p key={a.id} className="text-sm">{new Date(a.visit).toLocaleString('en-IN')}: {a.applicant} meets {pets.find(p=>p.id===a.petId)?.name}</p>)}{!ok.some(a=>a.visit&&new Date(a.visit)>new Date())&&<p className="text-sm text-ink/70">No visits booked yet.</p>}</div>
      <h3 className="text-xl">Latest requests</h3>{apps.length?<div className="space-y-3">{apps.slice(0,3).map(a=><ApplicationCard key={a.id} app={a} manage/>)}</div>:none('No requests yet.')}</div>,
    list:pets.length?<div className="grid gap-4 sm:grid-cols-2">{pets.map(p=><div key={p.id} className="card flex gap-4 p-3"><Img src={p.img} alt={p.name} className="h-24 w-24 rounded-2xl object-cover"/><div className="min-w-0 flex-1"><div className="font-head font-bold">{p.name}</div><div className="truncate text-sm text-ink/70">{p.breed} · {p.age} · {p.status}</div>
      <div className="mt-2 flex gap-2"><button className="btn-ghost !px-3 !py-1.5" onClick={()=>{setEdit(p);setTab('add')}}><Pencil size={14}/>Edit</button><button className="btn-ghost !px-3 !py-1.5 !text-red-600" onClick={()=>window.confirm(`Delete ${p.name}?`)&&deletePet(p.id)}><Trash2 size={14}/>Delete</button></div></div></div>)}</div>:none('No listings yet. Add your first pet from "Add New Pet".'),
    add:<PetForm key={edit?.id||'new'} initial={edit} shelter={user.name} onSubmit={save} onCancel={edit?()=>{setEdit(null);setTab('list')}:null}/>,
    req:apps.length?<div className="space-y-3">{apps.map(a=><ApplicationCard key={a.id} app={a} manage/>)}</div>:none('No adoption requests yet.'),
    ok:ok.length?<div className="space-y-3">{ok.map(a=><ApplicationCard key={a.id} app={a} manage/>)}</div>:none('Approved adoptions will appear here.'),
    manage:<div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-sage/40"><tr><th className="p-3">Pet</th><th>Type</th><th>Location</th><th>Status</th></tr></thead><tbody>{pets.map(p=><tr key={p.id} className="border-t border-sage/40"><td className="p-3 font-semibold">{p.name}</td><td>{p.type}</td><td>{p.location}</td><td><select className="input !w-auto !py-1" value={p.status} onChange={e=>{updatePet(p.id,{status:e.target.value})}}>{['Available','Pending','Adopted'].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>,
    settings:<form className="card grid max-w-xl gap-4 p-6" onSubmit={e=>{e.preventDefault();updateUser({name});toast('Shelter profile updated')}}><div><label className="label">Shelter name</label><input className="input" value={name} onChange={e=>setName(e.target.value)}/></div><div><label className="label">Email</label><input className="input bg-cream" value={user.email} disabled/></div><button className="btn-primary">Save profile</button></form>}
  return <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row"><DashboardSidebar title="Shelter dashboard" items={items} tab={tab} setTab={t=>{if(t!=='add')setEdit(null);setTab(t)}} onLogout={()=>{logout();nav('/')}}/><section className="min-w-0 flex-1"><h1 className="mb-6 text-3xl">{tab==='add'&&edit?`Edit ${edit.name}`:items.find(i=>i[0]===tab)[1]}</h1>{views[tab]}</section></div>
}
