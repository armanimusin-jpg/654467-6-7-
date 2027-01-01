type Task = any;
type Employee = any;
const KEY = 'legal-management-mobile-v1';
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '{"tasks":[],"employees":[],"settings":{"reminder_levels":"[1440,120,30]"}}'); }
  catch { return { tasks: [], employees: [], settings: { reminder_levels: '[1440,120,30]' } }; }
};
let db = read();
const persist = () => localStorage.setItem(KEY, JSON.stringify(db));
const listeners = new Set<() => void>();
const refresh = () => { persist(); listeners.forEach(fn => fn()); };
let nextId = (items: any[]) => Math.max(0, ...items.map(x => Number(x.id) || 0)) + 1;
const validate = (d: any) => {
  if (!d?.title?.trim()) throw new Error('Название задачи обязательно');
  if (!d.due_at || isNaN(new Date(d.due_at).getTime())) throw new Error('Укажите корректный срок выполнения');
};
const download = (name: string, value: string) => {
  const url = URL.createObjectURL(new Blob([value], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
export const api: any = {
  tasksList: async () => db.tasks.map((t: any) => ({ ...t, assignee_name: db.employees.find((e: any) => e.id === t.assignee_id)?.full_name || null, assignee_email: db.employees.find((e: any) => e.id === t.assignee_id)?.email || null })).sort((a: any,b: any) => String(a.due_at).localeCompare(String(b.due_at))),
  tasksGet: async (id: number) => db.tasks.find((t: any) => t.id === id),
  tasksCreate: async (d: Task) => { validate(d); const now = new Date().toISOString(); const id = nextId(db.tasks); db.tasks.push({ ...d, id, created_at: now, updated_at: now, is_demo: 0 }); refresh(); return { id }; },
  tasksUpdate: async (id: number, d: Task) => { validate(d); db.tasks = db.tasks.map((t: any) => t.id === id ? { ...t, ...d, updated_at: new Date().toISOString() } : t); refresh(); return { ok: true }; },
  tasksDelete: async (id: number) => { db.tasks = db.tasks.filter((t: any) => t.id !== id); refresh(); return { ok: true }; },
  tasksUpdateStatus: async (id: number, status: string) => { db.tasks = db.tasks.map((t: any) => t.id === id ? { ...t, status, updated_at: new Date().toISOString() } : t); refresh(); return { ok: true }; },
  tasksDemoGenerate: async () => {
    const now = new Date(); const demo = [
      ['Подготовить договор поставки','Согласовать условия с контрагентом','new','normal',24],
      ['Проверить исковое заявление','Проверить подсудность и реквизиты','in_progress','urgent',2],
      ['Консультация по трудовому спору','Подготовить правовую позицию','review','normal',48],
      ['Подготовить апелляционную жалобу','Обжаловать решение суда','new','urgent',-2],
      ['Проверить устав ООО','Соответствие требованиям закона','done','low',72],
      ['Ответ на претензию','Подготовить ответ в установленный срок','in_progress','normal',30],
    ];
    demo.forEach((x: any[]) => { const at = new Date(now.getTime() + Number(x[4]) * 3600000).toISOString(); db.tasks.push({ id: nextId(db.tasks), title:x[0], description:x[1], status:x[2], priority:x[3], due_at:at, assignee_id:null, is_demo:1, created_at:now.toISOString(), updated_at:now.toISOString() }); });
    refresh(); return { ok:true, count:demo.length };
  },
  tasksDemoClear: async () => { const n = db.tasks.length; db.tasks = db.tasks.filter((t: any) => !t.is_demo); refresh(); return { ok:true, count:n-db.tasks.length }; },
  tasksAddTest: async () => api.tasksCreate({ title:'Тестовая задача', description:'Создана для проверки приложения', due_at:new Date(Date.now()+7200000).toISOString(), priority:'normal', status:'new', reminder_before_minutes:30 }),
  employeesList: async () => [...db.employees].sort((a: any,b: any) => a.full_name.localeCompare(b.full_name)),
  employeesCreate: async (d: Employee) => { if (!d.full_name?.trim()) throw new Error('ФИО обязательно'); const id=nextId(db.employees); db.employees.push({ ...d, id, is_active:d.is_active ? 1:0, created_at:new Date().toISOString() }); refresh(); return { id }; },
  employeesUpdate: async (id: number,d: Employee) => { if (!d.full_name?.trim()) throw new Error('ФИО обязательно'); db.employees=db.employees.map((e: any)=>e.id===id?{...e,...d}:e); refresh(); return {ok:true}; },
  employeesDelete: async (id: number) => { db.employees=db.employees.filter((e: any)=>e.id!==id); refresh(); return {ok:true}; },
  settingsGet: async () => ({ smtpHost:'', smtpPort:'587', smtpSecure:false, smtpLogin:'', smtpFromName:'', smtpFromEmail:'', smtpPasswordSet:false, smtpPasswordEncrypted:true, reminderLevels:db.settings.reminder_levels || '[1440,120,30]', dataPath:'Локальное хранилище телефона' }),
  settingsSet: async (k: string,v: string) => { db.settings[k]=v; refresh(); return {ok:true}; },
  settingsSaveSmtp: async () => ({ok:false, encrypted:false}),
  settingsTestSmtp: async () => ({ok:false,error:'Отправка SMTP-писем пока не поддерживается в Android-версии'}),
  settingsSendTestEmail: async () => ({ok:false,error:'Отправка SMTP-писем пока не поддерживается в Android-версии'}),
  settingsOpenDataFolder: async () => ({ok:true}),
  settingsExport: async () => { download('legal-management-export.json', JSON.stringify({ exportedAt:new Date().toISOString(),version:1,employees:db.employees,tasks:db.tasks },null,2)); return {ok:true,counts:{tasks:db.tasks.length,employees:db.employees.length}}; },
  settingsImport: async () => new Promise(resolve => {
    const input=document.createElement('input'); input.type='file'; input.accept='.json,application/json';
    input.onchange=async()=>{ try { const file=input.files?.[0]; if(!file) return resolve({ok:false,canceled:true}); const data=JSON.parse(await file.text()); let employees=0,tasks=0; (data.employees||[]).forEach((e:any)=>{ if(e.full_name){ db.employees.push({...e,id:nextId(db.employees)}); employees++; }}); (data.tasks||[]).forEach((t:any)=>{if(t.title&&t.due_at){db.tasks.push({...t,id:nextId(db.tasks)});tasks++;}}); refresh(); resolve({ok:true,imported:{employees,tasks}}); } catch(e:any){resolve({ok:false,error:String(e?.message||e)});} };
    input.click();
  }),
  emailLogList: async () => [],
  onRefresh: (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); },
  onToast: (_cb: (m:any)=>void) => () => {},
};
