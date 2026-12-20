export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request)
    if (new URL(request.url).pathname !== '/' || !response.ok) return response

    if (request.method === 'GET') console.log('PaceLab pageview')

    const headers = new Headers(response.headers)
    headers.set('Cache-Control', 'no-store')
    return new Response(response.body, { status: response.status, headers })
  },
}
