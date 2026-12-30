const builds = [
  {
    id:'astra', host:'Codex', name:'Astra', time:'21m 02s', cost:'$7.44', pricing:'API estimate', tokens:11362466,
    model:'GPT-6.3 Astra · High', agents:'3× Sol 6.2 Max + 1× Terra 6.1 High',
    keys:[['Space','Boost'],['G','Field guide']]
  },
  {
    id:'opus', host:'Claude', name:'Opus', time:'40m 46s', cost:'$8.11', pricing:'Session report', tokens:9284327,
    model:'Opus 5.6 · Medium', agents:'Solo · No subagents',
    keys:[['Space','Boost'],['E','Q','Whistle']]
  },
  {
    id:'ember', host:'Cursor', name:'Ember', time:'14m 47s',
    model:'Muse Ember 1.1 · Max', agents:'Solo · No subagents',
    keys:[['Space','Boost'],['1–3','Pick wagon']]
  },
  {
    id:'100x', host:'Cursor', name:'Ember + DeepSeek', workflow:'100x', time:'5h 31m 41s',tokens:21924623, partial:true,
    model:'Muse Ember 1.1 Max · 100x', agents:'Judges · Haiku 5.5 Max + DeepSeek V4.1 Flash Max',
    keys:[['Space','Dash'],['M','Mute']]
  },
  {
    id:'cook', host:'Cursor', name:'Ember + DeepSeek', workflow:'100x-cook', time:'14h 18m 58s',tokens:228840742, partial:true,
    model:'Muse Ember 1.1 Max · 100x-cook', agents:'Judges · Haiku 5.5 Max + DeepSeek V4.1 Flash Max',
    keys:[['1–3','Pick wagon'],['Enter','Deploy']]
  }
]
const $ = id => document.getElementById(id)
const fullLabel = b => b.host + ' / ' + b.name + (b.workflow ? ' + ' + b.workflow : '')
const value = (text, detail) => (text ?? '—') + (detail ? '<small>' + detail + '</small>' : '')
const costOf = b => value(b.cost,b.pricing ?? 'Not recorded')
const tokensOf = b => value(b.tokens?.toLocaleString('en-US'),b.partial ? 'Helpers only' : b.tokens ? 'Including cache' : 'Not recorded')
const promptText = fetch('prompt.txt').then(r=>r.text())
promptText.then(text => $('brief').textContent = text)
$('table').innerHTML = '<div><span>Build</span><span>Time</span><span>API cost</span><span>Tokens</span></div>'
for (const [i,b] of builds.entries()) {
  const tab = document.createElement('a')
  tab.href = '#' + b.id
  tab.setAttribute('aria-label',fullLabel(b))
  tab.innerHTML = '<i>0'+(i+1)+'</i><span><small>'+b.host+' / '+b.name+'</small>'+(b.workflow ? '+ '+b.workflow : b.id==='astra' ? '4 subagents' : 'Solo')+'</span>'
  $('tabs').append(tab)
  const row = document.createElement('button')
  row.innerHTML = '<span>'+fullLabel(b)+'</span><span>'+b.time+'</span><span>'+costOf(b)+'</span><span>'+tokensOf(b)+'</span>'
  row.onclick = () => { $('comparison').close(); location.hash = b.id }
  $('table').append(row)
}
let current
async function render() {
  const b = builds.find(b => b.id === location.hash.slice(1)) ?? builds[0]
  current = b
  document.title = 'Choo! Choo! · '+ fullLabel(b) +' · 100x Benchmarks'
  builds.forEach((build,i)=>{
    $('tabs').children[i].setAttribute('aria-current',build === b)
    $('table').children[i+1].setAttribute('aria-current',build === b)
  })
  $('model').innerHTML = '<strong>'+b.model+'</strong><br>'+b.agents
  $('time').textContent = b.time
  $('cost').innerHTML = costOf(b)
  $('tokens').innerHTML = tokensOf(b)
  const keys = [['WASD','Arrows','Steer'],...b.keys,['P','Esc','Pause']]
  $('keys').innerHTML = keys.map(row=>'<div class="key">'+row.slice(0,-1).map(k=>'<kbd>'+k+'</kbd>').join('')+'<span>'+row.at(-1)+'</span></div>').join('')
  const screen = $('screen')
  screen.textContent = 'Loading game…'
  const frame = document.createElement('iframe')
  frame.title = fullLabel(b) + ' — Choo! Choo!'
  frame.allowFullscreen = true
  const path = 'games/'+b.id+'/'
  // The original 100x bundle targets a domain root. Route its two module
  // URLs through the Pages project path without editing the build files.
  if (b.id === '100x') {
    try {
      const response = await fetch(path+'index.html')
      if (!response.ok) throw Error()
      const doc = await response.text()
      frame.srcdoc = doc.replaceAll('"/assets/', '"'+new URL(path+'assets/',location.href).href)
    } catch {
      if (current===b) screen.textContent='Game unavailable. Use Reload to retry.'
      return
    }
  } else frame.src = path
  if (current!==b) return
  screen.replaceChildren(frame)
  frame.onload = () => {
    if (frame.isConnected && !document.querySelector('dialog[open]') && !$('prompt').open) {
      frame.focus({preventScroll:true})
    }
  }
}
window.addEventListener('hashchange',render)
$('restart').onclick=render
$('fullscreen').onclick=async () => {
  const box=$('screen')
  if(box.requestFullscreen) {
    try { await box.requestFullscreen();box.firstElementChild?.focus();return } catch {}
  }
  box.classList.add('expanded')
  const close=document.createElement('button')
  close.textContent='Exit fullscreen'
  close.onclick=()=>{box.classList.remove('expanded');close.remove()}
  box.append(close)
}
$('compareAll').onclick=()=>$('comparison').showModal()
$('close').onclick=()=>$('comparison').close()
$('comparison').onclick=e=>{if(e.target===$('comparison') && !e.target.matches(':hover'))e.target.close()}
$('showMethod').onclick=()=>{
  $('comparison').close()
  $('notes').open=true
  $('notes').scrollIntoView()
}
async function copy(el,text) {
  const original=el.textContent
  try {
    await navigator.clipboard.writeText(text)
    el.textContent='Copied!'
    setTimeout(()=>el.textContent=original,1500)
  } catch {window.prompt('Copy this text',text)}
}
$('share').onclick=()=>copy($('share').querySelector('span'),new URL('#'+current.id,location.href).href)
$('copyPrompt').onclick=async()=>copy($('copyPrompt'),await promptText)
render()
