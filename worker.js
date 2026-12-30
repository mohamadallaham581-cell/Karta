export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,X-Admin-Pin'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const json = (d, s = 200) =>
      new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json', ...cors } });

    const orders = (await env.ORDERS_KV.get('orders', 'json')) || [];

    if (url.pathname === '/api/orders' && request.method === 'POST') {
      const b = await request.json();
      const order = {
        id: Date.now(),
        customer: String(b.customer || 'زبون').trim(),
        total: Number(b.total || 0),
        note: String(b.note || '').trim(),
        status: 'pending'
      };
      orders.unshift(order);
      await env.ORDERS_KV.put('orders', JSON.stringify(orders));
      return json({ ok: true, order }, 201);
    }

    if (url.pathname === '/api/orders') {
      if (request.headers.get('X-Admin-Pin') !== '2007') return json({ error: 'Unauthorized' }, 401);
      if (request.method === 'GET') return json({ orders });
      if (request.method === 'DELETE') {
        const id = Number(url.searchParams.get('id'));
        const next = orders.filter(o => o.id !== id);
        await env.ORDERS_KV.put('orders', JSON.stringify(next));
        return json({ ok: true });
      }
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  }
};
