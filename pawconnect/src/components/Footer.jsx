import {Link} from 'react-router-dom'
import {PawPrint,Mail,Phone,MapPin,Instagram,Facebook,Twitter} from 'lucide-react'
import {useApp} from '../context/AppContext'
import {isEmail} from '../utils/validators'
export default function Footer(){
  const {toast}=useApp()
  const sub=e=>{e.preventDefault();const v=e.target.email.value;if(!isEmail(v))return toast('Enter a valid email address','err');toast('Subscribed to the PawConnect newsletter');e.target.reset()}
  const L=({to,c})=><li><Link to={to} className="hover:text-white">{c}</Link></li>
  return <footer className="mt-20 bg-primary text-sage"><div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 lg:grid-cols-4">
    <div><div className="flex items-center gap-2 font-head text-xl font-black text-white"><PawPrint/>PawConnect</div><p className="mt-3 text-sm">Every Paw Deserves a Loving Home. We connect homeless pets with caring families across India.</p>
      <div className="mt-4 flex gap-3 text-white"><a href="https://instagram.com" aria-label="Instagram"><Instagram size={18}/></a><a href="https://facebook.com" aria-label="Facebook"><Facebook size={18}/></a><a href="https://twitter.com" aria-label="Twitter"><Twitter size={18}/></a></div></div>
    <div><h4 className="mb-3 text-white">Quick Links</h4><ul className="space-y-2 text-sm"><L to="/pets" c="Find a Pet"/><L to="/about" c="About Us"/><L to="/contact" c="Contact"/><L to="/login" c="Login"/></ul></div>
    <div><h4 className="mb-3 text-white">Pet Categories</h4><ul className="space-y-2 text-sm">{['Dog','Cat','Puppy','Kitten','Rabbit'].map(t=><L key={t} to={`/pets?type=${t}`} c={t+'s'}/>)}</ul></div>
    <div><h4 className="mb-3 text-white">Contact</h4><ul className="space-y-2 text-sm"><li className="flex gap-2"><MapPin size={16}/>12 Anna Salai, Chennai</li><li className="flex gap-2"><Phone size={16}/>+91 98765 43210</li><li className="flex gap-2"><Mail size={16}/>hello@pawconnect.in</li></ul>
      <form onSubmit={sub} className="mt-4 flex gap-2"><input name="email" aria-label="Email" placeholder="Your email" className="min-w-0 flex-1 rounded-full px-4 py-2 text-sm text-ink outline-none"/><button className="btn-peach">Join</button></form></div></div>
    <div className="border-t border-white/20 py-4 text-center text-xs">© 2026 PawConnect. All rights reserved.</div></footer>
}
