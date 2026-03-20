const cleanCompanyName = (name) => {
  return name.replace(/(株式会社|有限会社|合同会社|合資会社|一般社団法人|一般財団法人)/g, '').trim();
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

const fetchLogoFromWikidata = async (companyName) => {
  try {
    const articleTitle = await searchWikipedia(companyName);
    if (!articleTitle) {
      console.log("Wikidata: Article not found");
      return undefined;
    }
    console.log(`Wikidata: Found article: ${articleTitle}`);

    const propsRes = await fetch(
      `https://ja.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(articleTitle)}&prop=pageprops&format=json`
    );
    if (!propsRes.ok) return undefined;
    const propsData = await propsRes.json();
    const page = Object.values(propsData?.query?.pages || {})[0];
    const wikidataId = page?.pageprops?.wikibase_item;
    if (!wikidataId) {
      console.log("Wikidata: ID not found");
      return undefined;
    }
    console.log(`Wikidata: Found ID: ${wikidataId}`);

    const claimsRes = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${wikidataId}&property=P154&format=json`
    );
    if (!claimsRes.ok) return undefined;
    const claimsData = await claimsRes.json();
    const logoClaims = claimsData?.claims?.P154;
    
    if (!Array.isArray(logoClaims) || logoClaims.length === 0) {
      console.log("Wikidata: No P154 (logo) claim found");
      return undefined;
    }
    
    const logoFilename = logoClaims[0]?.mainsnak?.datavalue?.value;
    if (!logoFilename) return undefined;
    console.log(`Wikidata: Found logo filename: ${logoFilename}`);

    return await getCommonsThumbUrl(logoFilename);
  } catch (error) {
    console.warn('Wikidata logo fetch failed:', error);
    return undefined;
  }
};

async function test() {
  const logo = await fetchLogoFromWikidata('NTTドコモ');
  console.log(`\nFinal HTTPS URL: ${logo}`);
}

test();
