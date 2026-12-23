import {createContext,useContext,useState,useCallback} from 'react'
import {useLocalStorage} from '../hooks/useLocalStorage'
import {PETS,SEED_APPS,SEED_USERS} from '../data/pets'
const Ctx=createContext(null)
export const useApp=()=>useContext(Ctx)
export function AppProvider({children}){
  const [pets,setPets]=useLocalStorage('pc_pets',PETS)
  const [favs,setFavs]=useLocalStorage('pc_favs',[])
  const [apps,setApps]=useLocalStorage('pc_apps',SEED_APPS)
  const [users,setUsers]=useLocalStorage('pc_users',SEED_USERS)
  const [user,setUser]=useLocalStorage('pc_user',null)
  const [toasts,setToasts]=useState([])
  const toast=useCallback((msg,type='ok')=>{const id=Date.now()+Math.random();setToasts(t=>[...t,{id,msg,type}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),3000)},[])
  const toggleFav=id=>{const on=favs.includes(id);setFavs(on?favs.filter(x=>x!==id):[...favs,id]);toast(on?'Removed from favourites':'Added to favourites')}
  const addPet=p=>{setPets([{...p,id:Date.now(),created:Date.now()},...pets]);toast('Pet listing added')}
  const updatePet=(id,p)=>{setPets(pets.map(x=>x.id===id?{...x,...p}:x));toast('Pet listing updated')}
  const deletePet=id=>{setPets(pets.filter(x=>x.id!==id));toast('Pet listing deleted')}
  const submitApp=a=>setApps([{...a,id:'a'+Date.now(),date:new Date().toISOString().slice(0,10),status:'Pending'},...apps])
  const setAppStatus=(id,status)=>{const a=apps.find(x=>x.id===id);setApps(apps.map(x=>x.id===id?{...x,status}:status==='Approved'&&x.petId===a.petId&&x.status==='Pending'?{...x,status:'Rejected'}:x));if(a&&status==='Approved')setPets(pets.map(p=>p.id===a.petId?{...p,status:'Adopted'}:p));toast(`Application ${status.toLowerCase()}`)}
  const setVisit=(id,visit)=>{setApps(apps.map(x=>x.id===id?{...x,visit}:x));toast('Visit booked')}
  const register=u=>{if(users.some(x=>x.email===u.email))return false;setUsers([...users,u]);const {password,...s}=u;setUser(s);return true}
  const login=(email,pw)=>{const u=users.find(x=>x.email===email&&x.password===pw);if(!u)return null;const {password,...s}=u;setUser(s);return s}
  const logout=()=>{setUser(null);toast('Logged out')}
  const updateUser=p=>{if(user.role==='shelter'&&p.name)setPets(pets.map(x=>x.shelter?.name===user.name?{...x,shelter:{...x.shelter,name:p.name}}:x));setUser({...user,...p});setUsers(users.map(u=>u.email===user.email?{...u,...p}:u))}
  return <Ctx.Provider value={{pets,favs,apps,user,toasts,toast,toggleFav,addPet,updatePet,deletePet,submitApp,setAppStatus,setVisit,register,login,logout,updateUser}}>{children}</Ctx.Provider>
}
