export const isEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v||'')
export const isPhone=v=>/^[0-9+\-\s]{10,14}$/.test(v||'')
export const req=v=>String(v??'').trim().length>0
