import {Routes,Route,Navigate} from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Home from './pages/Home'
import FindPet from './pages/FindPet'
import PetDetails from './pages/PetDetails'
import Apply from './pages/Apply'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import ShelterDashboard from './pages/ShelterDashboard'
import {About,Contact} from './pages/Info'
import Match from './pages/Match'
import {useApp} from './context/AppContext'
const Guard=({role,children})=>{const {user}=useApp();return user&&user.role===role?children:<Navigate to="/login" replace/>}
export default function App(){
  return <Routes><Route element={<MainLayout/>}>
    <Route path="/" element={<Home/>}/><Route path="/pets" element={<FindPet/>}/><Route path="/pets/:id" element={<PetDetails/>}/>
    <Route path="/apply/:id" element={<Apply/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/>
    <Route path="/dashboard" element={<Guard role="adopter"><Dashboard/></Guard>}/><Route path="/shelter" element={<Guard role="shelter"><ShelterDashboard/></Guard>}/>
    <Route path="/match" element={<Match/>}/><Route path="/about" element={<About/>}/><Route path="/contact" element={<Contact/>}/><Route path="*" element={<Navigate to="/"/>}/></Route></Routes>
}
