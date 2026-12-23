import {useState} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {Eye,EyeOff} from 'lucide-react'
import Img from '../components/Img'
import {useApp} from '../context/AppContext'
import {isEmail,isPhone,req} from '../utils/validators'
export default function Auth({mode}){
  const reg=mode==='register',{login,register,toast,pets}=useApp(),nav=useNavigate()
  const [v,setV]=useState({name:'',email:'',phone:'',password:'',confirm:'',role:'adopter',remember:true}),[show,setShow]=useState(false),[e,setE]=useState({})
  const s=k=>ev=>setV({...v,[k]:ev.target.type==='checkbox'?ev.target.checked:ev.target.value})
  const go=u=>nav(u.role==='shelter'?'/shelter':'/dashboard')
  const submit=ev=>{ev.preventDefault();const x={}
    if(reg&&!req(v.name))x.name='Enter your full name';if(!isEmail(v.email))x.email='Enter a valid email';if(reg&&!isPhone(v.phone))x.phone='Enter a valid phone number'
    if(v.password.length<6)x.password='Use at least 6 characters';if(reg&&v.confirm!==v.password)x.confirm='Passwords do not match'
    setE(x);if(Object.keys(x).length)return
    if(reg){if(!register({name:v.name,email:v.email,phone:v.phone,password:v.password,role:v.role}))return setE({email:'This email is already registered'});toast('Account created. Welcome to PawConnect!');go(v)}
    else{const u=login(v.email,v.password);if(!u)return toast('Incorrect email or password','err');toast(`Welcome back, ${u.name.split(' ')[0]}`);go(u)}}
  const Fld=({k,l,t='text',children})=><div><label className="label">{l}</label>{children||<input type={t} className="input" value={v[k]} onChange={s(k)}/>}{e[k]&&<p className="err">{e[k]}</p>}</div>
  const pw=k=><div className="relative"><input type={show?'text':'password'} className="input pr-11" value={v[k]} onChange={s(k)}/><button type="button" aria-label="Toggle password" onClick={()=>setShow(!show)} className="absolute right-3 top-2.5 text-ink/60">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
  return <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-2"><div className="hidden overflow-hidden rounded-[2.5rem] lg:block"><Img src={pets[5]?.img} alt="Husky looking happy" className="h-full w-full object-cover"/></div>
    <form onSubmit={submit} noValidate className="card space-y-4 p-8"><h1 className="text-3xl">{reg?'Create your account':'Welcome back'}</h1>
      {!reg&&<p className="rounded-xl bg-butter p-3 text-xs">Demo logins (password demo123): adopter@pawconnect.com or shelter@pawconnect.com</p>}
      {reg&&Fld({k:'name',l:'Full name'})}{Fld({k:'email',l:'Email'})}{reg&&Fld({k:'phone',l:'Phone number'})}{Fld({k:'password',l:'Password',children:pw('password')})}{reg&&Fld({k:'confirm',l:'Confirm password',children:pw('confirm')})}
      {reg&&<div><label className="label">Account type</label><div className="grid grid-cols-2 gap-2">{['adopter','shelter'].map(r=><label key={r} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-semibold capitalize ${v.role===r?'border-primary bg-sage':'border-sage'}`}><input type="radio" className="sr-only" checked={v.role===r} onChange={()=>setV({...v,role:r})}/>{r}</label>)}</div></div>}
      {!reg&&<div className="flex items-center justify-between text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={v.remember} onChange={s('remember')}/>Remember me</label><button type="button" className="font-semibold text-primary" onClick={()=>toast('Password reset link sent (demo)')}>Forgot password?</button></div>}
      <button className="btn-primary w-full py-3">{reg?'Create account':'Login'}</button>
      <p className="text-center text-sm">{reg?'Already have an account?':'New to PawConnect?'} <Link className="font-semibold text-primary" to={reg?'/login':'/register'}>{reg?'Login':'Create Account'}</Link></p></form></div>
}
