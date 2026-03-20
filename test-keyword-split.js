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
  
  const keywords = ["募集要項", "待遇", "給与", "初任給", "募集要項"];
  let bestIndex = -1;
  let foundKeyword = "";
  
  for (const kw of keywords) {
    const idx = text.indexOf(kw);
    if (idx !== -1) {
      bestIndex = idx;
      foundKeyword = kw;
      break;
    }
  }

  console.log("Best Keyword found:", foundKeyword, "at index", bestIndex);
  
  let resultText = "";
  if (bestIndex !== -1) {
    // Take from slightly before the keyword up to 8000 chars max
    const startIdx = Math.max(0, bestIndex - 1000);
    resultText = text.substring(startIdx, startIdx + 8000);
  } else {
    resultText = text.substring(0, 8000);
  }
  
  console.log("Extracted chunk length:", resultText.length);
  console.log("Includes '休暇'? ", resultText.includes("休暇"));
  console.log("Includes '給与'? ", resultText.includes("給与"));
  console.log("Includes '月給'? ", resultText.includes("月給"));
  console.log("Includes '勤務地'? ", resultText.includes("勤務地"));
}

test();
