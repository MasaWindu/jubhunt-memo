import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

// Define CORS headers to allow requests from your Expo app
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { url, educationLevel } = await req.json()
    
    if (!url) {
      return new Response(JSON.stringify({ error: 'No URL provided' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    console.log(`Fetching URL: ${url}`);
    
    // 1. Fetch HTML from URL
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: HTTP ${response.status}`);
    }

    const html = await response.text();

    // 2. Clean HTML to get raw text
    // Remove scripts and styles
    let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '\n');
    text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '\n');
    // Remove all HTML tags
    text = text.replace(/<[^>]+>/g, '\n');
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    // Collapse multiple newlines/spaces
    text = text.replace(/\n\s*\n/g, '\n').replace(/[ \t]+/g, ' ');

    // 3. Send to Groq AI for extraction
    const apiKey = Deno.env.get('GROQ_API_KEY') || '';
    if (!apiKey) {
      console.error("Missing GROQ_API_KEY environment variable");
      throw new Error("サーバーの設定エラー: GROQ_API_KEYが設定されていません");
    }

    const eduMap: Record<string, string> = {
      'highschool': '高卒',
      'kosen': '高専卒',
      'juniorCollege': '短大卒',
      'vocational': '専門卒',
      'bachelor': '大卒',
      'master': '院了(修士)',
      'doctor': '博士'
    };
    const targetEdu = educationLevel ? eduMap[educationLevel] : '指定なし';

    const systemPrompt = `
あなたは有能なデータ抽出AIです。
以下のテキストから求人情報を抽出し、必ずJSON形式で出力してください。

【重要ルール】
- 余計な説明やMarkdown（\`\`\`jsonなど）は一切出力せず、純粋なJSON文字列のみを返してください。
- 出力する値の型は必ず指定フォーマットを守り、文字列（String）や数値（Number）などを混同しないでください。

【抽出項目と仕様】
- companyName (String): 企業名（株式会社などの法人格含む）
- salary (String): 初任給の金額（学歴「${targetEdu}」基準。見つからない場合は一般的な給与）。必ず「万円単位の半角数字あるいは小数」に変換すること。（例: "月給25万円" -> "25"、"318,000円" -> "31.8"）
- holidayNote (String): 募集要項に記載されている「休日」「休暇」に関する全ての文章やキーワードを、漏れなくそのまま抽出してください。（例："土曜日、日曜日、国民の祝日、夏季休暇"）。※もし日数が明記されておらず、推論で年間休日日数を出した場合は、この抽出内容の末尾に「（推論）」と必ず追記すること。（例: "完全週休二日制、祝日（推論）"）
- holidayCalculationRationale (String): 年間休日日数の計算式や推測理由を段階的に記述してください。
- annualHolidays (String): 【重要】年間休日日数。出力は絶対に「半角数字の文字列のみ」（例: "125"や"120"など）にしてください。
  ルール1: 募集要項に具体的な日数（例: 120日）が「明記」されている場合は、その数字をそのまま抽出してください。
  ルール2: 日数が明記されていない場合は、holidayCalculationRationaleで算出した概算日数を必ず出力してください。「土日(104日)＋祝日(16日)＝120日」のように計算します。
  ルール3: 【絶対に守ること】必ず数字のみ出力してください。「日」や「推測」や「不明」「計算不能」などの文字・記号は一切含めないでください。どうしても推論等も不可能な場合のみ ""（空文字）にしてください。
- jobType (String): 募集職種やポジション名
- workingHours (String): 勤務時間 (例: 9:00〜18:00)
- location (String): 勤務地となる都道府県名。複数ある場合はカンマ区切り（例: "東京都, 大阪府"）。全国転勤や不明な場合は ""。
- transfer (Boolean): 転勤の有無。転勤がある場合は true、ない場合（地域限定など）は false。判断基準がない場合は false。

期待されるJSONレスポンス例:
{
  "companyName": "株式会社テスト",
  "salary": "31.8",
  "holidayNote": "土曜日、日曜日、国民の祝日、労働祭、年末年始、会社創立記念日",
  "holidayCalculationRationale": "土日(104日)＋祝日(16日)＋労働祭(1日)＋年末年始(5日)＋会社創立記念日(1日)で約127日となる。",
  "annualHolidays": "127",
  "jobType": "システムエンジニア",
  "workingHours": "9:30〜18:30",
  "location": "東京都, 神奈川県",
  "transfer": true
}
`;

    console.log("Calling Groq API...");
    // Limit text length to avoid token limits (llama-3 generally takes 8k tokens)
    const truncatedText = text.substring(0, 15000); 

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
          { role: 'user', content: `ユーザーの学歴: ${targetEdu}\n\n以下のテキストからJSONを抽出してください:\n\n${truncatedText}` }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      }),
    });

    if (!groqRes.ok) {
      const errBody = await groqRes.text();
      console.error(`Groq API Error: HTTP ${groqRes.status}`, errBody);
      throw new Error("AIサーバーでの処理に失敗しました。");
    }

    const groqData = await groqRes.json();
    const content = groqData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("AIから正しいデータが返されませんでした。");
    }

    const cleanedJsonText = content.replace(/```json/gi, '').replace(/```/g, '').trim();

    return new Response(cleanedJsonText, {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error: any) {
    console.error('Function error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
