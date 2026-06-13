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
    const { url, html: clientHtml, educationLevel } = await req.json()
    
    if (!url && !clientHtml) {
      return new Response(JSON.stringify({ error: 'No URL or HTML provided' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    let html = clientHtml;
    if (!html) {
      console.log(`Fetching URL from server: ${url}`);
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3'
        }
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error("サイトの読み込みに失敗しました (HTTP 403)。直接ページを開いて内容を確認するか、時間を置いて再度お試しください。");
        }
        throw new Error(`Failed to fetch URL: HTTP ${response.status}`);
      }
      html = await response.text();
    } else {
      console.log(`Using client-provided HTML for: ${url}`);
    }

    // 2. Clean HTML to get raw text
    // Fast one-pass removal of noisy tags to avoid backtracking/timeouts
    let text = html.replace(/<(script|style|nav|footer|header|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, '\n');
    
    // Remove all remaining HTML tags
    text = text.replace(/<[^>]+>/g, '\n');
    // Decode HTML entities
    text = text.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    // Collapse multiple spaces
    text = text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n/g, '\n\n');

    // 2.5 Anchor-based Selection (Lightweight 3,000 chars)
    const anchors = ['募集要項', '給与', '初任給', '職種', '待遇', '福利厚生', '勤務時間', '休日'];
    let bestIndex = -1;
    for (const anchor of anchors) {
      const idx = text.indexOf(anchor);
      if (idx !== -1 && (bestIndex === -1 || idx < bestIndex)) {
        bestIndex = idx;
      }
    }
    
    const MAX_LENGTH = 800;
    let finalContent = "";
    if (bestIndex === -1) {
      finalContent = text.substring(0, MAX_LENGTH);
    } else {
      const start = Math.max(0, bestIndex - 50);
      finalContent = text.substring(start, start + MAX_LENGTH);
    }

    // 3. Send to Groq AI (Ultra-concise Prompt)
    const apiKey = Deno.env.get('GROQ_API_KEY') || '';
    if (!apiKey) throw new Error("GROQ_API_KEY is not set");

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
- salary (String): 初任給の金額（学歴「${targetEdu}」基準。見つからない場合は一般的な給与）。必ず「万円単位の半角数字」に変換すること。（例: "月給25万円" -> "25"、"318,000円" -> "31.8"）
- holidayNote (String): 募集要項に記載されている「休日」「休暇」に関する全ての文章やキーワードを、漏れなくそのまま抽出してください。（例："土曜日、日曜日、国民の祝日、夏季休暇"）。
- annualHolidays (String): 【重要】年間休日日数。出力は絶対に「半角数字の文字列のみ」（例: "125"など）にしてください。
  ルール1: 募集要項に具体的な日数（例: 120日）が「明記」されている場合は、その数字をそのまま抽出してください。
  ルール2: 日数が明記されていない場合は、holidayCalculationRationaleで算出した概算日数を必ず出力してください。「土日(104日)＋祝日(16日)＝120日」のように計算します。「土曜日・日曜日」と書かれている場合も「完全週休2日（104日）」として扱ってください。
  ルール3: 【絶対に守ること】必ず数字のみ出力してください。「日」や「推測」などの文字・記号は一切含めないでください。
- jobType (String): 募集職種やポジション名
- workingHours (String): 勤務時間 (例: 9:00〜18:00)
- location (String): 勤務地となる都道府県名。複数ある場合はカンマ区切り（例: "東京都, 大阪府"）。全国転勤や不明な場合は ""。
- transfer (Boolean): 転勤の有無。転勤がある場合は true、ない場合（地域限定など）は false。判断基準がない場合は false。

期待されるJSONレスポンス例:
{
  "companyName": "株式会社テスト",
  "salary": "31.8",
  "holidayNote": "土曜日、日曜日、国民の祝日、労働祭、年末年始、会社創立記念日",
  "holidayCalculationRationale": "土日(104日)＋祝日(16日)＋労働祭(1日)＋年末年始(5日)＋会社創立記念日(1日)=127日。",
  "annualHolidays": "127",
  "jobType": "システムエンジニア",
  "workingHours": "9:30〜18:30",
  "location": "東京都, 神奈川県",
  "transfer": true
}
`;

    console.log(`Calling Groq API... (Prompt: ${systemPrompt.length} chars, Content: ${finalContent.length} chars)`);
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
          { role: 'user', content: `ユーザーの学歴: ${targetEdu}\n\n以下のテキストからJSONを抽出してください:\n\n${finalContent}` }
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
