import { DemoStore, loadDemoStore, round2, saveDemoStore } from './seed';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function docNo(prefix: string, seq: number): string {
  const y = new Date().getFullYear();
  return `${prefix}-${y}-${String(seq).padStart(4, '0')}`;
}

function findVariant(store: DemoStore, variantId: string) {
  for (const p of store.products) {
    const v = p.variants.find((x: any) => x.id === variantId);
    if (v) return { v, p };
  }
  return null;
}

function getStockForVariant(store: DemoStore, variantId: string): number {
  return store.stockBalances
    .filter((b) => b.variantId === variantId)
    .reduce((s, b) => s + Number(b.quantityOnHand || 0), 0);
}

function addAudit(
  store: DemoStore,
  action: string,
  entity: string,
  entityId?: string,
  metadata?: Record<string, unknown>,
) {
  store.auditLogs.unshift({
    id: uid('aud'),
    actorName: store.demoUser.name,
    action,
    entity,
    entityId: entityId || null,
    metadata: metadata || null,
    createdAt: new Date().toISOString(),
  });
}

function addNotification(store: DemoStore, title: string, message: string, type = 'INFO') {
  store.notifications.unshift({
    id: uid('notif'),
    title,
    message,
    type,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    total,
    page: safePage,
    limit,
    totalPages,
  };
}

function parseBody(options: RequestInit): any {
  if (!options.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body);
  } catch {
    return {};
  }
}

export async function demoApiFetch<T = any>(
  rawPath: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const [pathname, queryStr = ''] = rawPath.split('?');
  const params = new URLSearchParams(queryStr);
  const body = parseBody(options);
  const store = loadDemoStore();

  // Helper to return typed response after subtle micro-delay for realistic feel
  const done = (val: any): T => val as T;

  // ── AUTH ──────────────────────────────────────────────
  if (pathname === '/auth/login' && method === 'POST') {
    addAudit(store, 'LOGIN', 'User', store.demoUser.id, { mode: 'DEMO' });
    saveDemoStore(store);
    return done({
      accessToken: 'demo-access-token',
      refreshToken: 'demo-refresh-token',
      user: store.demoUser,
    });
  }
  if (pathname === '/auth/refresh' && method === 'POST') {
    return done({
      accessToken: 'demo-access-token',
      refreshToken: 'demo-refresh-token',
      user: store.demoUser,
    });
  }
  if (pathname === '/auth/logout' && method === 'POST') {
    return done({ success: true });
  }
  if (pathname === '/auth/me' && method === 'GET') {
    return done(store.demoUser);
  }
  if (pathname === '/auth/me' && method === 'PATCH') {
    if (body.name?.trim()) store.demoUser.name = body.name.trim();
    if (body.email?.trim()) store.demoUser.email = body.email.trim();
    if (body.phone !== undefined) store.demoUser.phone = body.phone.trim();
    const u = store.users.find((x) => x.id === store.demoUser.id);
    if (u) {
      u.name = store.demoUser.name;
      u.email = store.demoUser.email;
      u.phone = store.demoUser.phone;
    }
    addAudit(store, 'PROFILE_UPDATED', 'User', store.demoUser.id, { name: store.demoUser.name });
    saveDemoStore(store);
    return done(store.demoUser);
  }
  if (pathname === '/auth/change-password' && method === 'POST') {
    addAudit(store, 'PASSWORD_CHANGED', 'User', store.demoUser.id, { note: 'Demo session only' });
    saveDemoStore(store);
    return done({ success: true });
  }

  // ── DASHBOARD ─────────────────────────────────────────
  if (pathname === '/dashboard' && method === 'GET') {
    const range = params.get('range') || 'month';
    const now = new Date();
    const start = new Date(now);
    if (range === 'today') start.setHours(0, 0, 0, 0);
    else if (range === 'week') start.setDate(now.getDate() - 7);
    else if (range === 'quarter') start.setMonth(now.getMonth() - 3);
    else if (range === 'year') start.setFullYear(now.getFullYear() - 1);
    else start.setDate(now.getDate() - 30);

    const activeSales = store.sales.filter((s) => s.status !== 'CANCELLED');
    const periodSales = activeSales.filter((s) => new Date(s.saleDate) >= start);
    const totalSalesRevenue = round2(activeSales.reduce((s, o) => s + parseFloat(o.totalAmount), 0));
    const periodRevenue = round2(periodSales.reduce((s, o) => s + parseFloat(o.totalAmount), 0));
    const pendingOrders = activeSales.filter((s) => ['DRAFT', 'CONFIRMED', 'PROCESSING'].includes(s.status)).length;
    const totalExpenses = round2(store.expenses.reduce((s, e) => s + parseFloat(e.amount), 0));

    let totalStockUnits = 0;
    let outOfStockCount = 0;
    const lowStockItems: any[] = [];
    for (const b of store.stockBalances) {
      totalStockUnits += b.quantityOnHand;
      const found = findVariant(store, b.variantId);
      if (!found) continue;
      if (b.quantityOnHand <= 0) outOfStockCount++;
      if (b.quantityOnHand <= found.v.reorderLevel) {
        lowStockItems.push({
          variantId: b.variantId,
          sku: found.v.sku,
          productName: found.p.name,
          size: found.v.size,
          colour: found.v.colour,
          quantityOnHand: b.quantityOnHand,
          reorderLevel: found.v.reorderLevel,
        });
      }
    }

    const chartMap = new Map<string, { label: string; sales: number; orders: number }>();
    for (const s of [...activeSales].sort((a, b) => a.saleDate.localeCompare(b.saleDate))) {
      const cur = chartMap.get(s.saleDate) || { label: s.saleDate, sales: 0, orders: 0 };
      cur.sales = round2(cur.sales + parseFloat(s.totalAmount));
      cur.orders += 1;
      chartMap.set(s.saleDate, cur);
    }

    const prodAgg = new Map<string, { name: string; sku: string; qty: number; revenue: number }>();
    for (const s of activeSales) {
      for (const it of s.items || []) {
        const cur = prodAgg.get(it.skuSnapshot) || {
          name: it.productNameSnapshot,
          sku: it.skuSnapshot,
          qty: 0,
          revenue: 0,
        };
        cur.qty += it.quantity;
        cur.revenue = round2(cur.revenue + parseFloat(it.lineTotal));
        prodAgg.set(it.skuSnapshot, cur);
      }
    }

    return done({
      kpis: {
        totalCustomers: store.customers.length,
        totalSalesRevenue,
        periodRevenue,
        totalProducts: store.products.length,
        totalOrders: activeSales.length,
        pendingOrders,
        lowStockCount: lowStockItems.length,
        outOfStockCount,
        totalStockUnits,
        totalExpenses,
        unreadNotifications: store.notifications.filter((n) => !n.isRead).length,
      },
      salesSeries: Array.from(chartMap.values()).slice(-14),
      topProducts: Array.from(prodAgg.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
      lowStockItems: lowStockItems.sort((a, b) => a.quantityOnHand - b.quantityOnHand).slice(0, 6),
      recentActivities: store.auditLogs.slice(0, 8),
    });
  }

  // ── CUSTOMERS ─────────────────────────────────────────
  if (pathname === '/customers' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const st = params.get('status') || '';
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 20);
    let list = [...store.customers];
    if (q) {
      list = list.filter((c) =>
        `${c.name} ${c.code} ${c.phone || ''} ${c.email || ''}`.toLowerCase().includes(q),
      );
    }
    if (st) list = list.filter((c) => c.status === st);
    return done(paginate(list, page, limit));
  }
  if (pathname === '/customers' && method === 'POST') {
    const created = {
      id: uid('cust'),
      code: docNo('CUST', store.customers.length + 1),
      name: body.name,
      phone: body.phone || null,
      email: body.email || null,
      billingAddress: body.billingAddress || null,
      shippingAddress: body.shippingAddress || null,
      childSizePreference: body.childSizePreference || null,
      notes: body.notes || null,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    store.customers.unshift(created);
    addAudit(store, 'CREATE', 'Customer', created.id, { name: created.name });
    saveDemoStore(store);
    return done(created);
  }
  const custMatch = pathname.match(/^\/customers\/([^/]+)$/);
  if (custMatch) {
    const id = custMatch[1];
    const cust = store.customers.find((c) => c.id === id);
    if (!cust) throw new Error('Customer not found');
    if (method === 'GET') {
      const sales = store.sales.filter((s) => s.customerId === id);
      const totalSpent = round2(sales.reduce((s, o) => s + parseFloat(o.totalAmount), 0));
      const totalPaid = round2(sales.reduce((s, o) => s + parseFloat(o.paidAmount), 0));
      return done({
        ...cust,
        summary: {
          totalOrders: sales.length,
          totalSpent,
          totalPaid,
          outstandingBalance: round2(totalSpent - totalPaid),
        },
        sales,
        payments: [],
      });
    }
    if (method === 'PATCH') {
      Object.assign(cust, body);
      addAudit(store, 'UPDATE', 'Customer', id, { name: cust.name });
      saveDemoStore(store);
      return done(cust);
    }
    if (method === 'DELETE') {
      cust.status = 'INACTIVE';
      addAudit(store, 'UPDATE', 'Customer', id, { status: 'INACTIVE' });
      saveDemoStore(store);
      return done(cust);
    }
  }

  // ── SUPPLIERS ─────────────────────────────────────────
  if (pathname === '/suppliers' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const page = Number(params.get('page') || 1);
    const limit = Number(params.get('limit') || 20);
    let list = [...store.suppliers];
    if (q) {
      list = list.filter((s) =>
        `${s.businessName} ${s.contactPerson || ''} ${s.phone || ''} ${s.code}`.toLowerCase().includes(q),
      );
    }
    return done(paginate(list, page, limit));
  }
  if (pathname === '/suppliers' && method === 'POST') {
    const created = {
      id: uid('sup'),
      code: docNo('SUP', store.suppliers.length + 1),
      ...body,
      status: 'ACTIVE',
    };
    store.suppliers.unshift(created);
    addAudit(store, 'CREATE', 'Supplier', created.id, { businessName: created.businessName });
    saveDemoStore(store);
    return done(created);
  }
  const supMatch = pathname.match(/^\/suppliers\/([^/]+)$/);
  if (supMatch) {
    const id = supMatch[1];
    const sup = store.suppliers.find((s) => s.id === id);
    if (!sup) throw new Error('Supplier not found');
    if (method === 'GET') {
      const purchases = store.purchases.filter((p) => p.supplierId === id);
      const totalPurchased = round2(purchases.reduce((s, p) => s + parseFloat(p.totalAmount), 0));
      const totalPaid = round2(purchases.reduce((s, p) => s + parseFloat(p.paidAmount), 0));
      return done({
        ...sup,
        summary: {
          totalOrders: purchases.length,
          totalPurchased,
          totalPaid,
          outstandingPayable: round2(totalPurchased - totalPaid),
        },
        purchases,
        payments: [],
      });
    }
    if (method === 'PATCH') {
      Object.assign(sup, body);
      saveDemoStore(store);
      return done(sup);
    }
  }

  // ── CATEGORIES, PRODUCTS & VARIANTS ───────────────────
  if (pathname === '/categories' && method === 'GET') return done(store.categories);
  if (pathname === '/categories' && method === 'POST') {
    const cat = { id: uid('cat'), name: body.name, slug: body.name.toLowerCase().replace(/\s+/g, '-') };
    store.categories.push(cat);
    saveDemoStore(store);
    return done(cat);
  }
  if (pathname === '/products' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const catId = params.get('categoryId') || '';
    let list = store.products.map((p) => {
      const variants = p.variants.map((v: any) => ({ ...v, totalStock: getStockForVariant(store, v.id) }));
      const totalStock = variants.reduce((s: number, v: any) => s + v.totalStock, 0);
      const prices = variants.map((v: any) => parseFloat(v.sellingPrice));
      return {
        ...p,
        category: store.categories.find((c) => c.id === p.categoryId) || null,
        variants,
        totalStock,
        minPrice: prices.length ? Math.min(...prices) : 0,
        maxPrice: prices.length ? Math.max(...prices) : 0,
      };
    });
    if (q) {
      list = list.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.variants.some((v: any) => v.sku.toLowerCase().includes(q)),
      );
    }
    if (catId) list = list.filter((p) => p.categoryId === catId);
    return done(paginate(list, Number(params.get('page') || 1), Number(params.get('limit') || 50)));
  }
  if (pathname === '/products' && method === 'POST') {
    const pid = uid('prod');
    const variants = (body.variants || []).map((v: any) => {
      const vid = uid('var');
      store.stockBalances.push({
        id: `bal-${vid}`,
        variantId: vid,
        locationId: 'loc-main',
        quantityOnHand: 0,
        quantityDamaged: 0,
        updatedAt: new Date().toISOString(),
      });
      return {
        id: vid,
        productId: pid,
        sku: v.sku.toUpperCase(),
        size: v.size,
        colour: v.colour,
        costPrice: Number(v.costPrice).toFixed(2),
        sellingPrice: Number(v.sellingPrice).toFixed(2),
        mrp: v.mrp ? Number(v.mrp).toFixed(2) : null,
        reorderLevel: Number(v.reorderLevel) || 5,
        status: 'ACTIVE',
      };
    });
    const prod = {
      id: pid,
      name: body.name,
      categoryId: body.categoryId || null,
      category: store.categories.find((c) => c.id === body.categoryId) || null,
      brand: body.brand || 'KidFit',
      material: body.material || '',
      season: body.season || 'All Season',
      taxRate: Number(body.taxRate ?? 12).toFixed(2),
      status: 'ACTIVE',
      variants,
      createdAt: new Date().toISOString(),
    };
    store.products.unshift(prod);
    addAudit(store, 'CREATE', 'Product', pid, { name: prod.name });
    saveDemoStore(store);
    return done(prod);
  }
  const prodVarMatch = pathname.match(/^\/products\/([^/]+)\/variants$/);
  if (prodVarMatch && method === 'POST') {
    const prod = store.products.find((p) => p.id === prodVarMatch[1]);
    if (!prod) throw new Error('Product not found');
    const vid = uid('var');
    const v = {
      id: vid,
      productId: prod.id,
      sku: body.sku.toUpperCase(),
      size: body.size,
      colour: body.colour,
      costPrice: Number(body.costPrice).toFixed(2),
      sellingPrice: Number(body.sellingPrice).toFixed(2),
      mrp: body.mrp ? Number(body.mrp).toFixed(2) : null,
      reorderLevel: Number(body.reorderLevel) || 5,
      status: 'ACTIVE',
    };
    prod.variants.push(v);
    store.stockBalances.push({ id: `bal-${vid}`, variantId: vid, locationId: 'loc-main', quantityOnHand: 0, quantityDamaged: 0, updatedAt: new Date().toISOString() });
    saveDemoStore(store);
    return done(v);
  }
  const prodIdMatch = pathname.match(/^\/products\/([^/]+)$/);
  if (prodIdMatch && method === 'GET') {
    const prod = store.products.find((p) => p.id === prodIdMatch[1]);
    if (!prod) throw new Error('Product not found');
    return done({
      ...prod,
      variants: prod.variants.map((v: any) => ({ ...v, totalStock: getStockForVariant(store, v.id) })),
    });
  }
  if (pathname === '/variants' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const list: any[] = [];
    for (const p of store.products) {
      for (const v of p.variants) {
        if (!q || `${v.sku} ${p.name} ${v.colour}`.toLowerCase().includes(q)) {
          list.push({ ...v, product: { name: p.name }, totalStock: getStockForVariant(store, v.id) });
        }
      }
    }
    return done(list);
  }

  // ── INVENTORY ─────────────────────────────────────────
  if (pathname === '/inventory/overview' && method === 'GET') {
    let totalStock = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let inStockCount = 0;
    let inventoryValue = 0;
    for (const b of store.stockBalances) {
      const f = findVariant(store, b.variantId);
      if (!f) continue;
      totalStock += b.quantityOnHand;
      inventoryValue += b.quantityOnHand * parseFloat(f.v.costPrice);
      if (b.quantityOnHand <= 0) outOfStockCount++;
      else if (b.quantityOnHand <= f.v.reorderLevel) lowStockCount++;
      else inStockCount++;
    }
    return done({ totalStock, lowStockCount, outOfStockCount, inStockCount, inventoryValue: round2(inventoryValue), totalSkus: store.stockBalances.length });
  }
  if (pathname === '/inventory' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const filter = params.get('filter') || '';
    let list = store.stockBalances
      .map((b) => {
        const f = findVariant(store, b.variantId);
        if (!f) return null;
        return {
          ...b,
          variant: { ...f.v, product: f.p },
          location: store.locations[0],
        };
      })
      .filter(Boolean) as any[];
    if (q) {
      list = list.filter((b) =>
        `${b.variant.sku} ${b.variant.product.name} ${b.variant.colour} ${b.variant.size}`.toLowerCase().includes(q),
      );
    }
    if (filter === 'low') list = list.filter((b) => b.quantityOnHand > 0 && b.quantityOnHand <= b.variant.reorderLevel);
    if (filter === 'out') list = list.filter((b) => b.quantityOnHand <= 0);
    return done(paginate(list, Number(params.get('page') || 1), Number(params.get('limit') || 20)));
  }
  if (pathname === '/inventory/movements' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    let list = store.stockMovements.map((m) => {
      const f = findVariant(store, m.variantId);
      return { ...m, variant: f ? { ...f.v, product: f.p } : { sku: m.variantId } };
    });
    if (q) {
      list = list.filter((m) => `${m.variant.sku} ${m.reason || ''}`.toLowerCase().includes(q));
    }
    return done(paginate(list, Number(params.get('page') || 1), Number(params.get('limit') || 30)));
  }
  if (pathname === '/inventory/adjustments' && method === 'POST') {
    const bal = store.stockBalances.find((b) => b.variantId === body.variantId);
    if (!bal) throw new Error('Variant stock record not found');
    const delta = Number(body.quantityDelta);
    const nextQty = bal.quantityOnHand + delta;
    if (nextQty < 0) throw new Error(`Insufficient stock (available: ${bal.quantityOnHand})`);
    bal.quantityOnHand = nextQty;
    bal.updatedAt = new Date().toISOString();
    const mov = {
      id: uid('mov'),
      variantId: body.variantId,
      type: body.type || 'ADJUSTMENT',
      quantityDelta: delta,
      balanceAfter: nextQty,
      reason: body.reason || 'Demo adjustment',
      actor: { name: store.demoUser.name },
      createdAt: new Date().toISOString(),
    };
    store.stockMovements.unshift(mov);
    const f = findVariant(store, body.variantId);
    addAudit(store, 'STOCK_ADJUSTMENT', 'ProductVariant', body.variantId, { sku: f?.v.sku, delta, balanceAfter: nextQty });
    if (f && nextQty <= f.v.reorderLevel) {
      addNotification(store, 'Low Stock Alert', `${f.p.name} (${f.v.sku}) is now at ${nextQty} units.`, 'LOW_STOCK');
    }
    saveDemoStore(store);
    return done({ balance: bal, movement: mov });
  }

  // ── PURCHASES ─────────────────────────────────────────
  if (pathname === '/purchases' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    let list = [...store.purchases];
    if (q) list = list.filter((p) => `${p.poNumber} ${p.supplier?.businessName || ''}`.toLowerCase().includes(q));
    return done(paginate(list, 1, 50));
  }
  if (pathname === '/purchases' && method === 'POST') {
    const sup = store.suppliers.find((s) => s.id === body.supplierId);
    let subtotal = 0;
    let taxAmount = 0;
    const items = (body.items || []).map((it: any, idx: number) => {
      const f = findVariant(store, it.variantId);
      const base = round2(Number(it.orderedQty) * Number(it.unitCost));
      const tax = round2((base * (Number(it.taxRate) || 0)) / 100);
      subtotal += base;
      taxAmount += tax;
      return {
        id: uid(`poi-${idx}`),
        variantId: it.variantId,
        orderedQty: Number(it.orderedQty),
        receivedQty: 0,
        damagedQty: 0,
        unitCost: Number(it.unitCost).toFixed(2),
        taxRate: Number(it.taxRate || 0).toFixed(2),
        variant: f ? { ...f.v, product: { name: f.p.name } } : null,
      };
    });
    const total = round2(subtotal + taxAmount);
    const po = {
      id: uid('po'),
      poNumber: docNo('PO', store.purchases.length + 41),
      supplierId: body.supplierId,
      supplier: sup,
      locationId: 'loc-main',
      orderDate: body.orderDate || new Date().toISOString().slice(0, 10),
      status: 'ORDERED',
      paymentStatus: 'UNPAID',
      subtotal: subtotal.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      totalAmount: total.toFixed(2),
      paidAmount: '0.00',
      items,
      createdAt: new Date().toISOString(),
    };
    store.purchases.unshift(po);
    addAudit(store, 'CREATE', 'Purchase', po.id, { poNumber: po.poNumber });
    saveDemoStore(store);
    return done(po);
  }
  const poRecvMatch = pathname.match(/^\/purchases\/([^/]+)\/receipts$/);
  if (poRecvMatch && method === 'POST') {
    const po = store.purchases.find((p) => p.id === poRecvMatch[1]);
    if (!po) throw new Error('PO not found');
    for (const line of body.items || []) {
      const pi = po.items.find((i: any) => i.id === line.purchaseItemId);
      if (!pi) continue;
      const qty = Number(line.receivedQty || 0);
      pi.receivedQty += qty;
      pi.damagedQty += Number(line.damagedQty || 0);
      if (qty > 0) {
        const bal = store.stockBalances.find((b) => b.variantId === pi.variantId);
        if (bal) {
          bal.quantityOnHand += qty;
          store.stockMovements.unshift({
            id: uid('mov'),
            variantId: pi.variantId,
            type: 'PURCHASE_RECEIPT',
            quantityDelta: qty,
            balanceAfter: bal.quantityOnHand,
            reason: `Goods receipt for ${po.poNumber}`,
            actor: { name: store.demoUser.name },
            createdAt: new Date().toISOString(),
          });
        }
      }
    }
    const doneAll = po.items.every((i: any) => i.receivedQty + i.damagedQty >= i.orderedQty);
    po.status = doneAll ? 'RECEIVED' : 'PARTIALLY_RECEIVED';
    addAudit(store, 'GOODS_RECEIPT', 'Purchase', po.id, { poNumber: po.poNumber, status: po.status });
    saveDemoStore(store);
    return done({ purchase: po });
  }
  const poPayMatch = pathname.match(/^\/purchases\/([^/]+)\/payments$/);
  if (poPayMatch && method === 'POST') {
    const po = store.purchases.find((p) => p.id === poPayMatch[1]);
    const acc = store.accounts.find((a) => a.id === body.accountId);
    if (!po || !acc) throw new Error('PO or account not found');
    const amt = Number(body.amount);
    po.paidAmount = round2(parseFloat(po.paidAmount) + amt).toFixed(2);
    po.paymentStatus = parseFloat(po.paidAmount) >= parseFloat(po.totalAmount) - 0.01 ? 'PAID' : 'PARTIAL';
    acc.balance = round2(parseFloat(acc.balance) - amt).toFixed(2);
    store.transactions.unshift({
      id: uid('tx'),
      accountId: acc.id,
      account: acc,
      type: 'EXPENSE',
      amount: (-amt).toFixed(2),
      balanceAfter: acc.balance,
      description: `Supplier payment for ${po.poNumber}`,
      createdAt: new Date().toISOString(),
    });
    saveDemoStore(store);
    return done({ success: true });
  }

  // ── SALES & ORDERS ────────────────────────────────────
  if (pathname === '/sales' && method === 'GET') {
    const q = (params.get('search') || '').toLowerCase();
    const st = params.get('status') || '';
    let list = [...store.sales];
    if (q) list = list.filter((s) => `${s.invoiceNumber} ${s.customerNameSnapshot}`.toLowerCase().includes(q));
    if (st) list = list.filter((s) => s.status === st);
    return done(paginate(list, 1, 50));
  }
  if (pathname === '/sales' && method === 'POST') {
    const cust = body.customerId ? store.customers.find((c) => c.id === body.customerId) : null;
    let subtotal = 0;
    let taxTotal = 0;
    const items = (body.items || []).map((line: any, idx: number) => {
      const f = findVariant(store, line.variantId);
      if (!f) throw new Error('Variant not found');
      const unitPrice = line.unitPrice !== undefined ? Number(line.unitPrice) : parseFloat(f.v.sellingPrice);
      const qty = Number(line.quantity);
      const base = round2(unitPrice * qty);
      const rate = parseFloat(f.p.taxRate);
      const tax = round2((base * rate) / 100);
      subtotal += base;
      taxTotal += tax;
      return {
        id: uid(`si-${idx}`),
        variantId: f.v.id,
        productNameSnapshot: f.p.name,
        skuSnapshot: f.v.sku,
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        unitCostSnapshot: f.v.costPrice,
        discountAmount: '0.00',
        taxRate: f.p.taxRate,
        lineTotal: round2(base + tax).toFixed(2),
      };
    });
    const discount = Number(body.discountAmount || 0);
    const total = Math.round(Math.max(0, subtotal - discount + taxTotal));
    const sale = {
      id: uid('sale'),
      invoiceNumber: docNo('INV', store.sales.length + 101),
      customerId: cust?.id || null,
      customer: cust,
      customerNameSnapshot: cust?.name || 'Walk-in Customer',
      locationId: 'loc-main',
      saleDate: new Date().toISOString().slice(0, 10),
      status: body.confirmImmediately ? 'CONFIRMED' : 'DRAFT',
      paymentStatus: 'UNPAID',
      stockDeducted: !!body.confirmImmediately,
      subtotal: round2(subtotal).toFixed(2),
      discountAmount: round2(discount).toFixed(2),
      taxAmount: round2(taxTotal).toFixed(2),
      shippingAmount: '0.00',
      roundingAmount: '0.00',
      totalAmount: total.toFixed(2),
      paidAmount: '0.00',
      items,
      createdAt: new Date().toISOString(),
    };
    if (body.confirmImmediately) {
      for (const it of items) {
        const bal = store.stockBalances.find((b) => b.variantId === it.variantId);
        if (bal) {
          bal.quantityOnHand = Math.max(0, bal.quantityOnHand - it.quantity);
          store.stockMovements.unshift({
            id: uid('mov'),
            variantId: it.variantId,
            type: 'SALE',
            quantityDelta: -it.quantity,
            balanceAfter: bal.quantityOnHand,
            reason: `Order confirmed: ${sale.invoiceNumber}`,
            actor: { name: store.demoUser.name },
            createdAt: new Date().toISOString(),
          });
        }
      }
      addNotification(store, 'New Order Confirmed', `${sale.invoiceNumber} for ${sale.customerNameSnapshot} (₹${sale.totalAmount}).`, 'ORDER');
    }
    store.sales.unshift(sale);
    addAudit(store, body.confirmImmediately ? 'CONFIRM_SALE' : 'CREATE', 'Sale', sale.id, { invoiceNumber: sale.invoiceNumber });
    saveDemoStore(store);
    return done(sale);
  }
  const saleConfirmMatch = pathname.match(/^\/sales\/([^/]+)\/confirm$/);
  if (saleConfirmMatch && method === 'POST') {
    const sale = store.sales.find((s) => s.id === saleConfirmMatch[1]);
    if (!sale) throw new Error('Sale not found');
    if (!sale.stockDeducted) {
      for (const it of sale.items) {
        const bal = store.stockBalances.find((b) => b.variantId === it.variantId);
        if (bal) bal.quantityOnHand = Math.max(0, bal.quantityOnHand - it.quantity);
      }
      sale.stockDeducted = true;
      sale.status = 'CONFIRMED';
      addAudit(store, 'CONFIRM_SALE', 'Sale', sale.id, { invoiceNumber: sale.invoiceNumber });
      saveDemoStore(store);
    }
    return done(sale);
  }
  const salePayMatch = pathname.match(/^\/sales\/([^/]+)\/payments$/);
  if (salePayMatch && method === 'POST') {
    const sale = store.sales.find((s) => s.id === salePayMatch[1]);
    const acc = store.accounts.find((a) => a.id === body.accountId);
    if (!sale || !acc) throw new Error('Sale or account not found');
    const amt = Number(body.amount);
    sale.paidAmount = round2(parseFloat(sale.paidAmount) + amt).toFixed(2);
    sale.paymentStatus = parseFloat(sale.paidAmount) >= parseFloat(sale.totalAmount) - 0.01 ? 'PAID' : 'PARTIAL';
    acc.balance = round2(parseFloat(acc.balance) + amt).toFixed(2);
    store.transactions.unshift({
      id: uid('tx'),
      accountId: acc.id,
      account: acc,
      type: 'INCOME',
      amount: amt.toFixed(2),
      balanceAfter: acc.balance,
      description: `Payment received for ${sale.invoiceNumber}`,
      createdAt: new Date().toISOString(),
    });
    addAudit(store, 'PAYMENT_RECEIVED', 'Sale', sale.id, { invoiceNumber: sale.invoiceNumber, amount: amt });
    saveDemoStore(store);
    return done({ success: true });
  }
  const saleIdMatch = pathname.match(/^\/sales\/([^/]+)$/);
  if (saleIdMatch && method === 'GET') {
    const sale = store.sales.find((s) => s.id === saleIdMatch[1]);
    if (!sale) throw new Error('Order not found');
    return done({ ...sale, payments: [] });
  }

  // ── RETURNS ───────────────────────────────────────────
  if (pathname === '/returns' && method === 'GET') return done(paginate(store.returns, 1, 50));
  if (pathname === '/returns' && method === 'POST') {
    const sale = store.sales.find((s) => s.id === body.saleId);
    if (!sale) throw new Error('Original sale not found');
    const line = body.items?.[0];
    const si = sale.items.find((i: any) => i.id === line?.saleItemId);
    const refund = si ? round2((parseFloat(si.lineTotal) / si.quantity) * Number(line.quantity || 1)) : 0;
    const rec = {
      id: uid('ret'),
      returnNumber: docNo('RET', store.returns.length + 1),
      saleId: sale.id,
      sale: { invoiceNumber: sale.invoiceNumber },
      reason: body.reason,
      disposition: body.disposition,
      refundAmount: refund.toFixed(2),
      inspected: !!body.inspected,
      createdAt: new Date().toISOString(),
    };
    if (body.inspected && line?.condition === 'SELLABLE' && si) {
      const bal = store.stockBalances.find((b) => b.variantId === si.variantId);
      if (bal) bal.quantityOnHand += Number(line.quantity || 1);
    }
    store.returns.unshift(rec);
    sale.status = 'RETURNED';
    addAudit(store, 'CREATE_RETURN', 'ReturnRecord', rec.id, { returnNumber: rec.returnNumber });
    saveDemoStore(store);
    return done(rec);
  }

  // ── FINANCE ───────────────────────────────────────────
  if (pathname === '/finance/overview' && method === 'GET') {
    const totalBalance = round2(store.accounts.reduce((s, a) => s + parseFloat(a.balance), 0));
    const totalIncome = round2(store.sales.filter((s) => s.status !== 'CANCELLED').reduce((s, o) => s + parseFloat(o.paidAmount), 0));
    const totalExpenses = round2(store.expenses.reduce((s, e) => s + parseFloat(e.amount), 0));
    const totalReceivables = round2(store.sales.filter((s) => s.paymentStatus !== 'PAID').reduce((s, o) => s + (parseFloat(o.totalAmount) - parseFloat(o.paidAmount)), 0));
    const totalPayables = round2(store.purchases.filter((p) => p.paymentStatus !== 'PAID').reduce((s, p) => s + (parseFloat(p.totalAmount) - parseFloat(p.paidAmount)), 0));
    const month = new Date().toISOString().slice(0, 7);
    return done({
      totalIncome,
      totalExpenses,
      totalBalance,
      totalReceivables,
      totalPayables,
      accounts: store.accounts,
      monthlySeries: [
        { month: '2026-10', income: 68400, expense: 42100 },
        { month: '2026-11', income: 84200, expense: 51800 },
        { month, income: totalIncome, expense: totalExpenses },
      ],
    });
  }
  if (pathname === '/finance/receivables') {
    return done(
      store.sales
        .filter((s) => s.paymentStatus !== 'PAID' && s.status !== 'CANCELLED')
        .map((s) => ({ ...s, balanceDue: round2(parseFloat(s.totalAmount) - parseFloat(s.paidAmount)) })),
    );
  }
  if (pathname === '/finance/payables') {
    return done(
      store.purchases
        .filter((p) => p.paymentStatus !== 'PAID')
        .map((p) => ({ ...p, balanceDue: round2(parseFloat(p.totalAmount) - parseFloat(p.paidAmount)) })),
    );
  }
  if (pathname === '/accounts' && method === 'GET') return done(store.accounts);
  if (pathname === '/accounts' && method === 'POST') {
    const acc = {
      id: uid('acc'),
      name: body.name,
      type: body.type || 'BANK',
      bankName: body.bankName || null,
      accountNumber: body.accountNumber || null,
      balance: Number(body.balance || 0).toFixed(2),
    };
    store.accounts.push(acc);
    saveDemoStore(store);
    return done(acc);
  }
  if (pathname === '/expense-categories') return done(store.expenseCategories);
  if (pathname === '/expenses' && method === 'GET') return done(paginate(store.expenses, 1, 50));
  if (pathname === '/expenses' && method === 'POST') {
    const cat = store.expenseCategories.find((c) => c.id === body.categoryId);
    const acc = store.accounts.find((a) => a.id === body.accountId);
    const amt = Number(body.amount);
    const exp = {
      id: uid('exp'),
      expenseNumber: docNo('EXP', store.expenses.length + 1),
      categoryId: body.categoryId,
      category: cat,
      accountId: body.accountId,
      account: acc,
      amount: amt.toFixed(2),
      expenseDate: new Date().toISOString().slice(0, 10),
      payee: body.payee || null,
      notes: body.notes || null,
    };
    if (acc) {
      acc.balance = round2(parseFloat(acc.balance) - amt).toFixed(2);
      store.transactions.unshift({
        id: uid('tx'),
        accountId: acc.id,
        account: acc,
        type: 'EXPENSE',
        amount: (-amt).toFixed(2),
        balanceAfter: acc.balance,
        description: `Expense ${exp.expenseNumber}`,
        createdAt: new Date().toISOString(),
      });
    }
    store.expenses.unshift(exp);
    addAudit(store, 'CREATE_EXPENSE', 'Expense', exp.id, { amount: amt });
    saveDemoStore(store);
    return done(exp);
  }
  if (pathname === '/transactions') return done(paginate(store.transactions, 1, 50));

  // ── REPORTS ───────────────────────────────────────────
  if (pathname === '/reports/sales') {
    const from = params.get('from') || '';
    const to = params.get('to') || '';
    const rows = store.sales.filter((s) => {
      if (from && s.saleDate < from) return false;
      if (to && s.saleDate > to) return false;
      return s.status !== 'CANCELLED';
    });
    const totalRevenue = round2(rows.reduce((s, r) => s + parseFloat(r.totalAmount), 0));
    const totalCollected = round2(rows.reduce((s, r) => s + parseFloat(r.paidAmount), 0));
    const byDate = new Map<string, { date: string; revenue: number; orders: number }>();
    for (const r of rows) {
      const cur = byDate.get(r.saleDate) || { date: r.saleDate, revenue: 0, orders: 0 };
      cur.revenue = round2(cur.revenue + parseFloat(r.totalAmount));
      cur.orders += 1;
      byDate.set(r.saleDate, cur);
    }
    return done({
      summary: {
        orderCount: rows.length,
        totalRevenue,
        totalCollected,
        totalDue: round2(totalRevenue - totalCollected),
      },
      series: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
      rows,
    });
  }
  if (pathname === '/reports/purchases') {
    const totalAmount = round2(store.purchases.reduce((s, p) => s + parseFloat(p.totalAmount), 0));
    const totalPaid = round2(store.purchases.reduce((s, p) => s + parseFloat(p.paidAmount), 0));
    return done({
      summary: {
        orderCount: store.purchases.length,
        totalAmount,
        totalPaid,
        totalPayable: round2(totalAmount - totalPaid),
      },
      rows: store.purchases,
    });
  }
  if (pathname === '/reports/inventory') {
    const rows = store.stockBalances.map((b) => {
      const f = findVariant(store, b.variantId);
      return {
        id: b.id,
        sku: f?.v.sku,
        productName: f?.p.name,
        size: f?.v.size,
        colour: f?.v.colour,
        quantityOnHand: b.quantityOnHand,
        costValue: round2(b.quantityOnHand * parseFloat(f?.v.costPrice || '0')),
      };
    });
    const totalUnits = rows.reduce((s, r) => s + r.quantityOnHand, 0);
    const totalCostValue = round2(rows.reduce((s, r) => s + r.costValue, 0));
    const totalRetailValue = round2(
      store.stockBalances.reduce((s, b) => {
        const f = findVariant(store, b.variantId);
        return s + b.quantityOnHand * parseFloat(f?.v.sellingPrice || '0');
      }, 0),
    );
    return done({
      summary: { skuCount: rows.length, totalUnits, totalCostValue, totalRetailValue },
      rows,
    });
  }
  if (pathname === '/reports/financial') {
    const revenue = round2(store.sales.reduce((s, o) => s + parseFloat(o.totalAmount), 0));
    const expenses = round2(store.expenses.reduce((s, e) => s + parseFloat(e.amount), 0));
    const estimatedCogs = round2(
      store.sales.reduce((s, o) => {
        return s + (o.items || []).reduce((cs: number, it: any) => cs + it.quantity * parseFloat(it.unitCostSnapshot), 0);
      }, 0),
    );
    return done({
      summary: {
        revenue,
        estimatedCogs,
        expenses,
        netProfitEstimate: round2(revenue - estimatedCogs - expenses),
        note: 'Demo mode estimate computed client-side from fictional KidFit sample transactions.',
      },
      expenses: store.expenses,
    });
  }
  if (pathname === '/reports/products') {
    const map = new Map<string, any>();
    for (const s of store.sales) {
      for (const it of s.items || []) {
        const cur = map.get(it.skuSnapshot) || {
          sku: it.skuSnapshot,
          productName: it.productNameSnapshot,
          unitsSold: 0,
          revenue: 0,
          grossMargin: 0,
        };
        cur.unitsSold += it.quantity;
        const rev = parseFloat(it.lineTotal);
        const cost = it.quantity * parseFloat(it.unitCostSnapshot);
        cur.revenue = round2(cur.revenue + rev);
        cur.grossMargin = round2(cur.grossMargin + (rev - cost));
        map.set(it.skuSnapshot, cur);
      }
    }
    return done(Array.from(map.values()).sort((a, b) => b.revenue - a.revenue));
  }

  // ── ADMIN ─────────────────────────────────────────────
  if (pathname === '/users' && method === 'GET') return done(store.users);
  if (pathname === '/users' && method === 'POST') {
    const role = store.roles.find((r) => r.id === body.roleId) || store.roles[2];
    const u = {
      id: uid('usr'),
      name: body.name,
      email: body.email,
      phone: body.phone || null,
      status: 'ACTIVE',
      role,
      lastLoginAt: null,
      createdAt: new Date().toISOString(),
    };
    store.users.unshift(u);
    addAudit(store, 'CREATE_USER', 'User', u.id, { email: u.email, role: role.name });
    saveDemoStore(store);
    return done(u);
  }
  const userMatch = pathname.match(/^\/users\/([^/]+)$/);
  if (userMatch && method === 'PATCH') {
    const u = store.users.find((x) => x.id === userMatch[1]);
    if (u) {
      Object.assign(u, body);
      saveDemoStore(store);
    }
    return done(u);
  }
  if (pathname === '/roles') return done(store.roles);
  if (pathname === '/settings' && method === 'GET') return done(store.settings);
  if (pathname === '/settings' && method === 'PATCH') {
    Object.assign(store.settings, body);
    addAudit(store, 'UPDATE_SETTINGS', 'BusinessSetting', 'default');
    saveDemoStore(store);
    return done(store.settings);
  }
  if (pathname === '/notifications' && method === 'GET') return done(store.notifications);
  if (pathname === '/notifications/read-all' && method === 'POST') {
    store.notifications.forEach((n) => {
      n.isRead = true;
    });
    saveDemoStore(store);
    return done({ success: true });
  }
  if (pathname === '/audit-logs') return done(paginate(store.auditLogs, 1, 30));

  throw new Error(`Unhandled demo route: ${method} ${pathname}`);
}

export function demoDownloadCsv(urlPath: string, filename: string) {
  const store = loadDemoStore();
  let csv = '';
  if (urlPath.includes('customers')) {
    csv = [
      'Code,Name,Phone,Email,Status',
      ...store.customers.map((c) => `${c.code},"${c.name}","${c.phone || ''}","${c.email || ''}",${c.status}`),
    ].join('\r\n');
  } else {
    csv = [
      'Invoice,Date,Customer,Status,Payment,Total,Paid',
      ...store.sales.map((s) => `${s.invoiceNumber},${s.saleDate},"${s.customerNameSnapshot}",${s.status},${s.paymentStatus},${s.totalAmount},${s.paidAmount}`),
    ].join('\r\n');
  }
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
