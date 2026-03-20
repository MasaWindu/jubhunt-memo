
const urlRegex = /(https?:\/\/[^\s]+)/g;

const testCases = [
  "https://www.google.com",
  "Check this out: https://www.google.com",
  "求人情報はこちらです！ https://towa-gr.co.jp/recruit/ よろしくお願いします。",
  "Multiple URLs: https://a.com and https://b.com",
  "URL with params: https://example.com/page?id=123&name=test",
  "Pasted message\nhttps://example.com/job/1\nSent from my iPhone"
];

testCases.forEach((tc, i) => {
  const match = tc.match(urlRegex);
  const result = match ? match[0] : "NULL";
  console.log(`Test Case ${i + 1}: [${tc.replace(/\n/g, '\\n')}]`);
  console.log(`Extracted: [${result}]\n`);
});
