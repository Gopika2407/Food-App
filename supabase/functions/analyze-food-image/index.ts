// Supabase Edge Function: analyze-food-image
// Keeps GEMINI_API_KEY strictly on the server side.
// Expects POST { imageBase64: string, mimeType: string }

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_CATEGORIES = [
  'Cooked Meals',
  'Bakery & Pastries',
  'Fruits & Vegetables',
  'Dairy & Beverages',
  'Dry Grains & Staples',
  'Packaged & Canned',
  'Event & Catering Surplus',
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({
          error: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.',
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const { imageBase64, mimeType } = await req.json();
    if (!imageBase64 || !mimeType) {
      return new Response(JSON.stringify({ error: 'imageBase64 and mimeType are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const prompt = `Identify the food in this image for a food donation listing.
Return ONLY valid JSON with these exact keys:
{
  "food_name": "short descriptive name",
  "category_name": "one of: ${ALLOWED_CATEGORIES.join(', ')}",
  "suggested_unit": "servings or kg or loaves or boxes",
  "possible_allergens": "common allergens if visually obvious (e.g. Dairy, Gluten, Nuts) or None obvious",
  "confidence": "high | medium | low"
}
IMPORTANT: Do NOT assess or claim food safety, freshness, or expiry date. Only identify what the food appears to be.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(JSON.stringify({ error: `Gemini API error: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiJson = await geminiRes.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const parsed = JSON.parse(rawText);

    return new Response(
      JSON.stringify({
        food_name: parsed.food_name ?? '',
        category_name: ALLOWED_CATEGORIES.includes(parsed.category_name)
          ? parsed.category_name
          : 'Cooked Meals',
        suggested_unit: parsed.suggested_unit ?? 'servings',
        possible_allergens: parsed.possible_allergens ?? '',
        confidence: parsed.confidence ?? 'medium',
        safety_notice:
          'AI suggestions only identify food type. The donor is solely responsible for verifying food safety, hygiene, allergens, and safe pickup deadline.',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message ?? 'Unexpected error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
