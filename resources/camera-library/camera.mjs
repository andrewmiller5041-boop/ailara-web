// ECMAScript module. No camera access or inference. Treat records as data.
// Supply normalized image coordinates in the original, unmirrored frame.
const num=Number.isFinite, positive=v=>num(v)&&v>0
const point=(a,b)=>[a[0]-b[0],a[1]-b[1]]
const deg=r=>r*180/Math.PI
const len=v=>Math.hypot(...v)
export function angle2D(op,pts,minSegmentPx){
 if(!positive(minSegmentPx)||!Array.isArray(pts)||!pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(num)))return null
 const line=op==='horizontal'||op==='vertical'
 if(pts.length!==(line?2:3))return null
 const u=point(pts[0],pts[1])
 if(len(u)<minSegmentPx)return null
 if(line)return deg(Math.atan2(Math.abs(u[op==='horizontal'?1:0]),Math.abs(u[op==='horizontal'?0:1])))
 const v=point(pts[2],pts[1])
 if(len(v)<minSegmentPx||!['included','bend'].includes(op))return null
 const a=deg(Math.atan2(Math.abs(u[0]*v[1]-u[1]*v[0]),u[0]*v[0]+u[1]*v[1]))
 return op==='bend'?180-a:a
}
export function measure(rule,frame,config){
 const out={}
 for(const def of rule.angles){
  let value=null
  if(frame.inPlane?.[def.code]===true && frame.view===rule.view && positive(frame.width)&&positive(frame.height)
    &&positive(config.minVisibility)&&config.minVisibility<=1 && frame.trackingValid===true && frame.level===true && frame.sideVerified===true && frame.cameraFixed===true && frame.subjectVerified===true){
   const pts=def.points.map(key=>{
    const m=key.match(/^(left|right)_(.+)$/)
    const ix=rule.landmarks[m?m[1]:frame.side]?.[m?m[2]:key],p=frame.points?.[ix]
    if(ix===undefined||!p||p.occluded!==false||p.interpolated!==false||!num(p.visibility)||p.visibility>1||p.visibility<config.minVisibility||![p.x,p.y].every(v=>num(v)&&v>=0&&v<=1))return null
    return [p.x*frame.width,p.y*frame.height]
   })
   if(pts.every(Boolean))value=angle2D(def.operation,pts,config.minSegmentPx)
  }
  out[def.code]=num(value)?value:null
 }
 return out
}
export function compareBand(x,b){
 if(!num(x)||!b||b.validated!==true||!num(b.low)||!num(b.high)||!positive(b.errorDeg)||b.low<0||b.high>180||b.low>=b.high)return 'unknown'
 if(x-b.errorDeg>b.high)return 'above'
 if(x+b.errorDeg<b.low)return 'below'
 return x-b.errorDeg>=b.low && x+b.errorDeg<=b.high?'within':'uncertain'
}
// One instance per person, camera, exercise, setup, side and session.
// A stopped instance cannot be cleared by a later frame.
export function session(rule,config){
 let stopped=false,last=-Infinity,attempt=null,phase=-1,invalid=true,pending=null,lastCue=-Infinity,spoken=false
 const seen=new Set(),since=new Map()
 function drop(reason){invalid=true;pending=null;since.clear();return {state:'abstain',reason}}
 function reset(id){attempt=id;seen.add(id);phase=-1;invalid=false;spoken=false;pending=null;since.clear()}
 return function handle(f){
  if(stopped||f?.stop===true||f?.symptoms===true||f?.lossOfControl===true){
   stopped=true;pending=null
   return {state:'stop',reason:'End the trial safely with the trainer. Follow the symptom and emergency protocol. No automatic restart.'}
  }
  if(rule.feedback_window==='blocked'||rule.review_mode==='specialist_review_only')return {state:'specialist_only'}
  if(!f||f.safetyClear!==true||f.symptoms!==false||f.lossOfControl!==false||f.stop!==false||f.trainerPresent!==true)return drop('safety or supervision unknown')
  if(!num(f.ms)||f.ms<0||f.ms<=last)return drop('invalid timestamp')
  const elapsed=f.ms-last;last=f.ms
  if(config.exerciseId!==rule.id||!config.setupId||f.setupId!==config.setupId||f.exerciseId!==rule.id||f.view!==rule.view||!['left','right'].includes(f.side)||f.side!==config.side||!config.profileId||f.profileId!==config.profileId)return drop('profile, side, view or exercise mismatch')
  if(!['maxGapMs','minSegmentPx','minVisibility','dwellMs','cooldownMs'].every(k=>positive(config[k]))||config.minVisibility>1)return drop('missing validated configuration')
  if(!f.attemptId||!['trackingValid','subjectVerified','level','cameraFixed','sideVerified','phaseVerified','setupVerified'].every(k=>f[k]===true))return drop('capture or phase not verified')
  if(f.attemptId!==attempt){
   if(seen.has(f.attemptId)||f.phase!=='p0')return drop('new unique attempt must start at p0')
   reset(f.attemptId)
  }else if(elapsed>config.maxGapMs)return drop('tracking gap')
  const j=rule.phases.findIndex(p=>p.key===f.phase)
  if(invalid||j<0||j<phase||j>phase+1)return drop('missing or out-of-order phase')
  if(j!==phase)since.clear()
  phase=j
  const values=measure(rule,f,config)
  const quality=Object.keys(values).length&&Object.values(values).every(num)
  const focus=f.phase===rule.focus_phase, final=j===rule.phases.length-1
  const manual=rule.angle_mode==='manual_only'
  const result={state:'observe',values,phase:f.phase,attemptId:attempt,comparisons:{}}
  if(!manual&&(!quality||f.contextVisible!==true))return drop('required points or plane unavailable')
  if(focus){
   for(const def of rule.angles){
    const k=def.code,b=config.bands?.[k]
    const state=compareBand(values[k],b)
    result.comparisons[k]=state
    const id='angle_'+k
    if(state==='above'||state==='below'){
     if(since.get(k)?.state!==state)since.set(k,{state,ms:f.ms})
     if(!manual&&config.phase===rule.focus_phase&&config.view===rule.view&&config.validationApproved===true&&f.ms-since.get(k).ms>=config.dwellMs&&!pending&&!spoken){
      pending={key:id,direction:state,ms:f.ms,observed:values[k],phase:f.phase}
     }
    }else since.delete(k)
   }
  }
  // Explicit human observation only. No implied object detector.
  if(!spoken && f.observationConfirmedByTrainer===true && f.contextVisible===true &&
      ((focus&&f.event==='pattern')||f.event==='variant')){
    pending={key:f.event,ms:f.ms,phase:f.phase}
  }
  if(!pending||spoken)return result
  if(pending.key.startsWith('angle_')&&focus){
    const k=pending.key.slice(6)
    if(result.comparisons[k]!==pending.direction){pending=null;return result}
  }
  result.state='trainer_flag'
  result.flag={...pending}
  // This is a private trainer preview, never a client instruction.
  if(rule.feedback_window!=='coach_review_after_set')result.trainerPreview=rule.rules.find(r=>r.key===pending.key)?.cue
  const liveHold=rule.feedback_window==='stable_hold_or_between_attempts'&&focus&&f.stableHold===true
  const safeEnd=final&&f.attemptComplete===true&&(rule.feedback_window!=='coach_review_after_set'||f.setComplete===true)
  if(!safeEnd&&!liveHold)return result
  if(rule.feedback_window==='coach_review_after_set'||rule.feedback_window==='manual_after_attempt'){
    result.state='human_review';result.trainerPreview=rule.rules.find(r=>r.key===pending.key)?.cue;return result
  }
  if(rule.client_cues_enabled!==true){result.state='human_review';return result}
  if(f.safeWindow!==true||f.trainerApprovedCue!==pending.key||f.ms-lastCue<config.cooldownMs||config.validationApproved!==true||f.contextVisible!==true)return result
  const selected=rule.rules.find(r=>r.key===pending.key)
  if(!selected||config.phase!==rule.focus_phase||config.view!==rule.view)return result
  if(liveHold && selected.metric && result.comparisons[selected.metric]!==pending.direction)return result
  result.state='cue';result.cue=selected.cue;lastCue=f.ms;spoken=true;pending=null
  return result
 }
}
