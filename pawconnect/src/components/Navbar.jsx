import {useState} from 'react'
import {Link,NavLink} from 'react-router-dom'
import {PawPrint,Menu,X} from 'lucide-react'
import {useApp} from '../context/AppContext'
const links=[['/','Home'],['/pets','Find a Pet'],['/match','Pet Match'],['/#how','How It Works'],['/#stories','Success Stories'],['/about','About Us']]
export default function Navbar(){
  const [open,setOpen]=useState(false),{user}=useApp()
  const dash=user?.role==='shelter'?'/shelter':'/dashboard'
  const cls=({isActive})=>`text-sm font-medium transition hover:text-primary ${isActive?'text-primary':''}`
  return <header className="sticky top-0 z-50 border-b border-sage/40 bg-cream/90 backdrop-blur">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
      <Link to="/" className="flex items-center gap-2 font-head text-xl font-black text-primary"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-white"><PawPrint size={20}/></span>PawConnect</Link>
      <nav className="hidden items-center gap-7 lg:flex">{links.map(([to,l])=>to.includes('#')?<Link key={l} to={to} className={cls({})}>{l}</Link>:<NavLink key={l} to={to} end={to==='/'} className={cls}>{l}</NavLink>)}</nav>
      <div className="hidden items-center gap-3 lg:flex"><Link to={user?dash:'/login'} className="text-sm font-semibold">{user?'Dashboard':'Login'}</Link><Link to="/pets" className="btn-primary">Adopt Now</Link></div>
      <button className="lg:hidden" aria-label="Menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div>
    {open&&<div className="page flex flex-col gap-4 border-t border-sage/40 px-4 py-4 lg:hidden" onClick={()=>setOpen(false)}>
      {links.map(([to,l])=><Link key={l} to={to} className="font-medium">{l}</Link>)}
      <Link to={user?dash:'/login'} className="font-medium">{user?'Dashboard':'Login'}</Link><Link to="/pets" className="btn-primary">Adopt Now</Link></div>}
  </header>
}
