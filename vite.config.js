import { resolve } from 'path'
import { defineConfig } from 'vite'
import fs from 'fs'

const getInputs = () => {
  const inputs = {}
  
  // All root HTML files
  const rootFiles = fs.readdirSync(__dirname)
  for (const f of rootFiles) {
    if (f.endsWith('.html')) {
      const key = f.replace('.html', '').replace(/[^a-zA-Z0-9_]/g, '_')
      inputs[key] = resolve(__dirname, f)
    }
  }

  // All puja-in city HTML files
  const pujaDir = resolve(__dirname, 'puja-in')
  if (fs.existsSync(pujaDir)) {
    const files = fs.readdirSync(pujaDir)
    for (const f of files) {
      if (f.endsWith('.html')) {
        const key = 'puja_' + f.replace('.html', '').replace(/[^a-zA-Z0-9_]/g, '_')
        inputs[key] = resolve(pujaDir, f)
      }
    }
  }
  return inputs
}

const socialMetadataPlugin = {
  name: 'social-metadata',
  transformIndexHtml(html) {
    if (html.includes('name="twitter:title"')) {
      return html
    }

    const getOpenGraphMeta = (property) => {
      const tag = html.match(new RegExp(`<meta\\b(?=[^>]*\\bproperty="og:${property}")[^>]*>`, 'i'))
      if (!tag) {
        return null
      }

      const content = tag[0].match(/\bcontent="([^"]*)"/i)
      return content ? { tag: tag[0], content: content[1] } : null
    }

    const title = getOpenGraphMeta('title')
    const description = getOpenGraphMeta('description')
    const image = getOpenGraphMeta('image')
    if (!title || !description || !image) {
      throw new Error('Cannot create Twitter metadata: Open Graph title, description, or image is missing.')
    }

    const twitterTags = [
      ...(html.includes('name="twitter:card"') ? [] : ['<meta name="twitter:card" content="summary_large_image"/>']),
      `<meta name="twitter:title" content="${title.content}"/>`,
      `<meta name="twitter:description" content="${description.content}"/>`,
      `<meta name="twitter:image" content="${image.content}"/>`
    ].join('\n  ')

    return html.replace(image.tag, `${image.tag}\n  ${twitterTags}`)
  }
}

export default defineConfig({
  plugins: [socialMetadataPlugin],
  build: {
    rollupOptions: {
      input: getInputs()
    }
  }
})
