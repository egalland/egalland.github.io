import type {SignalKind} from '../game/show.ts'

const recordings=['fans','sweep','roll','wonder','giggle','gasp'] as const
type Sample=typeof recordings[number]
export type Sound=SignalKind|'join'|'select'|'reveal'|'go'|'tick'|'cut'|'champion'|'defeat'|'rival'|'test'|'press'
type AudioWindow=Window & {webkitAudioContext?: typeof AudioContext}

// Les sons brefs sont calculés sur l'horloge audio. On ne programme jamais
// le son d'une réponse en attendant un téléchargement ou un réveil de l'onglet.
export class ShowSound {
  private ctx?:AudioContext
  private master?:GainNode
  private clips:Partial<Record<Sample,AudioBuffer>>={}
  private live=new Set<AudioScheduledSourceNode>()
  private enabled=true
  private quietUntil=0

  private track(node:AudioScheduledSourceNode){
    this.live.add(node)
    node.onended=()=>{this.live.delete(node);node.disconnect()}
  }
  private async load(ctx:AudioContext,name:Sample){
    try{
      const r=await fetch('./sounds/'+name+'.mp3')
      if(!r.ok)return
      const buffer=await ctx.decodeAudioData(await r.arrayBuffer())
      if(this.ctx===ctx)this.clips[name]=buffer
    }catch{ /* En réseau dégradé, les bips locaux restent jouables. */ }
  }
  unlock(preview=false){
    if(!this.enabled||document.hidden)return
    try{
      if(!this.ctx){
        const Audio=window.AudioContext||(window as AudioWindow).webkitAudioContext
        if(!Audio)return
        const ctx=new Audio({latencyHint:'interactive'})
        const master=ctx.createGain()
        master.gain.value=.64
        const limiter=ctx.createDynamicsCompressor()
        limiter.threshold.value=-12
        limiter.knee.value=6
        limiter.ratio.value=5
        limiter.attack.value=.004
        limiter.release.value=.14
        master.connect(limiter).connect(ctx.destination)
        this.ctx=ctx
        this.master=master
        for(const name of recordings)void this.load(ctx,name)
      }
      const ctx=this.ctx
      if(ctx.state!=='running'){
        void ctx.resume().then(()=>{if(preview&&this.ctx===ctx)this.play('test')}).catch(()=>{})
      }else if(preview)this.play('test')
    }catch{ /* Un navigateur peut désactiver la sortie audio. */ }
  }
  stop(){
    this.quietUntil=0
    for(const node of this.live)try{node.stop()}catch{}
    this.live.clear()
  }
  enable(value:boolean){
    this.enabled=value
    if(!value)this.stop()
  }
  dispose(){
    this.stop()
    if(this.ctx)void this.ctx.close().catch(()=>{})
    this.ctx=undefined
    this.master=undefined
    this.clips={}
  }
  // Décaler le départ et le point de lecture si la manche est déjà en cours.
  drum(remainingMs:number){
    const until=remainingMs/1000
    if(until>.16)this.sample('roll',.50,Math.max(0,until-1.42),Math.max(0,1.42-until))
  }
  // Un seul son collectif par échange, même à huit. Garder la priorité
  // au son de validation et ne jamais empiler les rires en cas de rafale.
  audience(cue:'laugh'|'shock'){
    const ctx=this.ctx
    if(!ctx||ctx.currentTime<this.quietUntil||!this.enabled||document.hidden||ctx.state!=='running')return
    const laugh=cue==='laugh'
    this.quietUntil=ctx.currentTime+(laugh?1.27:.95)
    this.sample(laugh?'giggle':'gasp',laugh?.298:.278,.108)
  }
  private sample(name:Sample,gain:number,delay=0,offset=0,length?:number){
    const c=this.ctx,buffer=this.clips[name]
    if(!c||!this.enabled||!this.master||!buffer||document.hidden||c.state!=='running')return
    const start=c.currentTime+delay, duration=Math.min(length??buffer.duration,buffer.duration-offset)
    if(duration<=.05)return
    const voice=c.createBufferSource(),volume=c.createGain()
    voice.buffer=buffer
    volume.gain.setValueAtTime(0,start)
    volume.gain.linearRampToValueAtTime(gain,start+.015)
    volume.gain.setValueAtTime(gain,start+duration*.71)
    volume.gain.linearRampToValueAtTime(0,start+duration)
    voice.connect(volume).connect(this.master)
    this.track(voice)
    voice.start(start,offset,duration)
  }
  private tone(from:number,to:number,duration:number,level:number,delay=0,type:OscillatorType='sine'){
    const c=this.ctx
    if(!c||!this.master)return
    const o=c.createOscillator(),v=c.createGain(),t=c.currentTime+.006+delay
    o.type=type
    o.frequency.setValueAtTime(from,t)
    o.frequency.exponentialRampToValueAtTime(to,t+duration*.62)
    v.gain.setValueAtTime(0,t)
    v.gain.linearRampToValueAtTime(level,t+.008)
    v.gain.exponentialRampToValueAtTime(.0001,t+duration)
    o.connect(v).connect(this.master)
    this.track(o)
    o.start(t)
    o.stop(t+duration+.01)
  }
  private bell(hz:number,delay=0,level=.132){
    this.tone(hz,hz,.395,level,delay)
    this.tone(hz*2.013,hz*2.007,.205,level*.27,delay)
    this.tone(hz*3.175,hz*3.162,.125,level*.09,delay)
  }
  play(sound:Sound){
    if(!this.enabled||document.hidden||this.ctx?.state!=='running')return
    switch(sound){
      case 'press':
        // Impact plastique puis le cran du poussoir.
        this.tone(173,57,.091,.224,0,'triangle')
        this.tone(1380,375,.039,.081,0,'triangle')
        this.tone(621,206,.043,.071,.028,'triangle')
        break
      case 'tick':
        this.tone(173,82,.139,.24)
        this.tone(698,686,.181,.14,0,'triangle')
        break
      case 'reveal':
        this.sample('sweep',.50)
        this.tone(194,61,.38,.16)
        break
      case 'go':
        this.tone(130,53,.44,.28)
        this.tone(480,1220,.29,.135,0,'triangle')
        this.bell(1046,.072)
        break
      case 'wrong':
        // Buzzer amorti, avec deux fréquences légèrement désaccordées.
        this.tone(166,87,.52,.148,0,'triangle')
        this.tone(172,93,.473,.084,0,'sawtooth')
        this.tone(121,68,.23,.112,.089,'triangle')
        break
      case 'unsure':
        this.tone(430,285,.112,.145)
        this.tone(380,605,.177,.106,.10)
        break
      case 'correct':
        this.tone(404,818,.152,.168)
        this.bell(998,.036,.091)
        break
      case 'last':
      case 'streak':
        this.tone(425,1063,.24,.17)
        this.bell(1252,.077)
        this.sample('fans',.246,.048,0,.81)
        break
      case 'rare':
      case 'jackpot':
        this.tone(349,1562,.295,.141)
        this.bell(1081,.063)
        this.bell(1595,.125,.09)
        if(sound==='jackpot'){
          this.bell(2183,.214,.054)
          this.sample('wonder',.396,.042)
        }
        break
      case 'win':
      case 'champion':
      case 'finish':
      case 'rival':
        this.tone(180,63,.51,.232)
        this.tone(383,1347,.351,.158,0,'triangle')
        this.bell(905,.106,.16)
        this.bell(1819,.198,.067)
        if(sound==='champion'){
          this.sample('sweep',.35)
          this.sample('fans',.76,.11)
        }else this.sample('fans',sound==='rival'?.28:.49,.06,0,sound==='win'?1.66:1.04)
        break
      case 'defeat':
        this.tone(522,310,.35,.146,0,'triangle')
        this.tone(325,99,.63,.184,.146,'triangle')
        this.tone(640,203,.58,.051,.157)
        this.sample('fans',.29,.34,0,1.66)
        break
      case 'giveup':
      case 'cut':
        this.tone(434,172,.332,.135,0,'triangle')
        this.tone(146,65,.4,.153,.102)
        if(sound==='cut')this.sample('sweep',.245)
        break
      case 'vote':
        this.tone(440,540,.12,.123)
        break
      case 'join':
        this.tone(292,736,.241,.124)
        this.bell(819,.071,.074)
        break
      case 'select':
      case 'test':
        this.tone(489,879,.142,.133)
        break
    }
  }
}
