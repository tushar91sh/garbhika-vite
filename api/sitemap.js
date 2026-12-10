import { pages, siteUrl } from '../src/data/seo.js'

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }
const headers = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'no-cache',
}

export function GET() {
  const entries = Object.keys(pages).map((path) => {
    const url = new URL(path, siteUrl)
    if (url.origin !== siteUrl || url.search || url.hash) {
      throw new Error(`Invalid sitemap route: ${path}`)
    }
    const loc = url.href.replace(/[&<>"']/g, (character) => entities[character])
    return `  <url><loc>${loc}</loc></url>`
  })

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
  return new Response(xml, { headers })
}

export function HEAD() {
  return new Response(null, { headers })
}
