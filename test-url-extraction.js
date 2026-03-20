
// Node v18+ has built-in fetch

async function testExtraction(url) {
  console.log(`Testing URL: ${url}`);
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3'
      }
    });

    if (!response.ok) {
      console.error(`Failed to fetch URL: HTTP ${response.status}`);
      return;
    }

    const html = await response.text();
    console.log(`HTML Length: ${html.length}`);

    let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '\n');
    text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '\n');
    text = text.replace(/<head\b[^<]*(?:(?!<\/head>)<[^<]*)*<\/head>/gi, '\n');
    text = text.replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '\n');
    text = text.replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '\n');
    text = text.replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '\n');
    text = text.replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, '\n');
    
    // Remove all HTML tags
    text = text.replace(/<[^>]+>/g, '\n');
    text = text.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    text = text.replace(/\n\s*\n/g, '\n').replace(/[ \t]+/g, ' ');

    console.log(`Cleaned Text Length: ${text.length}`);
    console.log(`First 500 chars of cleaned text:\n${text.substring(0, 500)}`);

    if (text.length === 0) {
      console.warn("Warning: Cleaned text is empty. This might be a SPA or blocked site.");
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

// Test with a few sample URLs if desired, or just use this file for manual runs
const targetUrl = process.argv[2] || 'https://www.google.com';
testExtraction(targetUrl);
