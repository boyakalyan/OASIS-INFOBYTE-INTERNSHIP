import { NextFunction, Request, Response, Router } from 'express';
import rateLimit from 'express-rate-limit';
import { Server as SocketServer } from 'socket.io';
import { getDb } from '../config/database';
import { env } from '../config/env';
import {
  AuthenticatedRequest,
  requireAuth,
  requireRole,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
} from '../middleware/auth';
import { issueCsrfCookie, verifyCsrfIfCookieSession } from '../middleware/csrf';
import { validateBody } from '../middleware/validate';
import { AddressService } from '../services/addressService';
import { AdminService } from '../services/adminService';
import { AuthService } from '../services/authService';
import { AVAILABLE_TOPPINGS, CartService } from '../services/cartService';
import { OrderService } from '../services/orderService';
import { ProductService } from '../services/productService';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { generateUuid } from '../utils/crypto';
import {
  addressSchema,
  addressUpdateSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/authValidator';
import {
  adminCouponSchema,
  adminOrderStatusSchema,
  adminProductSchema,
  cartAddSchema,
  cartUpdateSchema,
  couponApplySchema,
  createOrderSchema,
} from '../validators/orderValidator';

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

function asyncHandler(handler: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void handler(req, res, next).catch(next);
  };
}

function idParam(req: Request, key = 'id'): string {
  const value = req.params[key];
  if (typeof value !== 'string' || value.length === 0) throw new BadRequestError(`Missing ${key}`);
  return value;
}

function getUserId(req: AuthenticatedRequest): string {
  if (!req.user) throw new BadRequestError('Authenticated user is required');
  return req.user.sub;
}

function setAuthCookies(res: Response, token: string) {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
  return issueCsrfCookie(res);
}

function clearAuthCookies(res: Response) {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}

export function createApiRouter(io?: SocketServer): Router {
  const router = Router();
  const db = getDb();

  const authService = new AuthService(db);
  const addressService = new AddressService(db);
  const productService = new ProductService(db);
  const cartService = new CartService(db);
  const orderService = new OrderService(db, cartService);
  const adminService = new AdminService(db);

  if (io) {
    orderService.setSocketServer(io);
  }

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: env.nodeEnv === 'test' ? 500 : 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Please try again later.' } },
  });

  // CSRF check for authenticated cookie sessions
  router.use(verifyCsrfIfCookieSession);

  // ==================== AUTH ====================
  router.get('/auth/csrf', (_req, res) => {
    const csrfToken = issueCsrfCookie(res);
    res.json({ csrfToken });
  });

  router.post(
    '/auth/register',
    authLimiter,
    validateBody(registerSchema),
    asyncHandler(async (req, res) => {
      const result = await authService.register(req.body);
      const csrfToken = setAuthCookies(res, result.token);
      res.status(201).json({ user: result.user, csrfToken });
    })
  );

  router.post(
    '/auth/login',
    authLimiter,
    validateBody(loginSchema),
    asyncHandler(async (req, res) => {
      const result = await authService.login(req.body.email, req.body.password);
      const csrfToken = setAuthCookies(res, result.token);
      res.json({ user: result.user, csrfToken });
    })
  );

  router.post(
    '/auth/admin/login',
    authLimiter,
    validateBody(loginSchema),
    asyncHandler(async (req, res) => {
      const result = await authService.login(req.body.email, req.body.password);
      if (result.user.role !== 'admin') {
        throw new ForbiddenError('Administrator credentials are required');
      }
      const csrfToken = setAuthCookies(res, result.token);
      res.json({ user: result.user, csrfToken });
    })
  );

  router.post('/auth/logout', (_req, res) => {
    clearAuthCookies(res);
    res.json({ message: 'Logged out successfully' });
  });

  router.get(
    '/auth/me',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await authService.getMe(getUserId(req));
      const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || issueCsrfCookie(res);
      res.json({ user, csrfToken });
    })
  );

  router.patch(
    '/auth/profile',
    requireAuth,
    validateBody(updateProfileSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const user = await authService.updateProfile(getUserId(req), req.body);
      res.json({ user });
    })
  );

  router.post(
    '/auth/change-password',
    requireAuth,
    validateBody(changePasswordSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await authService.changePassword(getUserId(req), req.body.current_password, req.body.new_password);
      res.json({ message: 'Password updated successfully' });
    })
  );

  router.post(
    '/auth/forgot-password',
    authLimiter,
    validateBody(forgotPasswordSchema),
    asyncHandler(async (req, res) => {
      const result = await authService.requestPasswordReset(req.body.email);
      res.json(result);
    })
  );

  router.post(
    '/auth/reset-password',
    authLimiter,
    validateBody(resetPasswordSchema),
    asyncHandler(async (req, res) => {
      const result = await authService.resetPassword(req.body.token, req.body.new_password);
      res.json(result);
    })
  );

  // ==================== PUBLIC CATALOG & DELIVERY ZONES ====================
  router.get(
    '/categories',
    asyncHandler(async (_req, res) => {
      res.json(await productService.getCategories());
    })
  );

  router.get(
    '/products',
    asyncHandler(async (req, res) => {
      const isVeg =
        req.query.is_veg === 'true' ? true : req.query.is_veg === 'false' ? false : undefined;
      const featured = req.query.featured === 'true' ? true : undefined;
      const bestseller = req.query.bestseller === 'true' ? true : undefined;
      const products = await productService.getProducts({
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        is_veg: isVeg,
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        featured,
        bestseller,
        sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 50,
      });
      res.json(products);
    })
  );

  router.get(
    '/products/:slug',
    asyncHandler(async (req, res) => {
      const product = await productService.getProduct(idParam(req, 'slug'));
      if (!product) throw new NotFoundError('Product not found');
      res.json({ ...product, available_toppings: AVAILABLE_TOPPINGS });
    })
  );

  router.get('/toppings', (_req, res) => {
    res.json(AVAILABLE_TOPPINGS);
  });

  router.get(
    '/coupons/public',
    asyncHandler(async (_req, res) => {
      const { rows } = await db.query(
        `SELECT id, code, description, discount_type, discount_value, min_order_value, max_discount
         FROM coupons WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > datetime('now'))`
      );
      res.json(rows);
    })
  );

  router.get(
    '/delivery-zones',
    asyncHandler(async (req, res) => {
      const pincode = typeof req.query.pincode === 'string' ? req.query.pincode.trim() : '';
      if (pincode) {
        const zone = await db.queryOne('SELECT * FROM delivery_zones WHERE pincode = $1 AND is_active = 1', [pincode]);
        res.json({ serviceable: Boolean(zone), zone, demo_note: 'Demo delivery coverage for portfolio demonstration.' });
        return;
      }
      const { rows } = await db.query('SELECT * FROM delivery_zones WHERE is_active = 1 ORDER BY city, area');
      res.json(rows);
    })
  );

  router.post(
    '/newsletter',
    asyncHandler(async (req, res) => {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new BadRequestError('Please enter a valid email address');
      }
      const existing = await db.queryOne('SELECT id FROM newsletter_subscribers WHERE email = $1', [email]);
      if (!existing) {
        await db.execute('INSERT INTO newsletter_subscribers (id, email) VALUES ($1, $2)', [generateUuid(), email]);
      }
      res.status(201).json({ message: 'Subscribed to ZAAP PIZZA offers and new menu drops!' });
    })
  );

  // ==================== ADDRESSES ====================
  router.get(
    '/addresses',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await addressService.list(getUserId(req)));
    })
  );

  router.post(
    '/addresses',
    requireAuth,
    validateBody(addressSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.status(201).json(await addressService.create(getUserId(req), req.body));
    })
  );

  router.patch(
    '/addresses/:id',
    requireAuth,
    validateBody(addressUpdateSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await addressService.update(getUserId(req), idParam(req), req.body));
    })
  );

  router.post(
    '/addresses/:id/default',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await addressService.setDefault(getUserId(req), idParam(req));
      res.json({ message: 'Default address updated' });
    })
  );

  router.delete(
    '/addresses/:id',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await addressService.delete(getUserId(req), idParam(req));
      res.json({ message: 'Address deleted' });
    })
  );

  // ==================== CART ====================
  router.get(
    '/cart',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await cartService.getCart(getUserId(req)));
    })
  );

  router.post(
    '/cart/items',
    requireAuth,
    validateBody(cartAddSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.status(201).json(await cartService.addItem(getUserId(req), req.body));
    })
  );

  router.patch(
    '/cart/items/:id',
    requireAuth,
    validateBody(cartUpdateSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await cartService.updateItem(getUserId(req), idParam(req), req.body));
    })
  );

  router.delete(
    '/cart/items/:id',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await cartService.removeItem(getUserId(req), idParam(req)));
    })
  );

  router.delete(
    '/cart',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await cartService.clearCart(getUserId(req));
      res.json(await cartService.getCart(getUserId(req)));
    })
  );

  router.post(
    '/cart/apply-coupon',
    requireAuth,
    validateBody(couponApplySchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await cartService.applyCoupon(getUserId(req), req.body.code));
    })
  );

  // ==================== ORDERS & NOTIFICATIONS ====================
  router.post(
    '/orders',
    requireAuth,
    validateBody(createOrderSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const order = await orderService.createOrder(getUserId(req), req.body);
      res.status(201).json(order);
    })
  );

  router.get(
    '/orders',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const page = req.query.page ? Number(req.query.page) : 1;
      res.json(await orderService.getUserOrders(getUserId(req), page));
    })
  );

  router.get(
    '/orders/:id',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const userId = req.user?.role === 'admin' ? undefined : getUserId(req);
      res.json(await orderService.getOrderById(idParam(req), userId));
    })
  );

  router.post(
    '/orders/:id/cancel',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await orderService.cancelOrder(idParam(req), getUserId(req)));
    })
  );

  router.get(
    '/notifications',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const { rows } = await db.query(
        'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 25',
        [getUserId(req)]
      );
      res.json(rows);
    })
  );

  router.patch(
    '/notifications/read-all',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      await db.execute('UPDATE notifications SET is_read = 1 WHERE user_id = $1', [getUserId(req)]);
      res.json({ message: 'Notifications marked as read' });
    })
  );

  // ==================== ADMIN ENDPOINTS (RBAC PROTECTED) ====================
  const adminOnly = [requireAuth, requireRole('admin')];

  router.get(
    '/admin/dashboard',
    ...adminOnly,
    asyncHandler(async (_req, res) => {
      res.json(await orderService.adminGetDashboard());
    })
  );

  router.get(
    '/admin/orders',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      res.json(
        await orderService.adminGetOrders({
          status: typeof req.query.status === 'string' ? req.query.status : undefined,
          search: typeof req.query.search === 'string' ? req.query.search : undefined,
          page: req.query.page ? Number(req.query.page) : 1,
        })
      );
    })
  );

  router.get(
    '/admin/orders/:id',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      res.json(await orderService.getOrderById(idParam(req)));
    })
  );

  router.patch(
    '/admin/orders/:id/status',
    ...adminOnly,
    validateBody(adminOrderStatusSchema),
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      res.json(await orderService.adminUpdateOrderStatus(idParam(req), req.body.status, getUserId(req), req.body.note));
    })
  );

  router.get(
    '/admin/products',
    ...adminOnly,
    asyncHandler(async (_req, res) => {
      res.json(await productService.adminGetAllProducts());
    })
  );

  router.post(
    '/admin/products',
    ...adminOnly,
    validateBody(adminProductSchema),
    asyncHandler(async (req, res) => {
      const created = await productService.adminCreateProduct(req.body);
      if (io) io.emit('catalog_update', { type: 'product_created', product: created });
      res.status(201).json(created);
    })
  );

  router.patch(
    '/admin/products/:id',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      const updated = await productService.adminUpdateProduct(idParam(req), req.body);
      if (io) io.emit('catalog_update', { type: 'product_updated', product: updated });
      res.json(updated);
    })
  );

  router.patch(
    '/admin/products/:id/availability',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      if (typeof req.body?.is_available !== 'boolean') {
        throw new BadRequestError('is_available must be a boolean');
      }
      const updated = await productService.adminToggleAvailability(idParam(req), req.body.is_available);
      if (io) io.emit('product_availability', { productId: idParam(req), is_available: req.body.is_available, product: updated });
      res.json(updated);
    })
  );

  router.delete(
    '/admin/products/:id',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      const id = idParam(req);
      const existing = await db.queryOne('SELECT id FROM products WHERE id = $1', [id]);
      if (!existing) throw new NotFoundError('Product not found');
      const usedInOrders = await db.queryOne('SELECT id FROM order_items WHERE product_id = $1 LIMIT 1', [id]);
      if (usedInOrders) {
        await db.execute('UPDATE products SET is_available = 0 WHERE id = $1', [id]);
        if (io) io.emit('product_availability', { productId: id, is_available: false });
        res.json({ message: 'Product has past orders and was marked unavailable instead of deleting.', archived: true });
        return;
      }
      await db.execute('DELETE FROM products WHERE id = $1', [id]);
      if (io) io.emit('catalog_update', { type: 'product_deleted', productId: id });
      res.json({ message: 'Product deleted', archived: false });
    })
  );

  router.get(
    '/admin/coupons',
    ...adminOnly,
    asyncHandler(async (_req, res) => {
      res.json(await adminService.listCoupons());
    })
  );

  router.post(
    '/admin/coupons',
    ...adminOnly,
    validateBody(adminCouponSchema),
    asyncHandler(async (req, res) => {
      res.status(201).json(await adminService.createCoupon(req.body));
    })
  );

  router.patch(
    '/admin/coupons/:id',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      res.json(await adminService.updateCoupon(idParam(req), req.body));
    })
  );

  router.get(
    '/admin/customers',
    ...adminOnly,
    asyncHandler(async (_req, res) => {
      res.json(await adminService.listCustomers());
    })
  );

  router.get(
    '/admin/customers/:id/orders',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      res.json(await adminService.getCustomerOrders(idParam(req)));
    })
  );

  router.patch(
    '/admin/customers/:id/status',
    ...adminOnly,
    asyncHandler(async (req, res) => {
      if (typeof req.body?.is_active !== 'boolean') {
        throw new BadRequestError('is_active must be a boolean');
      }
      res.json(await adminService.setCustomerStatus(idParam(req), req.body.is_active));
    })
  );

  return router;
}
