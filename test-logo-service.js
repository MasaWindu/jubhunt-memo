const cleanCompanyName = (name) => {
  return name
    .replace(/(株式会社|有限会社|合同会社|合資会社|一般社団法人|一般財団法人)/g, '')
    .trim();
};

const IGNORED_FILENAMES = ['commons-logo', 'wiktionary-logo', 'wikinews-logo', 'wikiquote-logo', 'wikibooks-logo', 'wikisource-logo', 'wikispecies-logo', 'wikiversity-logo', 'wikivoyage-logo', 'mediawiki-logo', 'wikidata-logo', 'flag of'];

const isIgnored = (title) => {
  const lower = title.toLowerCase();
  return IGNORED_FILENAMES.some(ignored => lower.includes(ignored));
};

const getCommonsThumbUrl = async (filename) => {
  try {
    const res = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(filename)}&prop=imageinfo&iiprop=url&iiurlwidth=300&format=json`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const page = Object.values(data?.query?.pages || {})[0];
    return page?.imageinfo?.[0]?.thumburl || undefined;
  } catch {
    return undefined;
  }
};

const searchWikipedia = async (companyName) => {
  const cleaned = cleanCompanyName(companyName);
  if (!cleaned) return undefined;
  console.log(`Searching Wikipedia for: ${cleaned}`);
  try {
    const res = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleaned)}&format=json&srlimit=5`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const results = data?.query?.search;
    if (!Array.isArray(results) || results.length === 0) return undefined;
    console.log(`Top search results:`, results.map(r => r.title));
    return results[0].title;
  } catch {
    return undefined;
  }
};

const fetchLogoFromWikipediaImages = async (companyName) => {
  try {
    const articleTitle = await searchWikipedia(companyName);
    if (!articleTitle) return undefined;
    console.log(`Analyzing article: ${articleTitle}`);

    const res = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(articleTitle)}&prop=images&format=json&imlimit=50`
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    const page = Object.values(data?.query?.pages || {})[0];
    const images = page?.images || [];
    console.log(`Found ${images.length} images on page.`);

    const logoImages = images.filter(
      img => /logo/i.test(img.title) && !isIgnored(img.title)
    );
    console.log(`Logo-like images:`, logoImages.map(i => i.title));

    if (logoImages.length === 0) return undefined;

    const filename = logoImages[0].title.replace(/^(ファイル|File):/, '');
    return await getCommonsThumbUrl(filename);
  } catch (error) {
    console.warn('Wikipedia images logo fetch failed:', error);
    return undefined;
  }
};

async function test() {
  const names = ['NTTドコモ', 'NTTドコモ株式会社', '株式会社NTTドコモ'];
  for (const name of names) {
    console.log(`\n--- Testing: ${name} ---`);
    const logo = await fetchLogoFromWikipediaImages(name);
    console.log(`Resulting Logo URL: ${logo}`);
  }
}

test();
