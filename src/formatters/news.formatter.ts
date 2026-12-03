import type { AttributionLink } from './transparency.formatter'

/* 
 * Interface and formatter for space news articles.
 */

export interface RawNewsArticle {
  id: number | string
  title: string
  url: string
  news_site: string
  summary: string
  published_at: string
}

export interface NewsRawPayload {
  results?: RawNewsArticle[]
}

export interface FormattedNewsArticle {
  id: number | string
  title: string
  url: string
  site: string
  summary: string
  publishedAt: string
}

export interface FormattedNewsData {
  articles: FormattedNewsArticle[]
}

export const title = 'Space News'
export const attribution: AttributionLink = {
  label: 'Spaceflight News',
  url: 'https://spaceflightnewsapi.net',
}

export function formatRaw(raw: NewsRawPayload): FormattedNewsData {
  return {
    articles: (raw.results ?? []).map((article) => ({
      id: article.id,
      title: article.title,
      url: article.url,
      site: article.news_site,
      summary: article.summary,
      publishedAt: article.published_at,
    })),
  }
}
