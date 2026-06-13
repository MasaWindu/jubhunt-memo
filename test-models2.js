require('dotenv').config();
const fs = require('fs');
const apiKey = process.env.GROQ_API_KEY;
const text = fs.readFileSync('test.txt', 'utf8').substring(0, 15000);

const systemPrompt = `
縺ゅ↑縺溘・譛芽・縺ｪ繝・・繧ｿ謚ｽ蜃ｺAI縺ｧ縺吶・
莉･荳九・繝・く繧ｹ繝医°繧画ｱゆｺｺ諠・ｱ繧呈歓蜃ｺ縺励∝ｿ・★JSON蠖｢蠑上〒蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲・

縲宣㍾隕√Ν繝ｼ繝ｫ縲・
- 菴呵ｨ医↑隱ｬ譏弱ｄMarkdown・・`\`\`json縺ｪ縺ｩ・峨・荳蛻・・蜉帙○縺壹∫ｴ皮ｲ九↑JSON譁・ｭ怜・縺ｮ縺ｿ繧定ｿ斐＠縺ｦ縺上□縺輔＞縲・
- 蜷・ヵ繧｣繝ｼ繝ｫ繝峨・蛟､縺瑚ｦ九▽縺九ｉ縺ｪ縺・ｴ蜷医・遨ｺ譁・ｭ・"" 繧定ｨｭ螳壹＠縺ｦ縺上□縺輔＞縲・

縲先歓蜃ｺ鬆・岼縺ｨ莉墓ｧ倥・
- companyName: 莨∵･ｭ蜷搾ｼ域ｪ蠑丈ｼ夂､ｾ縺ｪ縺ｩ縺ｮ豕穂ｺｺ譬ｼ蜷ｫ繧・・
- salary: 蛻昜ｻｻ邨ｦ縺ｮ驥鷹｡搾ｼ亥ｭｦ豁ｴ縲梧欠螳壹↑縺励榊渕貅悶りｦ九▽縺九ｉ縺ｪ縺・ｴ蜷医・荳闊ｬ逧・↑邨ｦ荳趣ｼ峨ょｿ・★縲御ｸ・・蜊倅ｽ阪・蜊願ｧ呈焚蟄励≠繧九＞縺ｯ蟆乗焚縲阪↓螟画鋤縺吶ｋ縺薙→縲ゑｼ井ｾ・ "譛育ｵｦ25荳・・" -> "25"縲・318,000蜀・ -> "31.8"・・
- holidayNote: 蜍滄寔隕・・↓險倩ｼ峨＆繧後※縺・ｋ縲御ｼ第律縲阪御ｼ第嚊縲阪↓髢｢縺吶ｋ蜈ｨ縺ｦ縺ｮ譁・ｫ繧・く繝ｼ繝ｯ繝ｼ繝峨ｒ縲∵ｼ上ｌ縺ｪ縺上◎縺ｮ縺ｾ縺ｾ謚ｽ蜃ｺ縺励※縺上□縺輔＞縲ゑｼ井ｾ具ｼ・蝨滓屆譌･縲∵律譖懈律縲∝嵜豌代・逾晄律縲∝､丞ｭ｣莨第嚊"・・
- holidayCalculationRationale: 蟷ｴ髢謎ｼ第律譌･謨ｰ縺ｮ險育ｮ怜ｼ上ｄ謗ｨ貂ｬ逅・罰繧定ｨ倩ｿｰ縺励※縺上□縺輔＞縲ゑｼ井ｾ・ "蝨滓律縺檎ｴ・04譌･縲∫･晄律縺檎ｴ・6譌･縺ｧ蜷郁ｨ・20譌･"・峨ゅ☆縺ｧ縺ｫ譏守｢ｺ縺ｪ譌･謨ｰ縺瑚ｨ倩ｼ峨＆繧後※縺・ｋ蝣ｴ蜷医・縲瑚ｨ倩ｼ峨≠繧翫・縺溘ａ險育ｮ嶺ｸ崎ｦ√阪→縺励※縺上□縺輔＞縲・
- annualHolidays: 蟷ｴ髢謎ｼ第律譌･謨ｰ縲・
  繝ｫ繝ｼ繝ｫ1: 繧ｦ繧ｧ繝悶し繧､繝医↓蜈ｷ菴鍋噪縺ｪ譌･謨ｰ・井ｾ・ 120譌･・峨′縲梧・險倥阪＆繧後※縺・ｋ蝣ｴ蜷医・縲√◎縺ｮ謨ｰ蟄励ｒ縺昴・縺ｾ縺ｾ蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲・
  繝ｫ繝ｼ繝ｫ2: 譌･謨ｰ縺梧・險倥＆繧後※縺・↑縺・ｴ蜷医・縲”olidayCalculationRationale縺ｧ邂怜・縺励◆讎らｮ玲律謨ｰ繧貞ｿ・★蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲・
  繝ｫ繝ｼ繝ｫ3: 縲千ｵｶ蟇ｾ縺ｫ螳医ｋ縺薙→縲大・蜉帙・縲悟濠隗呈焚蟄励・譁・ｭ怜・・井ｾ・ "125"・峨阪・縺ｿ縺ｫ縺励※縺上□縺輔＞縲ゅ梧律縲阪ｄ縲御ｸ肴・縲阪瑚ｨ育ｮ嶺ｸ崎・縲阪↑縺ｩ縺ｮ譁・ｭ励・險伜捷縺ｯ荳蛻・性繧√↑縺・〒縺上□縺輔＞縲ゅ←縺・＠縺ｦ繧よ焚蟄励′蜃ｺ縺帙↑縺・ｴ蜷医・縺ｿ "" 縺ｫ縺励※縺上□縺輔＞縲・
- jobType: 蜍滄寔閨ｷ遞ｮ繧・・繧ｸ繧ｷ繝ｧ繝ｳ蜷・
- workingHours: 蜍､蜍呎凾髢・(萓・ 9:00縲・8:00)
- location: 蜍､蜍吝慍縺ｨ縺ｪ繧矩・驕灘ｺ懃恁蜷阪り､・焚縺ゅｋ蝣ｴ蜷医・繧ｫ繝ｳ繝槫玄蛻・ｊ・井ｾ・ "譚ｱ莠ｬ驛ｽ, 螟ｧ髦ｪ蠎・・峨ょ・蝗ｽ霆｢蜍､繧・ｸ肴・縺ｪ蝣ｴ蜷医・ ""縲・
- transfer: 霆｢蜍､縺ｮ譛臥┌縲りｻ｢蜍､縺後≠繧句ｴ蜷医・ true縲√↑縺・ｴ蜷茨ｼ亥慍蝓滄剞螳壹↑縺ｩ・峨・ false縲ょ愛譁ｭ蝓ｺ貅悶′縺ｪ縺・ｴ蜷医・ false縲・
`;

async function testModel() {
    try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: 'llama-3.1-8b-instant',
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: `莉･荳九・繝・く繧ｹ繝医°繧雨SON繧呈歓蜃ｺ縺励※縺上□縺輔＞:\n\n${text}` }
              ],
              temperature: 0.1,
              response_format: { type: "json_object" }
            }),
        });
        const data = await groqRes.json();
        if (data.error) {
            console.error(data.error);
        } else {
            console.log(data.choices[0].message.content);
        }
    } catch(e) {
        console.error(e);
    }
}

testModel();
