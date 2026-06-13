require('dotenv').config();
const key = process.env.GOOGLE_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

async function test() {
  console.log("Listing models...");
  const res = await fetch(url);
  const data = await res.json();
  console.log("Status:", res.status);
  
  if (data.models) {
    const modelNames = data.models.map(m => m.name);
    console.log("Available models:");
    console.log(modelNames.join('\n'));
  } else {
    console.log("Response:", JSON.stringify(data, null, 2));
  }
}

test();
