/**
 * Structured data and the sitemap, both built from the same data the page
 * renders. They used to be written by hand into index.html and public/, and
 * both had drifted — the JSON-LD knew nothing of the projects or awards, and
 * the sitemap's lastmod stopped at the day it was typed.
 *
 * Runs at build time from vite.config.ts, so the output lands in static HTML:
 * a crawler reads it without executing any of the app's JavaScript.
 */
import {
  certifications,
  competitions,
  education,
  projects,
  research,
  site,
  skills,
  systemProjects,
} from '../data/site.ts'

export const ORIGIN = 'https://risheekesh.me'

const id = (fragment: string) => `${ORIGIN}/#${fragment}`

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Fields the page states outright but site.ts does not carry: the broad
 * disciplines behind the listed tools, and the region the city sits in.
 */
const DISCIPLINES = [
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Computer Vision',
  'Generative AI',
  'Agentic AI',
  'Data Science',
]

/**
 * One linked graph rather than a lone Person: a ProfilePage whose main entity
 * is the Person, on a WebSite the Person publishes, with the projects and the
 * paper pointing back at their author by @id.
 */
export function buildStructuredData(dateModified: string) {
  const person = {
    '@type': 'Person',
    '@id': id('person'),
    name: site.name,
    // The spelling on the author's own git profile, so a search for it lands.
    alternateName: 'Risheekesh K G',
    url: `${ORIGIN}/`,
    image: `${ORIGIN}/og.png`,
    jobTitle: site.role,
    description: site.tagline,
    email: `mailto:${site.email}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Coimbatore',
      addressRegion: 'Tamil Nadu',
      addressCountry: 'IN',
    },
    alumniOf: education.map((entry) => ({
      '@type': 'CollegeOrUniversity',
      name: entry.institution,
    })),
    knowsAbout: [
      ...new Set([...DISCIPLINES, ...skills.flatMap((group) => group.items)]),
    ],
    memberOf: systemProjects
      .filter((role) => role.href)
      .map((role) => ({
        '@type': 'Organization',
        name: role.org,
        url: role.href,
      })),
    award: competitions.map(
      (item) => `${item.title}, ${item.event} (${item.year})`,
    ),
    hasCredential: certifications.map((item) => ({
      '@type': 'EducationalOccupationalCredential',
      name: item.name,
      credentialCategory: 'certificate',
      recognizedBy: { '@type': 'Organization', name: item.issuer },
    })),
    sameAs: Object.values(site.links).map((link) => link.href),
  }

  const website = {
    '@type': 'WebSite',
    '@id': id('website'),
    url: `${ORIGIN}/`,
    name: site.name,
    inLanguage: 'en',
    publisher: { '@id': id('person') },
  }

  const profile = {
    '@type': 'ProfilePage',
    '@id': id('profile'),
    url: `${ORIGIN}/`,
    name: `${site.name} — ${site.role}`,
    inLanguage: 'en',
    isPartOf: { '@id': id('website') },
    mainEntity: { '@id': id('person') },
    about: { '@id': id('person') },
    dateModified,
  }

  const code = projects.map((project) => ({
    '@type': 'SoftwareSourceCode',
    '@id': id(`project-${slug(project.title)}`),
    name: project.title,
    description: project.subtitle,
    codeRepository: project.repo,
    url: project.href ?? project.repo,
    keywords: project.tags.join(', '),
    author: { '@id': id('person') },
  }))

  // Deliberately no publisher, venue or datePublished: the paper is under
  // review, and naming where it was submitted would read as where it appeared.
  const paper = {
    '@type': 'ScholarlyArticle',
    '@id': id('research'),
    headline: research.title,
    name: research.title,
    description: research.points[0],
    creativeWorkStatus: research.status,
    author: { '@id': id('person') },
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [profile, website, person, paper, ...code],
  }
}

/**
 * Safe to drop inside a <script> element: escaping `<` means no string in the
 * data can close the tag early, whatever it contains.
 */
export function serializeStructuredData(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

/** One URL, stamped with the day it was built rather than the day it was typed. */
export function buildSitemap(lastmod: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${ORIGIN}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`
}
