import {useState} from 'react'
import {useParams,Link,Navigate} from 'react-router-dom'
import {CheckCircle2,Upload} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {isEmail,isPhone,req} from '../utils/validators'
const F=({l,e,children})=><div><label className="label">{l}</label>{children}{e&&<p className="err">{e}</p>}</div>
export default function Apply(){
  const {id}=useParams(),{pets,apps,user,submitApp,toast}=useApp(),pet=pets.find(p=>String(p.id)===id)
  const [v,setV]=useState({applicant:user?.name||'',email:user?.email||'',phone:user?.phone||'',age:'',address:'',city:'',occupation:'',housing:'Apartment',experience:'No',owns:'No',reason:'',care:'',doc:'',terms:false}),[e,setE]=useState({}),[done,setDone]=useState(false)
  if(!user)return <Navigate to="/login" replace/>
  if(!pet)return <Navigate to="/pets" replace/>
  const applied=apps.some(a=>a.petId===pet.id&&(a.userEmail||a.email)===user.email&&a.status!=='Rejected')
  const block=user.role!=='adopter'?'Log in with an adopter account to apply.':pet.status==='Adopted'?`${pet.name} has already been adopted.`:applied?`You have already applied for ${pet.name}.`:''
  const s=k=>ev=>setV({...v,[k]:ev.target.type==='checkbox'?ev.target.checked:ev.target.value})
  const submit=ev=>{ev.preventDefault();const x={}
    if(!req(v.applicant))x.applicant='Enter your full name';if(!isEmail(v.email))x.email='Enter a valid email';if(!isPhone(v.phone))x.phone='Enter a valid phone number'
    if(!(+v.age>=18))x.age='You must be 18 or older';if(!req(v.address))x.address='Enter your address';if(!req(v.city))x.city='Enter your city';if(!req(v.occupation))x.occupation='Enter your occupation'
    if(v.reason.trim().length<20)x.reason='Tell us a bit more (20+ characters)';if(v.care.trim().length<20)x.care='Tell us a bit more (20+ characters)';if(!v.terms)x.terms='Accept the terms to continue'
    setE(x);if(Object.keys(x).length)return toast('Please fix the highlighted fields','err')
    submitApp({...v,petId:pet.id,userEmail:user.email});setDone(true);toast('Application submitted')}
  if(done)return <div className="mx-auto max-w-xl px-4 py-20 text-center"><CheckCircle2 size={64} className="mx-auto text-primary"/><h1 className="mt-4 text-3xl">Application sent for {pet.name}</h1><p className="mt-2 text-ink/75">The shelter will review it and update your status in your dashboard.</p><div className="mt-6 flex justify-center gap-3"><Link to="/dashboard" className="btn-primary">Track application</Link><Link to="/pets" className="btn-ghost">Browse more pets</Link></div></div>
  if(block)return <div className="mx-auto max-w-xl px-4 py-20 text-center"><h1 className="text-2xl">{block}</h1><Link to="/pets" className="btn-primary mt-6">Browse pets</Link></div>
  return <div className="mx-auto max-w-3xl px-4 py-12"><h1 className="text-3xl">Adopt {pet.name}</h1><p className="mt-1 text-ink/70">{pet.breed} · {pet.age} · {pet.location}</p>
    <form onSubmit={submit} noValidate className="card mt-6 grid gap-4 p-6 sm:grid-cols-2">
      <F l="Full name" e={e.applicant}><input className="input" value={v.applicant} onChange={s('applicant')}/></F><F l="Email address" e={e.email}><input className="input" value={v.email} onChange={s('email')}/></F>
      <F l="Phone number" e={e.phone}><input className="input" value={v.phone} onChange={s('phone')}/></F><F l="Age" e={e.age}><input type="number" className="input" value={v.age} onChange={s('age')}/></F>
      <F l="Address" e={e.address}><input className="input" value={v.address} onChange={s('address')}/></F><F l="City" e={e.city}><input className="input" value={v.city} onChange={s('city')}/></F>
      <F l="Occupation" e={e.occupation}><input className="input" value={v.occupation} onChange={s('occupation')}/></F>
      <F l="Housing type"><select className="input" value={v.housing} onChange={s('housing')}>{['Apartment','House','Villa','Rented home'].map(x=><option key={x}>{x}</option>)}</select></F>
      <F l="Do you have previous pet experience?"><select className="input" value={v.experience} onChange={s('experience')}><option>Yes</option><option>No</option></select></F>
      <F l="Do you currently own any pets?"><select className="input" value={v.owns} onChange={s('owns')}><option>Yes</option><option>No</option></select></F>
      <div className="sm:col-span-2"><F l="Why do you want to adopt this pet?" e={e.reason}><textarea rows={3} className="input" value={v.reason} onChange={s('reason')}/></F></div>
      <div className="sm:col-span-2"><F l="How will you care for this pet?" e={e.care}><textarea rows={3} className="input" value={v.care} onChange={s('care')}/></F></div>
      <div className="sm:col-span-2"><label className="label">Supporting documents (demo)</label><label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-primary/50 p-4 text-sm text-primary"><Upload size={18}/>{v.doc||'Choose a file'}<input type="file" className="hidden" onChange={ev=>setV({...v,doc:ev.target.files[0]?.name||''})}/></label></div>
      <div className="sm:col-span-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.terms} onChange={s('terms')}/>I agree to the adoption terms and conditions.</label>{e.terms&&<p className="err">{e.terms}</p>}</div>
      <button className="btn-primary py-3 sm:col-span-2">Submit application</button></form></div>
}
