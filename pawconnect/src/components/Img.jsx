import {useState} from 'react'
import {PawPrint} from 'lucide-react'
export default function Img({src,alt,className=''}){
  const [bad,setBad]=useState(false)
  return bad?<div role="img" aria-label={alt} className={`${className} grid place-items-center bg-sage/50 text-primary`}><PawPrint size={40}/></div>
  :<img src={src} alt={alt} loading="lazy" onError={()=>setBad(true)} className={className}/>
}
