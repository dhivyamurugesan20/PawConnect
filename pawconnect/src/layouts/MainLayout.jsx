import {useEffect} from 'react'
import {Outlet,useLocation} from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ToastNotification from '../components/ToastNotification'
export default function MainLayout(){
  const {pathname,hash}=useLocation()
  useEffect(()=>{if(hash){setTimeout(()=>document.getElementById(hash.slice(1))?.scrollIntoView({behavior:'smooth'}),80)}else window.scrollTo(0,0)},[pathname,hash])
  return <><Navbar/><main key={pathname} className="page min-h-[70vh]"><Outlet/></main><Footer/><ToastNotification/></>
}
