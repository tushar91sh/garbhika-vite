import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { siteFaqs } from '../../data/faqs.js'
import { pages, shareImage, siteUrl } from '../../data/seo.js'

function upsertMeta(selector, attributes) {
  let element = document.head.querySelector(selector)
  if (!element) { element = document.createElement('meta'); document.head.appendChild(element) }
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value))
}

export default function Seo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const normalized = pathname === '/' ? '/' : `${pathname.replace(/\/+$/, '')}/`
    const isPublic = Object.hasOwn(pages, normalized)
    const [title, description] = pages[normalized] || ['Garbhika', 'Pregnancy wellness, education and support from Garbhika.']
    const canonicalUrl = `${siteUrl}${normalized}`
    document.title = title
    upsertMeta('meta[name="robots"]', { name: 'robots', content: isPublic ? 'index,follow' : 'noindex,nofollow' })
    upsertMeta('meta[name="description"]', { name: 'description', content: description })
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl })
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: shareImage })
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    let canonical = document.head.querySelector('link[rel="canonical"]')
    if (!isPublic) canonical?.remove()
    else {
      if (!canonical) {
        canonical = document.createElement('link')
        canonical.rel = 'canonical'
        document.head.appendChild(canonical)
      }
      canonical.href = canonicalUrl
    }
    const existing = document.getElementById('faq-page-schema')
    if (normalized === '/faqs/') {
      const script = existing || document.createElement('script')
      script.id = 'faq-page-schema'; script.type = 'application/ld+json'
      script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: siteFaqs.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) })
      if (!existing) document.head.appendChild(script)
    } else existing?.remove()
  }, [pathname])
  return null
}
