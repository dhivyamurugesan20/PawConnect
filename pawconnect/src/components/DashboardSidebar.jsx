import {LogOut} from 'lucide-react'
export default function DashboardSidebar({items,tab,setTab,onLogout,title}){
  return <aside className="card p-3 md:sticky md:top-24 md:w-64 md:self-start">
    <p className="px-3 pb-2 pt-1 font-head font-bold">{title}</p>
    <nav className="flex gap-1 overflow-x-auto md:flex-col">{items.map(([k,label,I])=>
      <button key={k} onClick={()=>setTab(k)} className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition ${tab===k?'bg-primary text-white':'hover:bg-sage/40'}`}><I size={17}/>{label}</button>)}
      <button onClick={onLogout} className="flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut size={17}/>Logout</button></nav></aside>
}
