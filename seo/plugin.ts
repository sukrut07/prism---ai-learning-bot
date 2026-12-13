import { readFileSync } from 'node:fs';
import { cloneElement, createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { PageHead, publicPage, publicPages } from '../src/seo/metadata';

export function siteOrigin(value: string) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!/^[a-z0-9.\-]+$/.test(url.hostname) && !local) throw new Error('Invalid site hostname');
  if (url.href !== url.origin + '/' || (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    throw new Error('PUBLIC_SITE_URL must be a bare HTTPS origin or a local HTTP origin.');
  }
  return url.origin;
}

function discoveryFiles(origin: string) {
  const files = new Map<string, string>();
  for (const name of ['robots.txt', 'robot.md', 'llms.txt', 'llms-full.txt']) {
    const template = readFileSync(new URL('./' + name, import.meta.url), 'utf8');
    files.set(name, template.replaceAll('{{origin}}', origin));
  }
  const pages = Object.keys(publicPages).map(path => `  <url><loc>${origin}${path}</loc></url>`);
  files.set('sitemap.xml', [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages, '</urlset>', '',
  ].join('\n'));
  return files;
}

function renderPage(html: string, path: string, origin: string) {
  const page = publicPage(path);
  const head = PageHead({ path, origin }).map(tag =>
    renderToStaticMarkup(cloneElement(tag, { className: 'prerendered' }))
  ).join('\n');
  const preview = page ? renderToStaticMarkup(h('main', null,
    h('h1', null, page.heading),
    h('p', null, page.description),
    path === '/' ? h('a', { href: '/sample' }, 'Explore sample notebook') : h('a', { href: '/' }, 'PRISM'),
    h('noscript', null, ' Enable JavaScript to use interactive lessons and study tools.'),
  )) : '';
  return html.replace('<!-- page-head -->', head).replace('<!-- page-preview -->', preview);
}

export function discoveryPlugin(origin: string): Plugin {
  const files = discoveryFiles(origin);
  return {
    name: 'prism-discovery',
    enforce: 'post',
    config: () => ({ define: { 'import.meta.env.PUBLIC_SITE_URL': JSON.stringify(origin) } }),
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0].slice(1) ?? '';
        const body = files.get(name);
        if (!body) return next();
        const type = name.endsWith('.xml') ? 'application/xml' : name.endsWith('.md') ? 'text/markdown' : 'text/plain';
        res.setHeader('Content-Type', type + '; charset=utf-8');
        res.end(body);
      });
    },
    transformIndexHtml(html, ctx) {
      if (ctx.server) return renderPage(html, (ctx.originalUrl ?? ctx.path).split('?')[0], origin);
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset' || typeof index.source !== 'string') this.error('Missing HTML entry');
        const template = index.source;
        index.source = renderPage(template, '/', origin);
        files.set('sample/index.html', renderPage(template, '/sample', origin));
        files.set('app.html', renderPage(template, '/workspace', origin));
        for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source });
      },
    },
  };
}
