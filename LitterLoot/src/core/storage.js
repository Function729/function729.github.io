
// One pending snapshot. A failed read must never become permission to replace a save.
function timed(task,ms){
  let timer;
  return Promise.race([Promise.resolve().then(task),new Promise((yes,no)=>{
    timer=setTimeout(()=>no(Error('timeout')),ms);
  })]).then(v=>{clearTimeout(timer);return v},e=>{clearTimeout(timer);throw e});
}
function unpack(s){
  if(s==null||s==='')return null;
  const p=typeof s==='string'?JSON.parse(s):s;
  if(!valid(p))throw Error('存档版本不匹配');
  return p;
}
function combine(old,session){
  if(!old)return session;
  // Failed-load sessions start with zero balance, no achievements and a temporary bed.
  // Keep the original bed and its clock. Carry over only discoveries and earned rewards.
  old.coins+=session.coins+(old.owned[0]&&session.owned[0]?6:0);
  old.clean+=session.clean;
  for(let i=0;i<4;i++){
    old.count[i]+=session.count[i];old.seen[i]=old.seen[i]||session.seen[i];
    old.owned[i]=old.owned[i]||session.owned[i];
    if(session.gear[i]&&i>0)old.gear[i]=1;
  }
  old.first=old.first&&session.first;
  if(session.catNames)old.catNames=Object.assign({},old.catNames,session.catNames);
  if(session.adopted)old.adopted=Object.assign({},old.adopted,session.adopted);
  if(typeof session.haptics==='boolean')old.haptics=session.haptics;
  if(Array.isArray(session.best)){
    old.best=old.count.map((_,i)=>Math.max(Number(old.best&&old.best[i])||0,session.best[i]||0))
  }
  if(old.clean>=3)old.owned[2]=true;
  if(old.seen.filter(Boolean).length>=2)old.owned[3]=true;
  return old;
}
class Notebook{
  constructor(io){
    this.io=io;this.state='loading';this.pending='';this.busy=false;this.delay=0;this.failures=0;
  }
  async read(){
    try{
      const data=unpack(await timed(()=>this.io.load(),1800));
      this.state='ok';return data;
    }catch(err){this.state='unread';this.later();return null}
  }
  later(){
    this.delay=Date.now()+Math.min(60000,4000*Math.pow(2,this.failures++));
  }
  change(p){
    if(this.state==='unread'||this.state==='loading')return;
    this.pending=JSON.stringify(p);this.flush();
  }
  async flush(){
    if(!this.pending||this.busy||Date.now()<this.delay)return;
    const value=this.pending;
    this.busy=true;this.pending='';
    try{
      await this.io.save(value);this.state='ok';this.delay=0;this.failures=0;
    }catch(err){
      this.pending=this.pending||value;this.state='unsaved';this.later();
    }
    this.busy=false;if(this.pending)this.flush();
  }
}
