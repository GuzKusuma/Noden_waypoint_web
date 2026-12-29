import {defineConfig,loadEnv} from 'vite'
import feedback from './api/feedback.js'

// Run the same function under Vite locally. Vercel serves /api directly.
function mount(server) {
  server.middlewares.use('/api/feedback', async (req,res) => {
    try {
      const url = 'http'+(req.socket.encrypted?'s':'')+'://'+req.headers.host+'/api/feedback'
      const headers = new Headers(req.headers)
      headers.set('x-vercel-forwarded-for',req.socket.remoteAddress || 'local')
      const request = new Request(url,{
        method:req.method,headers,
        ...(['GET','HEAD'].includes(req.method)?{}:{body:req,duplex:'half'})
      })
      const response = await feedback.fetch(request)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      res.end(await response.text())
    } catch {res.writeHead(500);res.end()}
  })
}

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),['RESEND_API_KEY','FEEDBACK_FROM','FEEDBACK_TO'])
  for(const name of ['RESEND_API_KEY','FEEDBACK_FROM','FEEDBACK_TO']) if(env[name])process.env[name]=env[name]
  return {plugins:[{name:'local-feedback',configureServer:mount,configurePreviewServer:mount}]}
})

