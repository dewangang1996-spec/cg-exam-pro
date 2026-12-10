// Supabase Edge Function: Razorpay ऑर्डर बनाना
// Secrets चाहिए: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return json({ error: 'login required' }, 401);

    const { plan_id } = await req.json();
    const { data: plan } = await admin.from('pass_plans').select('*').eq('id', plan_id).eq('is_active', true).single();
    if (!plan) return json({ error: 'plan not found' }, 404);

    const keyId = Deno.env.get('RAZORPAY_KEY_ID')!;
    const secret = Deno.env.get('RAZORPAY_KEY_SECRET')!;
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(`${keyId}:${secret}`) },
      body: JSON.stringify({ amount: plan.price_rupees * 100, currency: 'INR', receipt: `cgx_${Date.now()}` }),
    });
    const order = await res.json();
    if (!res.ok) return json({ error: order?.error?.description || 'razorpay error' }, 400);

    await admin.from('payments').insert({
      user_id: user.id, plan_id: plan.id, amount_rupees: plan.price_rupees,
      razorpay_order_id: order.id, status: 'created',
    });
    return json({ order_id: order.id, amount: order.amount, key_id: keyId, plan_name: plan.name });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
