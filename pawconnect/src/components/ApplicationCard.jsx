import {useApp} from '../context/AppContext'
const tone={Pending:'bg-butter text-[#8a6a10]',Approved:'bg-sage text-primary',Rejected:'bg-red-100 text-red-700'}
export default function ApplicationCard({app,manage=false}){
  const {pets,setAppStatus}=useApp(),pet=pets.find(p=>p.id===app.petId)
  return <div className="card flex flex-wrap items-center gap-4 p-4">
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-sage/40">{pet&&<img src={pet.img} alt="" className="h-full w-full object-cover"/>}</div>
    <div className="min-w-[180px] flex-1"><div className="font-head font-bold">{pet?pet.name:'Removed pet'} <span className="font-body text-sm font-normal text-ink/60">· {pet?.breed}</span></div>
      <div className="text-sm text-ink/70">{manage?`${app.applicant} · ${app.email} · ${app.phone} · ${app.city}`:`Applied on ${app.date}`}</div>
      {manage&&<div className="text-xs text-ink/60">Applied on {app.date}</div>}</div>
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone[app.status]}`}>{app.status}</span>
    {manage&&app.status==='Pending'&&<div className="flex gap-2"><button className="btn-primary" onClick={()=>setAppStatus(app.id,'Approved')}>Approve</button><button className="btn-ghost" onClick={()=>setAppStatus(app.id,'Rejected')}>Reject</button></div>}
  </div>
}
