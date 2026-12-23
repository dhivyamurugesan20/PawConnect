export default function StatisticsCard({icon:I,value,label,tone='bg-sage/50'}){
  return <div className="card flex items-center gap-4 p-5"><div className={`grid h-12 w-12 place-items-center rounded-2xl text-primary ${tone}`}><I size={22}/></div>
    <div><div className="font-head text-2xl font-black">{value}</div><div className="text-sm text-ink/70">{label}</div></div></div>
}
