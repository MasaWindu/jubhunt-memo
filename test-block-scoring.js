const testUrl = "https://corp.rakuten.co.jp/careers/graduates/recruit_engineer/?l-id=%2Fgraduates%2Fheader-e";

async function test() {
  const res = await fetch(testUrl);
  const html = await res.text();
  
  const cleanHtml = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, "")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, "")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, "")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "");

  const textWithoutTags = cleanHtml.replace(/<[^>]+>/g, "\n");
  const text = textWithoutTags.replace(/\n\s*\n/g, "\n").trim();
  
  console.log("Total length:", text.length);
  
  // Strategy: If text > 8000, 
  // 1. the company name is usually at the top or in title
  // 2. the salary/holiday is usually near the keywords, often lower down
  // Let's find the last occurrence of key indicators
  const indicators = ["給与", "月給", "基本給", "休日", "休暇", "勤務地", "賞与", "福利厚生"];
  
  let scores = [];
  // Divide text into 1000-char blocks and score them based on indicators
  const blockSize = 1000;
  for (let i = 0; i < text.length; i += blockSize) {
    const block = text.substring(i, i + blockSize);
    let score = 0;
    indicators.forEach(ind => {
      if (block.includes(ind)) score++;
    });
    scores.push({ index: i, score });
  }
  
  scores.sort((a, b) => b.score - a.score);
  
  console.log("Top scoring blocks:", scores.slice(0, 3));
  
  let bestStart = scores[0].index;
  // Expand around the best block
  const startIdx = Math.max(0, bestStart - 2000);
  const resultText = text.substring(startIdx, startIdx + 8000);
  
  console.log("Extracted chunk length:", resultText.length);
  console.log("Includes '休暇'? ", resultText.includes("休暇"));
  console.log("Includes '給与'? ", resultText.includes("給与"));
  console.log("Includes '月給'? ", resultText.includes("月給"));
  console.log("Includes '勤務地'? ", resultText.includes("勤務地"));
  
  // Also, usually we want to keep the very top of the document for company name
  const topText = text.substring(0, 500);
  const combined = topText + "\n\n...[省略]...\n\n" + resultText;
  console.log("Combined length:", combined.length);
}

test();
