# Search metadata and share images

Scope: this checklist covers per-page title, description, canonical and share image. robots.txt, the sitemap,
llms.txt and the site-wide entity graph belong to SEO Implementation Engineer Agent (`seo-implementation-engineer-agent`).

## Every page
- A unique title, under about 60 characters.
- A unique meta description, under about 155 characters, that says what the reader gets.
- A canonical URL pointing at the page's own route.
- Open Graph and social card tags with a share image of 1200 x 630.
- One `h1`. Headings in order.

## Share images
- Generate them from a template so they stay on brand.
- Readable at small sizes: large text, high contrast, little detail.
- Check the image URL returns 200 and the right content type.

## Structured data
- Use JSON-LD.
- Claim only what the product can back. No ratings, prices or features that do not exist.
- Validate with a structured data testing tool and keep a test that parses it.

## Crawl health
- A sitemap that lists every public page.
- A robots file that does not block assets the page needs.
- Pages that are not ready to be public are marked noindex and left out of the sitemap.
