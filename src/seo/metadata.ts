import { createElement as h } from 'react';

export const publicPages = {
  '/': {
    title: 'PRISM | Study notebooks and active recall',
    description: 'Turn readings into lessons, practise active recall and track progress in PRISM. Try the interactive Graph Algorithms notebook without signing in.',
    heading: 'Learning in focus.',
    type: 'WebApplication',
  },
  '/sample': {
    title: 'Graph Algorithms | Interactive sample notebook | PRISM',
    description: 'Change edge weights, trace Dijkstra’s algorithm and compare breadth-first search in seven interactive Graph Algorithms lessons. No account required.',
    heading: 'Graph Algorithms',
    type: 'LearningResource',
  },
};

export function publicPage(path: string) {
  if (path === '/' || path === '/sample') return publicPages[path];
}

export function PageHead({ path, origin }: { path: string; origin: string }) {
  const page = publicPage(path);
  // Static tags are replaced by React on the first client render.
  const tags = [
    h('title', { key: 'title' }, page?.title ?? 'Study workspace | PRISM'),
    h('meta', { key: 'robots', name: 'robots', content: page ? 'index, follow' : 'noindex, nofollow' }),
  ];
  if (!page) return tags;

  const url = origin + path;
  const image = origin + '/prism-512.png';
  const schema = {
    '@context': 'https://schema.org',
    '@type': page.type,
    name: path === '/' ? 'PRISM' : page.heading,
    url, image, description: page.description, inLanguage: 'en',
    ...(path === '/'
      ? { applicationCategory: 'EducationalApplication', operatingSystem: 'Web',
          featureList: ['Interactive course notebooks', 'Active recall', 'Study planning', 'Model experiments', 'Illustrated study tour', 'Classroom lecture checkpoints'] }
      : { learningResourceType: 'Interactive notebook', isAccessibleForFree: true,
          teaches: ['Graph traversal', 'Weighted shortest paths', 'Minimum spanning trees'],
          interactivityType: 'active', isPartOf: { '@type': 'WebApplication', name: 'PRISM', url: origin + '/' } }),
  };

  return [
    ...tags,
    h('link', { key: 'canonical', rel: 'canonical', href: url }),
    h('meta', { key: 'description', name: 'description', content: page.description }),
    ...Object.entries({
      'og:type': 'website', 'og:site_name': 'PRISM', 'og:url': url,
      'og:title': page.title, 'og:description': page.description,
      'og:image': image, 'og:image:alt': 'PRISM logo',
    }).map(([property, content]) => h('meta', { key: property, property, content })),
    h('meta', { key: 'card', name: 'twitter:card', content: 'summary' }),
    h('script', {
      key: 'schema', type: 'application/ld+json',
      dangerouslySetInnerHTML: { __html: JSON.stringify(schema).replaceAll('<', '\\u003c') },
    }),
  ];
}
