'use strict';
// A fake gateway for trying the whole online payment flow without real money.
// Only loaded when PAYMENT_PROVIDER=test AND ALLOW_TEST_GATEWAY=yes. Never turn it on for real customers.
const crypto = require('node:crypto');

const page = (order) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TEST payment</title>
<body style="font:16px system-ui;max-width:420px;margin:12vh auto;padding:0 20px">
<p style="background:#b00020;color:#fff;padding:10px;border-radius:6px;font-weight:600">TEST GATEWAY. No real money is taken. Development only.</p>
<h1>Pay ${Number(order.total)} JOD</h1><p>Order ${order.reference}</p>
<button id="p" style="padding:12px 18px;font-size:16px">Pay (test)</button> <button id="f" style="padding:12px 18px;font-size:16px">Fail (test)</button>
<script src="/pay/test.js"></script></body></html>`;

// Served as a file so the page needs no inline script (the site forbids it).
const script = `const q=new URLSearchParams(location.search);
for(const [id,result] of [['p','paid'],['f','failed']])document.getElementById(id).onclick=async()=>{
 const r=await fetch('/pay/test/complete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref:q.get('ref'),sig:q.get('sig'),result})});
 location.href='/?pay='+(r.ok?result:'failed')+'&ref='+q.get('ref')};`;

module.exports = {
  name: 'test',
  async createCheckout({ order, ctx }) {
    return { url: `/pay/test?ref=${order.reference}&sig=${ctx.hmac(`${order.reference}|${order.total}`)}` };
  },
  mount(app, ctx) {
    const validLink = async (ref, sig) => {
      const order = ctx.REFERENCE.test(String(ref)) ? await ctx.findOrder(ref) : null;
      return order && ctx.sameHex(String(sig || ''), ctx.hmac(`${order.reference}|${order.total}`)) ? order : null;
    };
    app.get('/pay/test.js', (_req, res) => res.type('application/javascript').send(script));
    app.get('/pay/test', async (req, res) => {
      try {
        const order = await validLink(String(req.query.ref || ''), req.query.sig);
        if (!order) return res.status(403).send('Invalid payment link');
        res.set('Cache-Control', 'no-store').type('html').send(page(order));
      } catch { res.status(502).send('Database unavailable'); }
    });
    app.post('/pay/test/complete', async (req, res) => {
      const { ref, sig, result } = req.body || {};
      try {
        const order = await validLink(String(ref || ''), sig);
        if (!order || !['paid', 'failed'].includes(result)) return res.status(403).json({ message: 'invalid_link' });
        const out = await ctx.settle({
          reference: order.reference, transactionRef: `test_${crypto.randomBytes(6).toString('hex')}`,
          status: result, amount: Number(order.total), reason: 'test_declined', payload: { test: true, result },
        });
        return res.status(out.code === 200 ? 200 : 502).json({ ok: out.code === 200 });
      } catch (error) {
        console.error('Test payment failed:', error.message);
        return res.status(502).json({ message: 'database_unavailable' });
      }
    });
  },
};
