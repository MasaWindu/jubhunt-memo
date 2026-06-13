// Remove any local settings store dependency for API keys
const SUPABASE_FUNCTION_URL = process.env.EXPO_PUBLIC_SUPABASE_FUNCTION_URL;

export interface ExtractedCompanyData {
  companyName: string;
  salary: string;
  annualHolidays: string;
  holidayNote?: string;
  jobType: string;
  workingHours: string;
  location?: string;
  transfer?: boolean;
  recruitUrl?: string;
  freeMemo?: string;
}

export const extractJobDetailsFromUrl = async (url: string, educationLevel?: string): Promise<ExtractedCompanyData> => {
  if (!SUPABASE_FUNCTION_URL) {
    console.error('Missing EXPO_PUBLIC_SUPABASE_FUNCTION_URL in environment');
    throw new Error('SERVER_URL_MISSING');
  }

  try {
    let html: string | null = null;
    try {
      console.log('Attempting client-side fetch to bypass IP blocks...');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
      
      const htmlRes = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1',
        }
      });
      clearTimeout(timeoutId);
      
      if (htmlRes.ok) {
        html = await htmlRes.text();
        console.log(`Client-side fetch successful (${html.length} chars)`);
      } else {
        console.warn(`Client-side fetch returned ${htmlRes.status}, falling back to server-side`);
      }
    } catch (error) {
      console.warn('Client-side fetch failed or timed out:', error);
    }

    const response = await fetch(SUPABASE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url, html, educationLevel }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Supabase Edge Function Error:', errorData);
      throw new Error(`Proxy Request failed with status ${response.status}`);
    }

    const data = await response.json() as ExtractedCompanyData;
    data.recruitUrl = url;
    return data;

  } catch (error) {
    console.error('Error calling Proxy Server:', error);
    throw error;
  }
};
