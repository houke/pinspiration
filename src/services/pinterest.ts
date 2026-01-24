export interface Pin {
  title: string;
  description: string;
  imageUrl: string;
  link: string;
  author?: string;
  pubDate?: string;
}

export interface FetchResult {
  pins: Pin[];
  boardTitle: string;
  error?: string;
}

// Timeout for individual fetch requests (in ms)
const FETCH_TIMEOUT = 8000;

import { fetch as tauriFetch } from '@tauri-apps/plugin-http';

// Detect if running in Tauri
const isTauri = () =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/**
 * Fetch with timeout - will abort if taking too long
 */
async function fetchWithTimeout(
  url: string,
  timeoutMs: number = FETCH_TIMEOUT,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // Use Tauri's fetch if available (handles CORS natively), otherwise standard fetch
    const fetchFn = isTauri() ? tauriFetch : fetch;
    const response = await fetchFn(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    return response;
  } catch (e) {
    clearTimeout(timeoutId);
    throw e;
  }
}

/**
 * Race multiple CORS proxies - returns first successful response
 */
async function raceProxies(
  targetUrl: string,
  validateFn: (text: string) => boolean,
): Promise<string> {
  // If in Tauri, we don't need proxies! Just fetch directly.
  if (isTauri()) {
    try {
      const response = await fetchWithTimeout(targetUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      if (!validateFn(text)) throw new Error('Invalid response content');
      return text;
    } catch (e) {
      console.warn('Direct Tauri fetch failed', e);
      // Fallthrough to proxies just in case, or rethrow?
      // If direct fetch fails in Tauri (with permissions), proxies might be the only way if blocked by IP.
      // But usually we want to rely on native fetch.
    }
  }

  // Each proxy has a function to build URL and optionally extract content from response
  const corsProxies: Array<{
    buildUrl: (url: string) => string;
    extractContent: (text: string) => string;
  }> = [
    // AllOrigins - Most reliable, returns JSON
    {
      buildUrl: (url) =>
        `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
      extractContent: (text) => {
        try {
          const json = JSON.parse(text);
          return json.contents || text;
        } catch {
          return text;
        }
      },
    },
    // Cloudflare Workers - Fast and reliable
    {
      buildUrl: (url) =>
        `https://test.cors.workers.dev/?${encodeURIComponent(url)}`,
      extractContent: (text) => text,
    },
    // Cors.sh - Simple and fast
    {
      buildUrl: (url) => `https://cors.sh/${url}`,
      extractContent: (text) => text,
    },
    // X2U - Direct prepend style
    {
      buildUrl: (url) => `https://cors.x2u.in/${url}`,
      extractContent: (text) => text,
    },
    // CodeTabs - Established service
    {
      buildUrl: (url) =>
        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
      extractContent: (text) => text,
    },
    // CorsProxy.io - Reliable fallback
    {
      buildUrl: (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
      extractContent: (text) => text,
    },
    // TheBugging - Additional fallback
    {
      buildUrl: (url) =>
        `https://cors-proxy.thebugging.com/?url=${encodeURIComponent(url)}`,
      extractContent: (text) => text,
    },
    // Cors.eu.org - Another option
    {
      buildUrl: (url) => `https://cors.eu.org/${url}`,
      extractContent: (text) => text,
    },
  ];

  // Create fetch promises for all proxies
  const fetchPromises = corsProxies.map(async (proxy) => {
    const response = await fetchWithTimeout(proxy.buildUrl(targetUrl));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rawText = await response.text();
    const content = proxy.extractContent(rawText);
    if (!validateFn(content)) throw new Error('Invalid response content');
    return content;
  });

  return Promise.any(fetchPromises);
}

/**
 * Parse Pinterest board URL to extract username and board name
 */
export function parsePinterestUrl(
  url: string,
): { username: string; boardName: string } | null {
  try {
    const urlObj = new URL(url);
    if (!urlObj.hostname.includes('pinterest')) return null;
    const pathParts = urlObj.pathname.replace(/^\/|\/$/g, '').split('/');
    if (pathParts.length >= 2) {
      return { username: pathParts[0], boardName: pathParts[1] };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolve Pinterest shortlink (pin.it) to full board URL
 */
async function resolveShortlink(shortUrl: string): Promise<string | null> {
  try {
    const urlObj = new URL(shortUrl);

    // Check if it's a pin.it shortlink
    if (!urlObj.hostname.includes('pin.it')) {
      return shortUrl; // Not a shortlink, return as-is
    }

    // If in Tauri, we can fetch directly without CORS issues
    if (isTauri()) {
      try {
        const response = await fetchWithTimeout(shortUrl);
        const finalUrl = response.url;
        if (finalUrl && finalUrl.includes('pinterest.com')) {
          return finalUrl;
        }
      } catch (e) {
        console.error('Tauri shortlink resolution failed:', e);
        return null;
      }
    }

    // In browser, try redirect resolver services first
    const redirectResolvers = [
      // Unshorten.me API - specifically designed for resolving redirects
      {
        url: `https://unshorten.me/json/${encodeURIComponent(shortUrl)}`,
        extract: (text: string) => {
          try {
            const json = JSON.parse(text);
            return json.resolved_url || json.url || null;
          } catch {
            return null;
          }
        },
      },
      // WhereGoes API - another redirect resolver
      {
        url: `https://wheregoes.com/api?url=${encodeURIComponent(shortUrl)}`,
        extract: (text: string) => {
          try {
            const json = JSON.parse(text);
            return json.destination || null;
          } catch {
            return null;
          }
        },
      },
    ];

    // Try redirect resolvers
    for (const resolver of redirectResolvers) {
      try {
        const response = await fetchWithTimeout(resolver.url);
        if (response.ok) {
          const text = await response.text();
          const resolved = resolver.extract(text);
          if (resolved && resolved.includes('pinterest.com')) {
            return resolved;
          }
        }
      } catch {
        continue;
      }
    }

    // Fallback: Try proxies and extract from HTML response
    const corsProxies = [
      `https://api.allorigins.win/raw?url=${encodeURIComponent(shortUrl)}`,
      `https://test.cors.workers.dev/?${encodeURIComponent(shortUrl)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(shortUrl)}`,
    ];

    for (const proxyUrl of corsProxies) {
      try {
        const response = await fetchWithTimeout(proxyUrl);
        const text = await response.text();

        // Look for pinterest.com URLs in the response HTML
        const pinterestMatch = text.match(
          /https?:\/\/(?:www\.)?pinterest\.com\/[^"'\s<>]+\/[^"'\s<>]+/i,
        );
        if (pinterestMatch) {
          return pinterestMatch[0];
        }
      } catch {
        continue;
      }
    }

    return null;
  } catch (e) {
    console.error('Failed to resolve shortlink:', e);
    return null;
  }
}

/**
 * Deep load pins from the board HTML directly
 */
export async function fetchBoardDeep(boardUrl: string): Promise<Pin[]> {
  let htmlText = '';

  // console.log('Starting deep fetch for', boardUrl);

  try {
    htmlText = await raceProxies(
      boardUrl,
      (text) =>
        text.includes('__PWS_DATA__') ||
        text.includes('PageMetadata') ||
        text.includes('pinterest'),
    );
    // console.log('Deep fetch success, got HTML length:', htmlText.length);
  } catch (e) {
    console.warn('Deep fetch failed (all proxies):', e);
    return [];
  }

  if (!htmlText) return [];

  const foundPins: Pin[] = [];

  try {
    // Strategy 1: Look for __PWS_DATA__ JSON script tag using robust regex
    // Matches <script ... id="__PWS_DATA__" ...> anywhere in attributes
    const dataMatch = htmlText.match(
      /<script[^>]*id=["']__PWS_DATA__["'][^>]*>([\s\S]*?)<\/script>/i,
    );
    if (dataMatch?.[1]) {
      try {
        const jsonData = JSON.parse(dataMatch[1]);
        const pins = jsonData?.props?.initialReduxState?.pins; // Try direct path

        if (pins) {
          Object.values(pins).forEach((pin: unknown) => {
            const p = pin as {
              id?: string;
              images?: { orig?: { url?: string } };
              title?: string;
              pinner?: { username?: string };
              description?: string;
              created_at?: string;
            };
            if (p.images?.orig?.url) {
              foundPins.push({
                title: p.title || p.pinner?.username || 'Untitled Pin',
                description: p.description || '',
                imageUrl: p.images.orig.url,
                link: `https://www.pinterest.com/pin/${p.id}/`,
                author: p.pinner?.username || '',
                pubDate: p.created_at || '',
              });
            }
          });
        }

        // Also look for feed data if initialReduxState.pins was empty or missing
        if (foundPins.length === 0) {
          // Sometimes it's in resources.BoardFeedResource
          // This is harder to parse generically, but let's check basic structure if needed
        }
      } catch (e) {
        console.error('Failed to parse PWS_DATA JSON', e);
      }
    } else {
      // console.log('No __PWS_DATA__ script found');
    }

    // Strategy 2: Schema.org JSON-LD
    if (foundPins.length < 5) {
      const jsonLdMatches = htmlText.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
      );

      if (jsonLdMatches) {
        jsonLdMatches.forEach((match) => {
          try {
            const cleanMatch = match.replace(/<script.*?>|<\/script>/g, '');
            const data = JSON.parse(cleanMatch);
            const items =
              data.itemListElement ||
              (data['@type'] === 'ItemList' ? data.itemListElement : null);

            if (Array.isArray(items)) {
              items.forEach((item: unknown) => {
                const i = item as {
                  item?: unknown;
                  image?: string;
                  name?: string;
                  description?: string;
                  url?: string;
                  author?: { name?: string };
                };
                const p =
                  (i.item as {
                    image?: string;
                    name?: string;
                    description?: string;
                    url?: string;
                    author?: { name?: string };
                  }) || i;
                if (p.image) {
                  foundPins.push({
                    title: p.name || 'Untitled Pin',
                    description: p.description || '',
                    imageUrl: p.image,
                    link: p.url || '',
                    author: p.author?.name || '',
                    pubDate: '',
                  });
                }
              });
            }
          } catch {
            // JSON parsing failed, skip this script tag
          }
        });
      }
    }
  } catch (e) {
    console.error('Error parsing Pinterest HTML:', e);
  }

  // De-duplicate pins by image URL
  const uniquePins = Array.from(
    new Map(foundPins.map((p) => [p.imageUrl, p])).values(),
  );
  return uniquePins;
}

/**
 * Fetch pins from a Pinterest board.
 * Fast path: RSS (returns first 25 quickly)
 * Deep path: HTML scraping (runs in background and notifies via callback)
 */
export async function fetchPinterestBoard(
  boardUrl: string,
  onMorePins?: (pins: Pin[]) => void,
): Promise<FetchResult> {
  // Resolve shortlink if it's a pin.it URL
  let resolvedUrl = boardUrl;
  try {
    const urlObj = new URL(boardUrl);
    if (urlObj.hostname.includes('pin.it')) {
      const resolved = await resolveShortlink(boardUrl);
      if (!resolved) {
        return {
          pins: [],
          boardTitle: '',
          error: 'Could not resolve Pinterest shortlink. Please try again.',
        };
      }
      resolvedUrl = resolved;
    }
  } catch {
    // Invalid URL, let parsePinterestUrl handle it
  }

  const parsed = parsePinterestUrl(resolvedUrl);

  if (!parsed) {
    return { pins: [], boardTitle: '', error: 'Invalid Pinterest board URL' };
  }

  const { username, boardName } = parsed;
  const rssUrl = `https://www.pinterest.com/${username}/${boardName}.rss`;

  // Start deep fetch in background if callback provided
  if (onMorePins) {
    fetchBoardDeep(resolvedUrl)
      .then((deepPins) => {
        // Always call callback to signal completion, even if no new pins
        onMorePins(deepPins);
      })
      .catch(() => {
        // Call with empty array on error to signal completion
        onMorePins([]);
      });
  }

  // Race all proxies for RSS - first valid response wins
  let xmlText = '';

  try {
    xmlText = await raceProxies(
      rssUrl,
      (text) => text.includes('<rss') || text.includes('<item>'),
    );
  } catch {
    // All proxies failed for RSS, try deep fetch as fallback
    console.warn('All RSS proxies failed, falling back to deep fetch');
  }

  if (!xmlText) {
    // If RSS failed, wait for deep fetch
    const urgentDeep = await fetchBoardDeep(resolvedUrl);
    if (urgentDeep.length > 0) {
      return { pins: urgentDeep, boardTitle: `${username}/${boardName}` };
    }

    return {
      pins: [],
      boardTitle: '',
      error: `Could not fetch board. Make sure the board is public and try again.`,
    };
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  const boardTitle =
    xmlDoc.querySelector('channel > title')?.textContent ||
    `${username}/${boardName}`;
  const items = xmlDoc.querySelectorAll('item');
  const pins: Pin[] = [];

  items.forEach((item) => {
    const title = item.querySelector('title')?.textContent || 'Untitled Pin';
    const description = item.querySelector('description')?.textContent || '';
    const link = item.querySelector('link')?.textContent || '';
    const author =
      item.querySelector('author')?.textContent ||
      item.querySelector('dc\\:creator')?.textContent ||
      '';

    const imgMatch = description.match(/<img[^>]+src=["']([^"']+)["']/i);
    const imageUrl = imgMatch ? imgMatch[1].replace('236x', '736x') : ''; // Get higher res if possible

    const cleanDescription = description
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .trim();

    if (imageUrl) {
      pins.push({
        title,
        description: cleanDescription,
        imageUrl,
        link,
        author,
        pubDate: item.querySelector('pubDate')?.textContent || '',
      });
    }
  });

  return { pins, boardTitle };
}

/**
 * Get a random pin from an array of pins
 */
export function getRandomPin(pins: Pin[]): Pin | null {
  if (pins.length === 0) return null;
  return pins[Math.floor(Math.random() * pins.length)];
}
