/**
 * Logo Service
 * 
 * Strategy (in order of priority):
 * 1. Wikipedia Images List — search for images with "logo" in the filename (excluding commons icons)
 *    then get the thumbnail URL from Wikimedia Commons.
 * 2. Wikidata P154 (logo image) property — official logo registered in Wikidata.
 * 3. Clearbit Autocomplete API — works well for international companies.
 * 4. Google Favicon API — last resort, uses the recruitUrl domain.
 */

// Clean company name by removing common suffixes
const cleanCompanyName = (name: string): string => {
  return name
    .replace(/(株式会社|有限会社|合同会社|合資会社|一般社団法人|一般財団法人)/g, '')
    .trim();
};

// Ignored logo filenames (Wikimedia's own icons, not company logos)
const IGNORED_FILENAMES = [
  'commons-logo', 'wiktionary-logo', 'wikinews-logo', 'wikiquote-logo', 
  'wikibooks-logo', 'wikisource-logo', 'wikispecies-logo', 'wikiversity-logo', 
  'wikivoyage-logo', 'mediawiki-logo', 'wikidata-logo', 'flag of', 'arrow',
  'cesa logo', 'cesa_logo', 'association logo', 'association_logo', 'partner logo',
  'organization logo', 'group logo', 'certification', 'banner', 'logo of',
  'television', 'broadcasting', 'tv logo', 'station logo', 'facebook', 'twitter', 'instagram'
];

const isIgnored = (title: string): boolean => {
  const lower = title.toLowerCase();
  return IGNORED_FILENAMES.some(ignored => lower.includes(ignored));
};

// Helper: Get thumbnail URL for a Wikimedia Commons file
const getCommonsThumbUrl = async (filename: string): Promise<string | undefined> => {
  try {
    const res = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(filename)}&prop=imageinfo&iiprop=url&iiurlwidth=300&format=json`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const page = Object.values(data?.query?.pages || {})[0] as any;
    return page?.imageinfo?.[0]?.thumburl || undefined;
  } catch {
    return undefined;
  }
};

// Helper: Search Wikipedia and get article title
const searchWikipedia = async (companyName: string): Promise<string | undefined> => {
  const cleaned = cleanCompanyName(companyName);
  if (!cleaned) return undefined;
  try {
    const res = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleaned)}&format=json&srlimit=1`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const results = data?.query?.search;
    if (!Array.isArray(results) || results.length === 0) return undefined;
    return results[0].title;
  } catch {
    return undefined;
  }
};

// ── Strategy 1: Wikipedia Images List with "logo" filename filtering ──
// ── Strategy 1: Wikipedia Images List with "logo" filename filtering ──
const fetchLogoFromWikipediaImages = async (
  companyName: string,
  recruitUrl?: string
): Promise<string | undefined> => {
  try {
    const cleanedName = cleanCompanyName(companyName).toLowerCase();
    
    // Extract domain as a hint (e.g., "nintendo" from nintendo.co.jp)
    let domainHint = '';
    if (recruitUrl) {
      try {
        const url = new URL(recruitUrl);
        domainHint = url.hostname.split('.').reverse()[2] || url.hostname.split('.')[0];
        if (domainHint === 'www') domainHint = url.hostname.split('.')[1];
      } catch {}
    }

    const articleTitle = await searchWikipedia(companyName);
    if (!articleTitle) return undefined;

    // Get all images on the article page
    const res = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(articleTitle)}&prop=images&format=json&imlimit=50`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const page = Object.values(data?.query?.pages || {})[0] as any;
    const images: { title: string }[] = page?.images || [];

    // Filter for files with "logo" in the name, excluding Wikimedia's own icons
    const filteredImages = images.filter(img => !isIgnored(img.title));

    if (filteredImages.length === 0) return undefined;

    // Rank images:
    // 1. Title contains both company name (or domain) AND "logo" -> 5 points
    // 2. Title contains "logo" -> 2 points
    // 3. Title contains company name or domain -> 1 point
    const rankedImages = filteredImages.map(img => {
      const title = img.title.toLowerCase();
      let score = 0;
      const hasLogo = title.includes('logo');
      const hasName = (cleanedName && title.includes(cleanedName)) || (domainHint && title.includes(domainHint.toLowerCase()));
      
      if (hasLogo && hasName) score = 10;
      else if (hasName) score = 5;
      else if (hasLogo) score = 1;
      
      return { ...img, score };
    }).filter(img => img.score > 0).sort((a, b) => b.score - a.score);

    if (rankedImages.length === 0) return undefined;

    // Extract the bare filename from "ファイル:Xxx.svg"
    const filename = rankedImages[0].title.replace(/^(ファイル|File):/, '');
    return await getCommonsThumbUrl(filename);
  } catch (error) {
    console.warn('Wikipedia images logo fetch failed:', error);
    return undefined;
  }
};

// ── Strategy 2: Wikidata P154 (logo image) ──
const fetchLogoFromWikidata = async (companyName: string): Promise<string | undefined> => {
  try {
    const articleTitle = await searchWikipedia(companyName);
    if (!articleTitle) return undefined;

    // Get Wikidata ID
    const propsRes = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(articleTitle)}&prop=pageprops&format=json`
    );
    if (!propsRes.ok) return undefined;
    const propsData = await propsRes.json();
    const page = Object.values(propsData?.query?.pages || {})[0] as any;
    const wikidataId = page?.pageprops?.wikibase_item;
    if (!wikidataId) return undefined;

    // Fetch P154 (logo image) claim
    const claimsRes = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${wikidataId}&property=P154&format=json`
    );
    if (!claimsRes.ok) return undefined;
    const claimsData = await claimsRes.json();
    const logoClaims = claimsData?.claims?.P154;
    if (!Array.isArray(logoClaims) || logoClaims.length === 0) return undefined;
    const logoFilename = logoClaims[0]?.mainsnak?.datavalue?.value;
    if (!logoFilename) return undefined;

    return await getCommonsThumbUrl(logoFilename);
  } catch (error) {
    console.warn('Wikidata logo fetch failed:', error);
    return undefined;
  }
};

// ── Strategy 3: Clearbit Autocomplete API ──
const fetchFromClearbit = async (companyName: string): Promise<string | undefined> => {
  try {
    const response = await fetch(
      `https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(companyName.trim())}`
    );
    if (!response.ok) return undefined;
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
      const match = data.find((item: any) => item.logo);
      if (match) return match.logo;
    }
    return undefined;
  } catch {
    return undefined;
  }
};

// ── Strategy 4: Google Favicon from recruitUrl domain ──
const fetchFaviconFromUrl = (recruitUrl?: string): string | undefined => {
  if (!recruitUrl) return undefined;
  try {
    const url = new URL(recruitUrl);
    const domain = url.hostname.replace(/^www\./, '');
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    return undefined;
  }
};

/**
 * Main function: attempts to fetch a company logo using multiple strategies.
 */
export const fetchCompanyLogo = async (
  companyName: string,
  recruitUrl?: string
): Promise<string | undefined> => {
  if (!companyName.trim()) return undefined;

  // 1. Wikidata P154 property (Highly accurate official logo)
  const wikidataLogo = await fetchLogoFromWikidata(companyName);
  if (wikidataLogo) return wikidataLogo;

  // 2. Wikipedia images list (filename contains "logo")
  const wikiLogo = await fetchLogoFromWikipediaImages(companyName, recruitUrl);
  if (wikiLogo) return wikiLogo;

  // 3. Clearbit
  const clearbitLogo = await fetchFromClearbit(companyName);
  if (clearbitLogo) return clearbitLogo;

  // 4. Google Favicon from recruitUrl
  const favicon = fetchFaviconFromUrl(recruitUrl);
  if (favicon) return favicon;

  return undefined;
};
