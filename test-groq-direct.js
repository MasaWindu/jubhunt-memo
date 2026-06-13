require('dotenv').config();
const text = require('fs').readFileSync('test.txt', 'utf8');
const apiKey = process.env.GROQ_API_KEY_DIRECT;

const targetEdu = '謖・ｮ壹↑縺・;
const systemPrompt = `
縺ゅ↑縺溘・繧・━遘縺ｪ繝・・繧ｿ謚ｽ蜃ｺ繧｢繧ｷ繧ｹ繧ｿ繝ｳ繝医〒縺吶・
謠蝉ｾ帙＆繧後◆繧ｦ繧ｧ繝悶し繧､繝医・逕溘・繝・く繧ｹ繝医°繧峨∽ｻ･荳九・諠・ｱ繧呈歓蜃ｺ縺励∝ｿ・★謖・ｮ壹＆繧後◆JSON繝輔か繝ｼ繝槭ャ繝医・縺ｿ繧貞・蜉帙＠縺ｦ縺上□縺輔＞縲・
菴呵ｨ医↑繝・く繧ｹ繝茨ｼ医・繝ｼ繧ｯ繝繧ｦ繝ｳ縺ｮ繝舌ャ繧ｯ繧ｯ繧ｩ繝ｼ繝・\`\`\`json 縺ｪ縺ｩ・峨ｒ蜷ｫ繧√★縲∫ｴ皮ｲ九↑JSON譁・ｭ怜・縺縺代ｒ霑斐＠縺ｦ縺上□縺輔＞縲・

謚ｽ蜃ｺ鬆・岼:
- companyName: 莨∵･ｭ蜷・(譬ｪ蠑丈ｼ夂､ｾ縺ｪ縺ｩ縺ｮ豕穂ｺｺ譬ｼ繧ょ性繧√ｋ縺薙→)
- salary: 邨ｦ荳弱ゅΘ繝ｼ繧ｶ繝ｼ縺ｮ蟄ｦ豁ｴ・・{targetEdu}・峨↓蟇ｾ蠢懊☆繧句・莉ｻ邨ｦ繧呈爾縺励※縺上□縺輔＞縲りｦ九▽縺九ｉ縺ｪ縺代ｌ縺ｰ荳闊ｬ逧・↑邨ｦ荳弱ｒ謚ｽ蜃ｺ縺励∪縺吶る≡鬘阪・蠢・★縲御ｸ・・蜊倅ｽ阪・蜊願ｧ呈焚蟄励≠繧九＞縺ｯ蟆乗焚・井ｾ・ 25 縺ｾ縺溘・ 31.8・峨阪↓螟画鋤縺励※縺上□縺輔＞縲ゆｾ九∴縺ｰ縲梧怦邨ｦ318,000蜀・阪・蝣ｴ蜷医・縲・1.8縲阪→縺励√梧怦邨ｦ25荳・・縲阪・蝣ｴ蜷医・縲・5縲阪→縺励∪縺吶・
- holidayNote: 蜍滄寔隕・・↓險倩ｼ峨＆繧後※縺・ｋ縲御ｼ第律縲阪御ｼ第嚊縲阪↓髢｢縺吶ｋ隧ｳ邏ｰ縺ｪ譁・ｫ繧・く繝ｼ繝ｯ繝ｼ繝峨ｒ縲∵ｼ上ｌ縺ｪ縺上◎縺ｮ縺ｾ縺ｾ謚ｽ蜃ｺ縺励※縺上□縺輔＞・井ｾ具ｼ・蝨滓屆譌･縲∵律譖懈律縲∝嵜豌代・逾晄律縲∝感蜒咲･ｭ縲∝ｹｴ譛ｫ蟷ｴ蟋九∽ｼ夂､ｾ蜑ｵ遶玖ｨ伜ｿｵ譌･"・峨ら音縺ｫ險倩ｼ峨′縺ｪ縺・ｴ蜷医・遨ｺ譁・ｭ励↓縺励※縺上□縺輔＞縲りｨ育ｮ励・蜚ｯ荳縺ｮ譬ｹ諡縺ｨ縺ｪ繧九ユ繧ｭ繧ｹ繝医↑縺ｮ縺ｧ蠢・★縺薙％縺ｫ蜈ｨ縺ｦ蜷ｫ繧√※縺上□縺輔＞縲・
- holidayCalculationRationale: annualHolidays繧定ｨ育ｮ励☆繧九◆繧√・縺ゅ↑縺溘・諤晁・・繝ｭ繧ｻ繧ｹ繧定ｨ倩ｿｰ縺励※縺上□縺輔＞縲ゅ悟悄譌･(邏・04譌･)・狗･晄律(邏・6譌･)・句ｹｴ譛ｫ蟷ｴ蟋・邏・譌･)・・25譌･縲阪・繧医≧縺ｫ縲”olidayNote繧貞・縺ｫ縺ｩ縺・耳貂ｬ縺励◆縺九ｒ蠢・★譖ｸ縺阪∪縺吶よ・險倥＆繧後※縺・ｋ縺溘ａ險育ｮ嶺ｸ崎ｦ√↑蝣ｴ蜷医・縲梧・險倥＆繧後※縺・ｋ縺溘ａ險育ｮ嶺ｸ崎ｦ√阪→縺励※縺上□縺輔＞縲よュ蝣ｱ縺後↑縺・ｴ蜷医・遨ｺ譁・ｭ励→縺励※縺上□縺輔＞縲・
- annualHolidays: 蟷ｴ髢謎ｼ第律譌･謨ｰ縲ゅえ繧ｧ繝悶し繧､繝医↓譌･謨ｰ縺悟・菴鍋噪縺ｪ謨ｰ蟄暦ｼ・20譌･縺ｪ縺ｩ・峨〒蜈ｬ髢九＆繧後※縺・ｋ蝣ｴ蜷医・縺昴・謨ｰ蟄励・縺ｿ繧呈歓蜃ｺ縺励※縺上□縺輔＞縲よ焚蟄励′譏手ｨ倥＆繧後※縺・↑縺・ｴ蜷医∝ｿ・★holidayCalculationRationale縺ｧ邂怜・縺励◆讎らｮ励・蟷ｴ髢謎ｼ第律謨ｰ・井ｾ・ "125"繧・104"縺ｪ縺ｩ・峨ｒ荳縺､縺縺大・蜉帙＠縺ｦ縺上□縺輔＞縲よ焔縺後°繧翫′蜈ｨ縺上↑縺乗耳隲紋ｸ榊庄閭ｽ縺ｪ蝣ｴ蜷医・縺ｿ遨ｺ譁・ｭ励↓縺励※縺上□縺輔＞縲・
- jobType: 蜍滄寔閨ｷ遞ｮ繧・・繧ｸ繧ｷ繝ｧ繝ｳ蜷・
- workingHours: 蜍､蜍呎凾髢・(萓・ 9:00縲・8:00)
- location: 蜍､蜍吝慍縺ｨ縺ｪ繧九碁・驕灘ｺ懃恁蜷阪阪ｒ謚ｽ蜃ｺ縺励※縺上□縺輔＞縲り､・焚縺ゅｋ蝣ｴ蜷医・繧ｫ繝ｳ繝槫玄蛻・ｊ縺ｧ蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞・井ｾ・ "譚ｱ莠ｬ驛ｽ, 螟ｧ髦ｪ蠎・ 遖丞ｲ｡逵・・峨ょ・蝗ｽ霆｢蜍､繧・ｸ肴・縺ｪ蝣ｴ蜷医・遨ｺ譁・ｭ励↓縺励※縺上□縺輔＞縲・
- transfer: 霆｢蜍､縺ｮ譛臥┌縲りｻ｢蜍､縺後≠繧句ｴ蜷医・ true縲∬ｻ｢蜍､縺後↑縺・ｼ亥慍蝓滄剞螳壹↑縺ｩ・牙ｴ蜷医・ false 繧定ｨｭ螳壹＠縺ｦ縺上□縺輔＞縲ょ愛譁ｭ蝓ｺ貅悶′縺ｪ縺・ｴ蜷医・ false 縺ｫ縺励※縺上□縺輔＞縲・

諠・ｱ縺瑚ｦ九▽縺九ｉ縺ｪ縺・・岼縺ｯ遨ｺ譁・ｭ・"" 縺ｾ縺溘・謖・ｮ壹・繝・ヵ繧ｩ繝ｫ繝亥､繧定ｨｭ螳壹＠縺ｦ縺上□縺輔＞縲・

譛溷ｾ・＆繧後ｋJSON繝ｬ繧ｹ繝昴Φ繧ｹ萓・
{
  "companyName": "譬ｪ蠑丈ｼ夂､ｾ繝・せ繝・,
  "salary": "31.8",
  "holidayNote": "蝨滓屆譌･縲∵律譖懈律縲∝嵜豌代・逾晄律縲∝感蜒咲･ｭ縲∝ｹｴ譛ｫ蟷ｴ蟋九∽ｼ夂､ｾ蜑ｵ遶玖ｨ伜ｿｵ譌･",
  "holidayCalculationRationale": "蝨滓律縺悟ｹｴ髢鍋ｴ・04譌･縲∝嵜豌代・逾晄律縺檎ｴ・6譌･縲∝感蜒咲･ｭ1譌･縲∝ｹｴ譛ｫ蟷ｴ蟋九′邏・譌･縲∽ｼ夂､ｾ蜑ｵ遶玖ｨ伜ｿｵ譌･縺・譌･縺ゅｋ縺溘ａ縲∝粋險医〒邏・27譌･縺ｨ縺ｪ繧区耳貂ｬ縲・,
  "annualHolidays": "127",
  "jobType": "繧ｷ繧ｹ繝・Β繧ｨ繝ｳ繧ｸ繝九い",
  "workingHours": "9:30縲・8:30",
  "location": "譚ｱ莠ｬ驛ｽ, 逾槫･亥ｷ晉恁",
  "transfer": true
}
`;

const truncatedText = text.substring(0, 15000); 

async function run() {
    try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: `繝ｦ繝ｼ繧ｶ繝ｼ縺ｮ蟄ｦ豁ｴ: ${targetEdu}\n\n莉･荳九・繝・く繧ｹ繝医°繧雨SON繧呈歓蜃ｺ縺励※縺上□縺輔＞:\n\n${truncatedText}` }
              ],
              temperature: 0.1,
              response_format: { type: "json_object" }
            }),
          });
          
          if (!groqRes.ok) {
            const errBody = await groqRes.text();
            console.error(`Groq API Error: HTTP ${groqRes.status}`, errBody);
          } else {
              const data = await groqRes.json();
              console.log(data.choices[0].message.content);
          }
    } catch(e) {
        console.error(e);
    }
}
run();
