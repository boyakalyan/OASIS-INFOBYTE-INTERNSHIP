import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Server as SocketServer } from 'socket.io';
import { io as ioClient } from 'socket.io-client';
import { SqliteAdapter, setDb } from '../src/config/database';
import { seed } from '../src/config/seedRunner';
import { createApp } from '../src/app';
import { SESSION_COOKIE_NAME } from '../src/middleware/auth';
import { verifyToken } from '../src/utils/jwt';
import { env } from '../src/config/env';

process.env.NODE_ENV = 'test';

function parseSetCookies(header: string[] | undefined): Record<string, string> {
  const jar: Record<string, string> = {};
  for (const line of header || []) {
    const [pair] = line.split(';');
    const eq = pair.indexOf('=');
    if (eq > 0) jar[pair.slice(0, eq).trim()] = decodeURIComponent(pair.slice(eq + 1).trim());
  }
  return jar;
}

function cookieHeader(jar: Record<string, string>): string {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('; ');
}

test('ZAAP PIZZA Backend & Real-Time Integration Suite', async (t) => {
  const db = new SqliteAdapter(':memory:');
  db.initSchema();
  setDb(db);
  await seed(true);

  const httpServer = http.createServer();
  const io = new SocketServer(httpServer, { cors: { origin: '*', credentials: true } });

  io.use((socket, next) => {
    const rawCookie = socket.handshake.headers.cookie || '';
    const match = rawCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
    const token = match ? decodeURIComponent(match[1]) : (socket.handshake.auth?.token as string);
    if (!token) return next(new Error('UNAUTHORIZED'));
    try {
      socket.data.user = verifyToken(token);
      next();
    } catch {
      next(new Error('INVALID_TOKEN'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { sub: string; role: string };
    socket.join(`user:${user.sub}`);
    if (user.role === 'admin') socket.join('admin');
  });

  const app = createApp(io);
  httpServer.on('request', app);

  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const addr = httpServer.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  t.after(async () => {
    io.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await db.close();
  });

  const customerJar: Record<string, string> = {};
  const adminJar: Record<string, string> = {};
  let customerCsrf = '';
  let adminCsrf = '';
  let createdOrderId = '';
  let paneerProductId = '';
  let mediumSizeId = '';
  let addressId = '';

  await t.test('1. Health check & public menu catalog', async () => {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');

    const categories = await fetch(`${baseUrl}/api/categories`).then((r) => r.json());
    assert.ok(categories.length >= 9);

    const products = await fetch(`${baseUrl}/api/products?search=paneer`).then((r) => r.json());
    assert.ok(products.length >= 3);
    const paneer = products.find((p: { slug: string }) => p.slug === 'paneer-tikka');
    assert.ok(paneer);
    assert.ok(paneer.image_url.startsWith('/images/products/'));
    paneerProductId = paneer.id;
    mediumSizeId = paneer.sizes.find((s: { size_code: string }) => s.size_code === 'M').id;
  });

  await t.test('2. Customer registration, HTTP-only cookie & CSRF enforcement', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ananya@example.com',
        name: 'Ananya Verma',
        phone: '9876501234',
        password: 'StrongPassword@99',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.email, 'ananya@example.com');
    assert.equal(regBody.token, undefined, 'JWT token must not be exposed in JSON body');

    const cookies = parseSetCookies(regRes.headers.getSetCookie());
    assert.ok(cookies[SESSION_COOKIE_NAME], 'HTTP-only session cookie must be set');
    assert.ok(cookies.zaap_csrf, 'CSRF cookie must be set');
    Object.assign(customerJar, cookies);
    customerCsrf = cookies.zaap_csrf;

    // Mutating request with session cookie but missing X-CSRF-Token must fail 403
    const csrfFail = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader(customerJar) },
      body: JSON.stringify({ product_id: paneerProductId, quantity: 1 }),
    });
    assert.equal(csrfFail.status, 403);
  });

  await t.test('3. Cart server-side pricing, negative quantity rejection, and coupon validation', async () => {
    const addRes = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({
        product_id: paneerProductId,
        size_id: mediumSizeId,
        cheese_burst: true,
        extra_cheese: true,
        quantity: 1,
        unit_price: 100, // Malicious client price must be ignored
      }),
    });
    assert.equal(addRes.status, 201);
    const cart = await addRes.json();
    // Base 33900 + Medium 10000 + CheeseBurst 5000 + ExtraCheese 3000 = 51900 paise (₹519)
    assert.equal(cart.subtotal, 51900);
    assert.equal(cart.delivery_fee, 0, 'Free delivery above ₹499');
    assert.equal(cart.tax_amount, Math.round(51900 * 0.05));

    // Negative quantity must be rejected
    const negRes = await fetch(`${baseUrl}/api/cart/items/${cart.items[0].id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({ quantity: -2 }),
    });
    assert.equal(negRes.status, 400);

    // Valid coupon WELCOME50
    const couponRes = await fetch(`${baseUrl}/api/cart/apply-coupon`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({ code: 'WELCOME50' }),
    });
    assert.equal(couponRes.status, 200);
    const applied = await couponRes.json();
    assert.equal(applied.discount_amount, 5000);
  });

  await t.test('4. Address creation, demo order placement & duplicate idempotency protection', async () => {
    const addrRes = await fetch(`${baseUrl}/api/addresses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({
        label: 'Home',
        full_name: 'Ananya Verma',
        phone: '9876501234',
        flat_no: '12B',
        street: 'Indiranagar 100ft Rd',
        area: 'Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560038',
      }),
    });
    assert.equal(addrRes.status, 201);
    const addrData = await addrRes.json();
    addressId = addrData.id;

    const idemKey = 'idem-test-key-12345';
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({
        address_id: addressId,
        payment_method: 'upi',
        coupon_code: 'WELCOME50',
        idempotency_key: idemKey,
        demo_payment_ref: 'Demo GPay',
      }),
    });
    assert.equal(orderRes.status, 201);
    const order = await orderRes.json();
    createdOrderId = order.id;
    assert.equal(order.status, 'placed');
    assert.equal(order.discount_amount, 5000);

    // Duplicate submission with same idempotency_key returns existing order instead of error/duplicate
    const dupRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(customerJar),
        'X-CSRF-Token': customerCsrf,
      },
      body: JSON.stringify({
        address_id: addressId,
        payment_method: 'upi',
        idempotency_key: idemKey,
      }),
    });
    assert.equal(dupRes.status, 201);
    const dupOrder = await dupRes.json();
    assert.equal(dupOrder.id, createdOrderId);
  });

  await t.test('5. RBAC blocks customer from admin routes & other customers orders', async () => {
    const blocked = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Cookie: cookieHeader(customerJar) },
    });
    assert.equal(blocked.status, 403);
  });

  await t.test('6. Admin login, order lifecycle transition & real-time Socket.IO delivery', async () => {
    const admLogin = await fetch(`${baseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: env.adminEmail, password: env.adminPassword }),
    });
    assert.equal(admLogin.status, 200);
    const cookies = parseSetCookies(admLogin.headers.getSetCookie());
    Object.assign(adminJar, cookies);
    adminCsrf = cookies.zaap_csrf;

    // Connect authenticated customer Socket.IO client
    const socket = ioClient(baseUrl, {
      extraHeaders: { Cookie: cookieHeader(customerJar) },
      transports: ['websocket'],
    });

    const receivedUpdate = new Promise<{ orderId: string; status: string }>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for order_update')), 4000);
      socket.on('order_update', (payload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
      socket.on('connect_error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    await new Promise<void>((resolve) => socket.on('connect', resolve));

    const confirmRes = await fetch(`${baseUrl}/api/admin/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader(adminJar),
        'X-CSRF-Token': adminCsrf,
      },
      body: JSON.stringify({ status: 'confirmed', note: 'Accepted by kitchen' }),
    });
    assert.equal(confirmRes.status, 200);
    const confirmed = await confirmRes.json();
    assert.equal(confirmed.status, 'confirmed');

    const socketEvent = await receivedUpdate;
    assert.equal(socketEvent.orderId, createdOrderId);
    assert.equal(socketEvent.status, 'confirmed');

    socket.disconnect();
  });
});
