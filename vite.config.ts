import { defineConfig } from 'vite'
import { profile } from './src/data/profile'
import { esc, renderHome } from './src/ui/home'

const title = esc(`${profile.siteName} · ${profile.subtitle}`)
const description = esc(profile.description)
const metadata = `<title>${title}</title>
    <meta name="description" content="${description}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${esc(profile.siteUrl)}">`

export default defineConfig({
  base: './',
  plugins: [{
    name: 'render-static-lab',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace('<!--lab-metadata-->', () => metadata).replace('<!--lab-home-->', renderHome)
      },
    },
  }],
})
