require('dotenv').config();
const fs = require('fs');
const apiKey = process.env.GROQ_API_KEY;
const text = fs.readFileSync('test.txt', 'utf8').substring(0, 15000);

const systemPrompt = `
縺ゅ↑縺溘・譛芽・縺ｪ繝・・繧ｿ謚ｽ蜃ｺAI縺ｧ縺吶・
莉･荳九・繝・く繧ｹ繝医°繧画ｱゆｺｺ諠・ｱ繧呈歓蜃ｺ縺励∝ｿ・★JSON蠖｢蠑上〒蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲・

縲宣㍾隕√Ν繝ｼ繝ｫ縲・
- 菴呵ｨ医↑隱ｬ譏弱ｄMarkdown・・`\`\`json縺ｪ縺ｩ・峨・荳蛻・・蜉帙○縺壹∫ｴ皮ｲ九↑JSON譁・ｭ怜・縺ｮ縺ｿ繧定ｿ斐＠縺ｦ縺上□縺輔＞縲・
- 蜃ｺ蜉帙☆繧句､縺ｮ蝙九・蠢・★謖・ｮ壹ヵ繧ｩ繝ｼ繝槭ャ繝医ｒ螳医ｊ縲∵枚蟄怜・・・tring・峨ｄ謨ｰ蛟､・・umber・峨↑縺ｩ繧呈ｷｷ蜷後＠縺ｪ縺・〒縺上□縺輔＞縲・

縲先歓蜃ｺ鬆・岼縺ｨ莉墓ｧ倥・
- companyName (String): 莨∵･ｭ蜷搾ｼ域ｪ蠑丈ｼ夂､ｾ縺ｪ縺ｩ縺ｮ豕穂ｺｺ譬ｼ蜷ｫ繧・・
- salary (String): 蛻昜ｻｻ邨ｦ縺ｮ驥鷹｡搾ｼ亥ｭｦ豁ｴ縲梧欠螳壹↑縺励榊渕貅悶りｦ九▽縺九ｉ縺ｪ縺・ｴ蜷医・荳闊ｬ逧・↑邨ｦ荳趣ｼ峨ょｿ・★縲御ｸ・・蜊倅ｽ阪・蜊願ｧ呈焚蟄励≠繧九＞縺ｯ蟆乗焚縲阪↓螟画鋤縺吶ｋ縺薙→縲ゑｼ井ｾ・ "譛育ｵｦ25荳・・" -> "25"縲・318,000蜀・ -> "31.8"・・
- holidayNote (String): 蜍滄寔隕・・↓險倩ｼ峨＆繧後※縺・ｋ縲御ｼ第律縲阪御ｼ第嚊縲阪↓髢｢縺吶ｋ蜈ｨ縺ｦ縺ｮ譁・ｫ繧・く繝ｼ繝ｯ繝ｼ繝峨ｒ縲∵ｼ上ｌ縺ｪ縺上◎縺ｮ縺ｾ縺ｾ謚ｽ蜃ｺ縺励※縺上□縺輔＞縲ゑｼ井ｾ具ｼ・蝨滓屆譌･縲∵律譖懈律縲∝嵜豌代・逾晄律縲∝､丞ｭ｣莨第嚊"・・
- holidayCalculationRationale (String): 蟷ｴ髢謎ｼ第律譌･謨ｰ縺ｮ險育ｮ怜ｼ上ｄ謗ｨ貂ｬ逅・罰繧呈ｮｵ髫守噪縺ｫ險倩ｿｰ縺励※縺上□縺輔＞縲・
- annualHolidays (String): 縲宣㍾隕√大ｹｴ髢謎ｼ第律譌･謨ｰ縲ょ・蜉帙・邨ｶ蟇ｾ縺ｫ縲悟濠隗呈焚蟄励・譁・ｭ怜・縺ｮ縺ｿ縲搾ｼ井ｾ・ "125"繧・120"縺ｪ縺ｩ・峨↓縺励※縺上□縺輔＞縲・
  繝ｫ繝ｼ繝ｫ1: 蜍滄寔隕・・↓蜈ｷ菴鍋噪縺ｪ譌･謨ｰ・井ｾ・ 120譌･・峨′縲梧・險倥阪＆繧後※縺・ｋ蝣ｴ蜷医・縲√◎縺ｮ謨ｰ蟄励ｒ縺昴・縺ｾ縺ｾ謚ｽ蜃ｺ縺励※縺上□縺輔＞縲・
  繝ｫ繝ｼ繝ｫ2: 譌･謨ｰ縺梧・險倥＆繧後※縺・↑縺・ｴ蜷医・縲”olidayCalculationRationale縺ｧ邂怜・縺励◆讎らｮ玲律謨ｰ繧貞ｿ・★蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲ゅ悟悄譌･(104譌･)・狗･晄律(16譌･)・・20譌･縲阪・繧医≧縺ｫ險育ｮ励＠縺ｾ縺吶・
  繝ｫ繝ｼ繝ｫ3: 縲千ｵｶ蟇ｾ縺ｫ螳医ｋ縺薙→縲大ｿ・★謨ｰ蟄励・縺ｿ蜃ｺ蜉帙＠縺ｦ縺上□縺輔＞縲ゅ梧律縲阪ｄ縲梧耳貂ｬ縲阪ｄ縲御ｸ肴・縲阪瑚ｨ育ｮ嶺ｸ崎・縲阪↑縺ｩ縺ｮ譁・ｭ励・險伜捷縺ｯ荳蛻・性繧√↑縺・〒縺上□縺輔＞縲ゅ←縺・＠縺ｦ繧よ耳隲也ｭ峨ｂ荳榊庄閭ｽ縺ｪ蝣ｴ蜷医・縺ｿ ""・育ｩｺ譁・ｭ暦ｼ峨↓縺励※縺上□縺輔＞縲・
- jobType (String): 蜍滄寔閨ｷ遞ｮ繧・・繧ｸ繧ｷ繝ｧ繝ｳ蜷・
- workingHours (String): 蜍､蜍呎凾髢・(萓・ 9:00縲・8:00)
- location (String): 蜍､蜍吝慍縺ｨ縺ｪ繧矩・驕灘ｺ懃恁蜷阪り､・焚縺ゅｋ蝣ｴ蜷医・繧ｫ繝ｳ繝槫玄蛻・ｊ・井ｾ・ "譚ｱ莠ｬ驛ｽ, 螟ｧ髦ｪ蠎・・峨ょ・蝗ｽ霆｢蜍､繧・ｸ肴・縺ｪ蝣ｴ蜷医・ ""縲・
- transfer (Boolean): 霆｢蜍､縺ｮ譛臥┌縲りｻ｢蜍､縺後≠繧句ｴ蜷医・ true縲√↑縺・ｴ蜷茨ｼ亥慍蝓滄剞螳壹↑縺ｩ・峨・ false縲ょ愛譁ｭ蝓ｺ貅悶′縺ｪ縺・ｴ蜷医・ false縲・
`;

fetch('https://api.groq.com/openai/v1/chat/completions', {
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
        temperature: 0.0,
        response_format: { type: "json_object" }
    }),
}).then(r => r.json()).then(d => {
    fs.writeFileSync('out.json', d.choices[0].message.content, 'utf8');
}).catch(console.error);
