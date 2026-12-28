// A visit reserves a real pile, so reloading, skipping or suspending cannot
// duplicate it. The legacy owned[3] bit now represents adoption of the calico.
const catSeconds=13.8,catTypes=['小橘','三花'];
function visitPose(t){
  const ramp=(start,length)=>ease((t-start)/length);
  const dig=clamp((t-1.10)/.53,0,4),cover=clamp((t-8.98)/.47,0,4);
  const turn=ramp(3.25,1.46),returning=ramp(7.43,1.48);
  const sniff=ramp(10.87,.48)*(1-ramp(12.13,.42));
  const look=ramp(10.54,.87);
  const pivot=turn-returning;
  const down=ramp(4.66,.59)*(1-ramp(6.95,.49));
  const stride=Math.sin(Math.PI*pivot);
  const scratch=Math.sin(Math.PI*(dig+cover))**2;
  const paw=Math.floor(dig+cover)%2;
  const pit=(dig/4)*(1-cover/4);
  const label=t<1.1?'跳进砂盆':t<3.25?'正在刨坑':t<4.71?'转身找位置':t<7.43?'正在上厕所':
    t<8.98?'转身看一看':t<10.86?'正在埋砂':t<12.58?'回头闻了闻':'走啦';
  return {dig,cover,pivot,down,stride,sniff,look,scratch,paw,pit,label}
}
function sizeText(mm){return (mm/10).toFixed(1)+' 厘米'}
class WebMatch extends Match{
  get visitPose(){return visitPose(this.age)}
  bestOf(k){
    const n=this.p.best&&this.p.best[k];
    return Number.isInteger(n)&&n>0&&n<=120?n:0
  }
  prepareHand(){
    this.results=null;
    for(const {a} of this.hand){
      if(!Number.isInteger(a.mm)||a.mm<20||a.mm>120)a.mm=20+Math.floor(this.rand()*101)
    }
  }
  deposit(){
    if(this.released)return;
    // Compare against the best before this scoop. For two of the same
    // kind in one scoop, only its largest can take the record.
    const best=this.p.count.map((_,k)=>this.bestOf(k));
    const rows=this.hand.filter(s=>this.relax||this.p.pile.some(a=>a.id===s.a.id))
      .map(({a,firstSeen})=>({k:a.k,mm:a.mm,first:!!firstSeen,previous:best[a.k]}));
    for(const row of rows)best[row.k]=Math.max(best[row.k],row.mm);
    const claimed=new Set();
    for(const row of rows){
      const top=row.mm===best[row.k]&&!claimed.has(row.k);
      if(top)claimed.add(row.k);
      row.record=this.relax?'不计纪录':top&&!row.previous?'首次记录':top&&row.mm>row.previous?'刷新纪录':
        row.mm===row.previous?'追平纪录':'未破纪录';
      row.best=best[row.k]
    }
    if(!this.relax)this.p.best=best;
    this.results=rows;
    super.deposit()
  }
  get sieveRate(){return this.p.gear[1]?.109:.15}
  get canAdopt(){return this.p.seen.filter(Boolean).length>=2}
  get visiting(){return this.mode==='cat'}
  get visitor(){return this.visiting?this.p.visit:null}
  get concealed(){return this.visiting&&this.age<9.05?this.p.visit.id:0}
  discovered(){
    if(this.canAdopt&&!this.p.owned[3]&&!this.p.offered){
      this.p.offered=true;this.invitation=true
    }
  }
  equip(i,v,now){
    if(i!==3){
      if(this.visiting)return '等猫咪离开再换吧';
      return super.equip(i,v,now)
    }
    if(!v||this.p.owned[3])return catTypes[v]+'已经是家里的一员啦';
    if(this.relax)return '请回到日常模式领养';
    if(!this.canAdopt)return '发现两种铲出物后可以领养三花';
    this.p.owned[3]=true;this.invitation=false;
    this.changed();this.emit('award');
    return '已领养三花，两只猫都会随机来啦'
  }
  startCat(now,id,alreadyHere=false){
    const p=this.p,kind=p.owned[3]&&this.rand()<.5?1:0;
    p.visit={kind,id,began:Math.max(0,now-(alreadyHere?5400:0))};
    p.presented=p.seq;p.lastCat=kind;
    this.phase('cat');this.age=alreadyHere?5.4:0;
    this.changed();
  }
  summon(now){
    if(this.mode!=='aim'||this.relax)return false;
    this.arrive(now);
    if(this.visiting)return true;
    const p=this.p,room=p.pile.length<5;
    if(room)spawn(p,this.rand);
    if(p.pile.length===5)p.next=0;
    this.startCat(p.last,room?p.seq:0);
    return true
  }
  finishCat(){
    if(!this.visiting)return;
    const p=this.p,visit=p.visit;
    const target=p.pile.find(a=>a.id===visit.id);
    delete p.visit;
    this.reset();
    if(target)this.move(target.x,target.y,true);
    this.changed();this.emit('catLeft',visit)
  }
  arrive(now,opening=false,canShow=true){
    if(this.relax)return;
    const p=this.p;
    now=Math.max(now,p.last);
    if(p.visit){
      const v=p.visit;
      const validVisit=Number.isSafeInteger(v.began)&&v.began<=now&&(v.kind===0||v.kind===1&&p.owned[3])
        &&(v.id===0||p.pile.some(a=>a.id===v.id));
      const elapsed=validVisit?(now-v.began)/1000:Infinity;
      if(elapsed<catSeconds){
        if(!this.visiting)this.phase('cat');
        this.age=Math.max(this.age,elapsed);
        return
      }
      if(this.visiting)this.finishCat();
      else{delete p.visit;this.changed()}
    }
    const n=catchup(p,now,this.rand);
    const latest=p.pile.find(a=>a.id===p.seq);
    // On return we can catch the most recent visit in progress. This never
    // adds an extra timed litter drop or replays a visit already shown.
    if(canShow&&this.mode==='aim'&&latest&&p.presented!==p.seq&&
       (opening?this.rand()<.35:n>0)){
      this.startCat(now,latest.id,opening);
    }else if(n){this.changed();this.emit('visit',n)}
  }
  step(dt){
    super.step(dt);
    if(this.visiting&&this.age>=catSeconds)this.finishCat()
  }
}
