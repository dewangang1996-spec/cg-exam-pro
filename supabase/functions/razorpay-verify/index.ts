// Supabase Edge Function: भुगतान सत्यापित करके पास अपने-आप चालू करना
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return json({ error: 'login required' }, 401);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    const expected = await hmacHex(Deno.env.get('RAZORPAY_KEY_SECRET')!, `${razorpay_order_id}|${razorpay_payment_id}`);
    if (expected !== razorpay_signature) return json({ error: 'invalid signature' }, 400);

    const { data: pay } = await admin.from('payments').select('*, pass_plans(duration_days)')
      .eq('razorpay_order_id', razorpay_order_id).eq('user_id', user.id).single();
    if (!pay) return json({ error: 'order not found' }, 404);
    if (pay.status === 'paid') return json({ ok: true });

    await admin.from('payments').update({ status: 'paid', razorpay_payment_id }).eq('id', pay.id);

    const { data: m } = await admin.from('members').select('pass_until').eq('id', user.id).single();
    const base = m?.pass_until && new Date(m.pass_until) > new Date() ? new Date(m.pass_until) : new Date();
    base.setDate(base.getDate() + (pay.pass_plans?.duration_days || 30));
    await admin.from('members').update({ pass_until: base.toISOString() }).eq('id', user.id);

    return json({ ok: true, pass_until: base.toISOString() });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}
