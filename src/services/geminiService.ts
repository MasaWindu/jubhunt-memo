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
    const response = await fetch(SUPABASE_FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url, educationLevel }),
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
