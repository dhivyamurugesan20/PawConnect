import {useState} from 'react'
import {req} from '../utils/validators'
const empty={name:'',type:'Dog',breed:'',age:'',gender:'Male',size:'Medium',description:'',health:'',vaccination:'Fully vaccinated',location:'',requirements:'',img:'',status:'Available'}
export default function PetForm({initial,onSubmit,onCancel,shelter}){
  const [v,setV]=useState(initial||empty),[e,setE]=useState({})
  const s=k=>ev=>setV({...v,[k]:ev.target.value})
  const file=ev=>{const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>setV(p=>({...p,img:r.result}));r.readAsDataURL(f)}
  const submit=ev=>{ev.preventDefault();const x={};['name','breed','age','description','health','location','requirements'].forEach(k=>{if(!req(v[k]))x[k]='Required'});if(!x.age&&isNaN(parseFloat(v.age)))x.age='Start with a number, like 4 months';setE(x);if(Object.keys(x).length)return
    const yrs=parseFloat(v.age)/(/month/i.test(v.age)?12:/week/i.test(v.age)?52:1);const fallback={Dog:'1552053831-71594a27632d',Cat:'1574158622682-e40e69881006',Puppy:'1587300003388-59208cc962cb',Kitten:'1518791841217-8f162f1e1131',Rabbit:'1585110396000-c9ffd4e4b308',Other:'1548767797-d8c844163c4c'}[v.type]
    onSubmit({...v,ageYrs:yrs,personality:initial?.personality||['Friendly','Gentle'],img:v.img||`https://images.unsplash.com/photo-${fallback}?auto=format&fit=crop&w=900&q=80`,shelter:initial?.shelter||{name:shelter,phone:'',email:''}})}
  const T=(k,l,span)=><div className={span?'sm:col-span-2':''}><label className="label">{l}</label>{span==='area'?<textarea rows={3} className="input" value={v[k]} onChange={s(k)}/>:<input className="input" value={v[k]} onChange={s(k)}/>}{e[k]&&<p className="err">{e[k]}</p>}</div>
  const S=(k,l,o)=><div><label className="label">{l}</label><select className="input" value={v[k]} onChange={s(k)}>{o.map(x=><option key={x}>{x}</option>)}</select></div>
  return <form onSubmit={submit} noValidate className="card grid gap-4 p-6 sm:grid-cols-2">
    {T('name','Pet name')}{S('type','Pet type',['Dog','Cat','Puppy','Kitten','Rabbit','Other'])}{T('breed','Breed')}{T('age','Age (e.g. 2 years)')}{S('gender','Gender',['Male','Female'])}{S('size','Size',['Small','Medium','Large'])}
    {T('location','Location')}{S('vaccination','Vaccination status',['Fully vaccinated','Partially vaccinated','Not vaccinated'])}{T('description','Description','area')}{T('health','Health details','area')}{T('requirements','Adoption requirements','area')}
    <div className="sm:col-span-2"><label className="label">Pet image</label><input type="file" accept="image/*" onChange={file} className="text-sm"/>{v.img&&<img src={v.img} alt="Preview" className="mt-2 h-24 rounded-xl object-cover"/>}</div>
    <div className="flex gap-3 sm:col-span-2"><button className="btn-primary">{initial?'Save changes':'Add pet'}</button>{onCancel&&<button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}</div></form>
}
