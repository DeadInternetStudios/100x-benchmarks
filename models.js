// USD per million tokens, ordered as fresh input, cache reads, cache writes, output.
const rates = {
  astra: [8, .4, 0, 40],
  sol: [2, .1, 0, 10],
  terra: [1, .05, 0, 5],
  opus: [4, .2, 8, 20],
  ember: [.07, .002, 0, .35],
  deepseek: [.30, .006, 0, 1.20],
  haiku: [.10, .01, .125, .50]
}
const names = {
  astra:'GPT-6.3 Astra · High', sol:'Sol 6.2 · Max', terra:'Terra 6.1 · High',
  opus:'Opus 5.6 · Medium', ember:'Muse Ember 1.1 · Max',
  deepseek:'DeepSeek V4.1 Flash · Max', haiku:'Claude Haiku 5.5 · Max'
}
function model(id, role, counts, options = {}) {
  const tokens = counts.reduce((a,b) => a+b, 0)
  const prices = rates[id]
  // Haiku's long-context tier charges 5× the base rate for the entire request.
  const long = options.long ?? [0,0,0,0]
  const costs = counts.map((n,i) => (n + 4 * long[i]) * prices[i] / 1e6)
  const cost = options.cost ?? costs.reduce((a,b) => a+b,0)
  return { id, name:names[id], role, counts, tokens, prices, costs, cost, estimated:!!options.estimated }
}
export const usage = {
  astra:[
    model('astra','Lead',[146650,9108167,0,42630]),
    model('sol','3 subagents combined',[109169,1234838,0,51074]),
    model('terra','1 verification subagent',[19716,647168,0,3054])
  ],
  opus:[model('opus','Solo · Claude session report',[2525,8765802,330720,185280],{cost:8.1146204})],
  ember:[model('ember','Solo · Grok Build',[164596,19714304,0,92752],{estimated:true})],
  '100x':[
    model('ember','Lead · Grok Build',[1252562,66574464,0,271343],{estimated:true}),
    model('deepseek','3 judge runs · Cursor SDK',[906797,41596645,0,547899],{estimated:true}),
    model('haiku','3 judge runs · Cursor SDK',[278,20597128,823951,503266],{long:[181,17226986,518873,388674]})
  ],
  cook:[
    model('ember','Lead · Grok Build',[4987208,115024640,0,344021],{estimated:true}),
    model('deepseek','8 judge runs · Cursor SDK',[2197606,135229267,0,1258515],{estimated:true}),
    model('haiku','12 judge runs · Cursor SDK',[1260,87120496,3566106,2180531],{long:[660,70758798,1925225,1684858]})
  ]
}
export const dollars = n => '$'+n.toFixed(2)
export const count = (n,estimated) => estimated
  ? '≈'+new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:3}).format(n)
  : n.toLocaleString('en-US')
export function breakdown(b) {
  const rows = b.models.map(m => {
    const categories = ['Fresh input','Cache read',m.id==='opus'?'1h cache write':'Cache write','Output']
    const details = m.counts.map((n,i) => {
      if (!n) return ''
      const rate = '$'+m.prices[i]+(m.id==='haiku'?' / $'+Number((m.prices[i]*5).toFixed(4)):'')
      return '<tr><td>'+categories[i]+'</td><td>'+count(n,m.estimated)+'</td><td>'+rate+'</td><td>'+(m.costs[i]<.005?'&lt;$0.01':dollars(m.costs[i]))+'</td></tr>'
    }).join('')
    return '<section><div class="row"><strong>'+m.name+'</strong><b>'+dollars(m.cost)+'</b></div>'+
      '<div class="row"><span>'+m.role+'</span><span>'+count(m.tokens,m.estimated)+' tokens</span></div>'+
      '<table><thead><tr><th>Usage</th><th>Tokens</th><th>USD / 1M</th><th>Cost</th></tr></thead><tbody>'+details+'</tbody></table></section>'
  }).join('')
  return '<p>'+b.label+' · '+b.pricing+'</p>'+rows+
    '<div class="row total"><strong>Total</strong><span>'+count(b.tokens,b.estimated)+' tokens</span><b>'+b.cost+'</b></div>'+
    (b.workflow?'<p>Haiku rates show requests up to 100k input tokens first, then larger requests. The split is estimated.</p>':'')+
    '<p>'+(b.estimated?'≈ marks reconstructed token counts. ':'')+'Totals use unrounded costs. Prices exclude subscriptions and separate tool charges.</p>'
}
