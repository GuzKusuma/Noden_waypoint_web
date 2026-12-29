
const attempts = new Map()
const reply = (status, code) => Response.json({ok: status === 202, code}, {
  status, headers: {'Cache-Control':'no-store'}
})

// Best-effort per-instance throttling. Configure Vercel Firewall for a shared limit.
function allowed(request) {
  const now = Date.now()
  const ip = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-real-ip') || 'local'
  for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key)
  if (!attempts.has(ip)) {
    if (attempts.size >= 4096) return false
    attempts.set(ip, {count:0, until:now+60000})
  }
  return ++attempts.get(ip).count <= 5
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return reply(405,'method')
    const origin = request.headers.get('origin')
    if ((origin && origin !== new URL(request.url).origin) ||
        request.headers.get('sec-fetch-site') === 'cross-site') return reply(403,'origin')
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) return reply(415,'format')
    if (Number(request.headers.get('content-length')) > 5000) return reply(413,'size')
    let body
    try {
      const raw = await request.text()
      if (raw.length > 5000) return reply(413,'size')
      body = JSON.parse(raw)
    } catch { return reply(400,'invalid') }
    const suggestion = typeof body?.suggestion === 'string' ? body.suggestion.trim() : ''
    if (!suggestion || suggestion.length > 700 || typeof body?.id !== 'string' ||
        !/^[a-f0-9]{32}$/.test(body.id)) return reply(400,'invalid')
    const key = process.env.RESEND_API_KEY?.trim()
    const recipient = process.env.FEEDBACK_TO?.trim()
    if (!key || !recipient) return reply(503,'unconfigured')
    if (!allowed(request)) return reply(429,'limit')
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method:'POST',
        headers:{
          Authorization:'Bearer '+key,
          'Content-Type':'application/json',
          'Idempotency-Key':'noden-feedback/'+body.id
        },
        body:JSON.stringify({
          from:process.env.FEEDBACK_FROM?.trim() || 'NODEN <onboarding@resend.dev>',
          to:[recipient],
          subject:'NODEN demo feedback',
          text:suggestion
        }),
        signal:AbortSignal.timeout(8000)
      })
      if (response.status === 429) return reply(429,'limit')
      if (!response.ok || !(await response.json())?.id) return reply(502,'provider')
      return reply(202,'accepted')
    } catch { return reply(502,'provider') }
  }
}

