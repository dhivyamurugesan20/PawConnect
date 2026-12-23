import {CheckCircle2,AlertCircle} from 'lucide-react'
import {useApp} from '../context/AppContext'
export default function ToastNotification(){
  const {toasts}=useApp()
  return <div aria-live="polite" className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
    {toasts.map(t=><div key={t.id} className="page flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-xl">
      {t.type==='err'?<AlertCircle size={18} className="text-peach"/>:<CheckCircle2 size={18} className="text-sage"/>}{t.msg}</div>)}
  </div>
}
