import { DEMO_STORE_KEY } from './config';

export interface DemoStore {
  demoUser: {
    id: string;
    name: string;
    email: string;
    phone: string;
    roleId: string;
    roleName: string;
    permissions: string[];
  };
  roles: any[];
  users: any[];
  customers: any[];
  suppliers: any[];
  categories: any[];
  products: any[];
  locations: any[];
  stockBalances: any[];
  stockMovements: any[];
  purchases: any[];
  sales: any[];
  returns: any[];
  accounts: any[];
  expenseCategories: any[];
  expenses: any[];
  payments: any[];
  transactions: any[];
  notifications: any[];
  auditLogs: any[];
  settings: any;
}

const ALL_DEMO_PERMISSIONS = [
  'dashboard:view',
  'customers:read', 'customers:write',
  'suppliers:read', 'suppliers:write',
  'products:read', 'products:write',
  'purchases:read', 'purchases:write', 'purchases:receive',
  'inventory:read', 'inventory:adjust',
  'sales:read', 'sales:write', 'sales:confirm', 'sales:cancel',
  'returns:read', 'returns:write',
  'accounts:read', 'accounts:write',
  'payments:read', 'payments:write',
  'expenses:read', 'expenses:write',
  'reports:read',
  'users:read', 'users:write', 'roles:manage',
  'settings:read', 'settings:write',
  'audit:read', 'notifications:read',
];

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  return daysAgoIso(days).slice(0, 10);
}

export function round2(v: number | string): number {
  const n = typeof v === 'string' ? parseFloat(v) : v;
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function createInitialDemoStore(): DemoStore {
  const roles = [
    {
      id: 'role-owner',
      name: 'OWNER',
      description: 'Full business access across operations, finance, staff and settings.',
      permissions: ALL_DEMO_PERMISSIONS.map((k) => ({ key: k })),
    },
    {
      id: 'role-manager',
      name: 'MANAGER',
      description: 'Daily store operations, inventory, orders, purchases and reports.',
      permissions: ALL_DEMO_PERMISSIONS.filter((k) => !['roles:manage', 'settings:write'].includes(k)).map((k) => ({ key: k })),
    },
    {
      id: 'role-sales',
      name: 'SALES_STAFF',
      description: 'Customers, sales/orders, invoices, returns and customer payments.',
      permissions: ['dashboard:view', 'customers:read', 'customers:write', 'products:read', 'inventory:read', 'sales:read', 'sales:write', 'sales:confirm', 'returns:read', 'returns:write', 'payments:read', 'payments:write', 'notifications:read'].map((k) => ({ key: k })),
    },
    {
      id: 'role-inventory',
      name: 'INVENTORY_STAFF',
      description: 'Products, goods receiving, stock balances and adjustments.',
      permissions: ['dashboard:view', 'products:read', 'products:write', 'purchases:read', 'purchases:receive', 'inventory:read', 'inventory:adjust', 'notifications:read'].map((k) => ({ key: k })),
    },
    {
      id: 'role-accountant',
      name: 'ACCOUNTANT',
      description: 'Accounts, expenses, receivables, payables and financial reports.',
      permissions: ['dashboard:view', 'customers:read', 'suppliers:read', 'sales:read', 'purchases:read', 'accounts:read', 'accounts:write', 'payments:read', 'payments:write', 'expenses:read', 'expenses:write', 'reports:read', 'notifications:read'].map((k) => ({ key: k })),
    },
    {
      id: 'role-readonly',
      name: 'READ_ONLY',
      description: 'View-only access to dashboards, catalogues and reports.',
      permissions: ['dashboard:view', 'customers:read', 'suppliers:read', 'products:read', 'inventory:read', 'sales:read', 'purchases:read', 'reports:read', 'notifications:read'].map((k) => ({ key: k })),
    },
  ];

  const demoUser = {
    id: 'usr-demo-owner',
    name: 'Arshad Khan (Demo)',
    email: 'demo@kidfit-suite.example',
    phone: '+91 98000 00001',
    roleId: 'role-owner',
    roleName: 'OWNER',
    permissions: ALL_DEMO_PERMISSIONS,
  };

  const users = [
    {
      id: 'usr-demo-owner',
      name: 'Arshad Khan (Demo)',
      email: 'demo@kidfit-suite.example',
      phone: '+91 98000 00001',
      status: 'ACTIVE',
      role: roles[0],
      lastLoginAt: daysAgoIso(0),
      createdAt: daysAgoIso(120),
    },
    {
      id: 'usr-demo-mgr',
      name: 'Priya Nair',
      email: 'priya.demo@kidfit-suite.example',
      phone: '+91 98000 00002',
      status: 'ACTIVE',
      role: roles[1],
      lastLoginAt: daysAgoIso(1),
      createdAt: daysAgoIso(95),
    },
    {
      id: 'usr-demo-sales',
      name: 'Rohan Verma',
      email: 'rohan.demo@kidfit-suite.example',
      phone: '+91 98000 00003',
      status: 'ACTIVE',
      role: roles[2],
      lastLoginAt: daysAgoIso(0),
      createdAt: daysAgoIso(80),
    },
    {
      id: 'usr-demo-inv',
      name: 'Kiran Desai',
      email: 'kiran.demo@kidfit-suite.example',
      phone: '+91 98000 00004',
      status: 'ACTIVE',
      role: roles[3],
      lastLoginAt: daysAgoIso(2),
      createdAt: daysAgoIso(65),
    },
    {
      id: 'usr-demo-acc',
      name: 'Meera Joshi',
      email: 'meera.demo@kidfit-suite.example',
      phone: '+91 98000 00005',
      status: 'ACTIVE',
      role: roles[4],
      lastLoginAt: daysAgoIso(1),
      createdAt: daysAgoIso(50),
    },
  ];

  const locations = [
    { id: 'loc-main', code: 'MAIN', name: 'Indiranagar Flagship Store', address: '42 Sample Ave, Bengaluru', isDefault: true },
  ];

  const categories = [
    { id: 'cat-boys', name: 'Boys Wear', slug: 'boys-wear', description: 'Everyday & occasion wear for boys' },
    { id: 'cat-girls', name: 'Girls Wear', slug: 'girls-wear', description: 'Dresses, sets and festive styles for girls' },
    { id: 'cat-baby', name: 'Baby Wear', slug: 'baby-wear', description: 'Ultra-soft organic essentials for infants' },
    { id: 'cat-school', name: 'School Uniform', slug: 'school-uniform', description: 'Durable cotton polo & uniform sets' },
    { id: 'cat-winter', name: 'Winter Wear', slug: 'winter-wear', description: 'Jackets, fleece & warm layering' },
  ];

  const rawProducts = [
    {
      id: 'prod-1',
      name: 'Kids Organic Cotton T-Shirt',
      categoryId: 'cat-boys',
      material: '100% Organic Cotton',
      season: 'All Season',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-1a', sku: 'KF-TSH-4Y-GRN', size: '4Y', colour: 'Forest Green', costPrice: '240.00', sellingPrice: '499.00', mrp: '699.00', reorderLevel: 10, qty: 46 },
        { id: 'var-1b', sku: 'KF-TSH-6Y-GRN', size: '6Y', colour: 'Forest Green', costPrice: '250.00', sellingPrice: '529.00', mrp: '749.00', reorderLevel: 10, qty: 6 },
        { id: 'var-1c', sku: 'KF-TSH-8Y-NVY', size: '8Y', colour: 'Navy Blue', costPrice: '260.00', sellingPrice: '549.00', mrp: '749.00', reorderLevel: 8, qty: 31 },
      ],
    },
    {
      id: 'prod-2',
      name: 'Girls Floral Summer Dress',
      categoryId: 'cat-girls',
      material: 'Cotton Poplin',
      season: 'Summer',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-2a', sku: 'KF-DRS-4Y-BRG', size: '4Y', colour: 'Burgundy', costPrice: '420.00', sellingPrice: '899.00', mrp: '1199.00', reorderLevel: 8, qty: 22 },
        { id: 'var-2b', sku: 'KF-DRS-6Y-BLS', size: '6Y', colour: 'Soft Blush', costPrice: '440.00', sellingPrice: '949.00', mrp: '1299.00', reorderLevel: 8, qty: 5 },
      ],
    },
    {
      id: 'prod-3',
      name: 'Quilted Winter Jacket',
      categoryId: 'cat-winter',
      material: 'Poly Fleece',
      season: 'Winter',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-3a', sku: 'KF-JKT-6Y-MUS', size: '6Y', colour: 'Warm Gold', costPrice: '680.00', sellingPrice: '1399.00', mrp: '1899.00', reorderLevel: 6, qty: 14 },
        { id: 'var-3b', sku: 'KF-JKT-8Y-OLI', size: '8Y', colour: 'Olive Green', costPrice: '720.00', sellingPrice: '1499.00', mrp: '1999.00', reorderLevel: 6, qty: 0 },
      ],
    },
    {
      id: 'prod-4',
      name: 'School Uniform Polo Set',
      categoryId: 'cat-school',
      material: 'Cotton Blend',
      season: 'All Season',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-4a', sku: 'KF-UNI-6Y-WHT', size: '6Y', colour: 'White/Navy', costPrice: '350.00', sellingPrice: '699.00', mrp: '899.00', reorderLevel: 15, qty: 58 },
        { id: 'var-4b', sku: 'KF-UNI-10Y-WHT', size: '10Y', colour: 'White/Navy', costPrice: '380.00', sellingPrice: '749.00', mrp: '949.00', reorderLevel: 12, qty: 34 },
      ],
    },
    {
      id: 'prod-5',
      name: 'Baby Soft Romper Pack (2-Pc)',
      categoryId: 'cat-baby',
      material: 'Combed Cotton',
      season: 'All Season',
      taxRate: '5.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-5a', sku: 'KF-RMP-06M-IVR', size: '0-6M', colour: 'Warm Ivory', costPrice: '290.00', sellingPrice: '599.00', mrp: '799.00', reorderLevel: 8, qty: 27 },
        { id: 'var-5b', sku: 'KF-RMP-12M-BLS', size: '6-12M', colour: 'Blush Pink', costPrice: '300.00', sellingPrice: '629.00', mrp: '849.00', reorderLevel: 8, qty: 4 },
      ],
    },
    {
      id: 'prod-6',
      name: 'Festive Kurta Pyjama Set',
      categoryId: 'cat-boys',
      material: 'Silk Cotton',
      season: 'Festive',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-6a', sku: 'KF-KRT-5Y-BRG', size: '5Y', colour: 'Royal Burgundy', costPrice: '510.00', sellingPrice: '1199.00', mrp: '1599.00', reorderLevel: 6, qty: 18 },
        { id: 'var-6b', sku: 'KF-KRT-7Y-IVR', size: '7Y', colour: 'Ivory Gold', costPrice: '540.00', sellingPrice: '1299.00', mrp: '1699.00', reorderLevel: 6, qty: 15 },
      ],
    },
    {
      id: 'prod-7',
      name: 'Girls Pleated Party Skirt',
      categoryId: 'cat-girls',
      material: 'Twill Cotton',
      season: 'All Season',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-7a', sku: 'KF-SKT-6Y-GRN', size: '6Y', colour: 'Emerald', costPrice: '310.00', sellingPrice: '699.00', mrp: '949.00', reorderLevel: 6, qty: 19 },
        { id: 'var-7b', sku: 'KF-SKT-8Y-BRG', size: '8Y', colour: 'Burgundy', costPrice: '320.00', sellingPrice: '729.00', mrp: '999.00', reorderLevel: 6, qty: 12 },
      ],
    },
    {
      id: 'prod-8',
      name: 'Knitted Fleece Hoodie',
      categoryId: 'cat-winter',
      material: 'Brushed Fleece',
      season: 'Winter',
      taxRate: '12.00',
      brand: 'KidFit',
      status: 'ACTIVE',
      variants: [
        { id: 'var-8a', sku: 'KF-HDY-4Y-GRY', size: '4Y', colour: 'Heather Grey', costPrice: '460.00', sellingPrice: '999.00', mrp: '1399.00', reorderLevel: 8, qty: 21 },
        { id: 'var-8b', sku: 'KF-HDY-8Y-BRG', size: '8Y', colour: 'Burgundy', costPrice: '490.00', sellingPrice: '1099.00', mrp: '1499.00', reorderLevel: 8, qty: 16 },
      ],
    },
  ];

  const stockBalances: any[] = [];
  const products = rawProducts.map((p) => {
    const category = categories.find((c) => c.id === p.categoryId) || null;
    const variants = p.variants.map((v) => {
      stockBalances.push({
        id: `bal-${v.id}`,
        variantId: v.id,
        locationId: 'loc-main',
        quantityOnHand: v.qty,
        quantityDamaged: 0,
        updatedAt: daysAgoIso(2),
      });
      return {
        id: v.id,
        productId: p.id,
        sku: v.sku,
        barcode: `8901000${v.id.replace(/\D/g, '') || '1'}09`,
        size: v.size,
        colour: v.colour,
        costPrice: v.costPrice,
        sellingPrice: v.sellingPrice,
        mrp: v.mrp,
        reorderLevel: v.reorderLevel,
        status: 'ACTIVE',
      };
    });
    return {
      id: p.id,
      name: p.name,
      categoryId: p.categoryId,
      category,
      brand: p.brand,
      material: p.material,
      season: p.season,
      taxRate: p.taxRate,
      description: `${p.name} crafted with ${p.material.toLowerCase()} for everyday comfort.`,
      status: p.status,
      variants,
      createdAt: daysAgoIso(60),
    };
  });

  const customers = [
    { id: 'cust-1', code: 'CUST-0001', name: 'Aarav Sharma', phone: '+91 90001 11001', email: 'aarav.sample@example.com', childSizePreference: '4Y-6Y', billingAddress: 'Indiranagar, Bengaluru', status: 'ACTIVE', createdAt: daysAgoIso(90) },
    { id: 'cust-2', code: 'CUST-0002', name: 'Diya Patel', phone: '+91 90001 11002', email: 'diya.sample@example.com', childSizePreference: '6Y', billingAddress: 'Koramangala, Bengaluru', status: 'ACTIVE', createdAt: daysAgoIso(78) },
    { id: 'cust-3', code: 'CUST-0003', name: 'Ishaan Singh', phone: '+91 90001 11003', email: 'ishaan.sample@example.com', childSizePreference: '8Y', billingAddress: 'HSR Layout, Bengaluru', status: 'ACTIVE', createdAt: daysAgoIso(65) },
    { id: 'cust-4', code: 'CUST-0004', name: 'Sara Khan', phone: '+91 90001 11004', email: 'sara.sample@example.com', childSizePreference: '0-12M', billingAddress: 'Whitefield, Bengaluru', status: 'ACTIVE', createdAt: daysAgoIso(52) },
    { id: 'cust-5', code: 'CUST-0005', name: 'Reyansh Mehta', phone: '+91 90001 11005', email: 'reyansh.sample@example.com', childSizePreference: '10Y', billingAddress: 'Jayanagar, Bengaluru', status: 'ACTIVE', createdAt: daysAgoIso(40) },
    { id: 'cust-6', code: 'CUST-0006', name: 'Ananya Rao', phone: '+91 90001 11006', email: 'ananya.sample@example.com', childSizePreference: '5Y-6Y', billingAddress: 'Bandra West, Mumbai', status: 'ACTIVE', createdAt: daysAgoIso(32) },
    { id: 'cust-7', code: 'CUST-0007', name: 'Kabir Malhotra', phone: '+91 90001 11007', email: 'kabir.sample@example.com', childSizePreference: '7Y-8Y', billingAddress: 'Koregaon Park, Pune', status: 'ACTIVE', createdAt: daysAgoIso(24) },
    { id: 'cust-8', code: 'CUST-0008', name: 'Meera Krishnan', phone: '+91 90001 11008', email: 'meera.sample@example.com', childSizePreference: '4Y', billingAddress: 'Adyar, Chennai', status: 'ACTIVE', createdAt: daysAgoIso(18) },
    { id: 'cust-9', code: 'CUST-0009', name: 'Vivaan Gupta', phone: '+91 90001 11009', email: 'vivaan.sample@example.com', childSizePreference: '6Y', billingAddress: 'Gachibowli, Hyderabad', status: 'ACTIVE', createdAt: daysAgoIso(12) },
    { id: 'cust-10', code: 'CUST-0010', name: 'Nisha Kapoor', phone: '+91 90001 11010', email: 'nisha.sample@example.com', childSizePreference: '0-6M', billingAddress: 'DLF Phase 4, Gurugram', status: 'INACTIVE', createdAt: daysAgoIso(9) },
  ];

  const suppliers = [
    { id: 'sup-1', code: 'SUP-0001', businessName: 'ABC Textiles Pvt Ltd', contactPerson: 'Vikram Rao', phone: '+91 91000 22001', email: 'orders@abctextiles.example.com', taxId: '29AABCA1234F1Z2', paymentTerms: 'Net 30', address: 'Tiruppur, Tamil Nadu', status: 'ACTIVE' },
    { id: 'sup-2', code: 'SUP-0002', businessName: 'Kids Fashion Co.', contactPerson: 'Neha Kapoor', phone: '+91 91000 22002', email: 'supply@kidsfashion.example.com', taxId: '27AADCK5678L1Z9', paymentTerms: 'Net 15', address: 'Mumbai, Maharashtra', status: 'ACTIVE' },
    { id: 'sup-3', code: 'SUP-0003', businessName: 'Bright Looms Tiruppur', contactPerson: 'Suresh Babu', phone: '+91 91000 22003', email: 'sales@brightlooms.example.com', taxId: '33AAECB9012M1Z4', paymentTerms: '50% Advance', address: 'Tiruppur, Tamil Nadu', status: 'ACTIVE' },
    { id: 'sup-4', code: 'SUP-0004', businessName: 'LoomCraft Organic Mills', contactPerson: 'Deepak Nair', phone: '+91 91000 22004', email: 'b2b@loomcraft.example.com', taxId: '29AABCL3456Q1Z7', paymentTerms: 'Net 45', address: 'Coimbatore, Tamil Nadu', status: 'ACTIVE' },
  ];

  const accounts = [
    { id: 'acc-cash', name: 'Cash Drawer', type: 'CASH', balance: '64250.00', bankName: null, accountNumber: null },
    { id: 'acc-hdfc', name: 'HDFC Business Bank', type: 'BANK', balance: '312800.00', bankName: 'HDFC Bank', accountNumber: 'XXXX-8842' },
    { id: 'acc-upi', name: 'ICICI UPI Settlement', type: 'WALLET', balance: '86400.00', bankName: 'ICICI Bank', accountNumber: 'XXXX-4190' },
  ];

  const expenseCategories = [
    { id: 'ec-rent', name: 'Store Rent' },
    { id: 'ec-salary', name: 'Staff Salaries' },
    { id: 'ec-util', name: 'Utilities & Internet' },
    { id: 'ec-pack', name: 'Packaging & Shipping' },
    { id: 'ec-mkt', name: 'Marketing & Photoshoots' },
  ];

  const findVar = (vid: string) => {
    for (const p of products) {
      const v = p.variants.find((x: any) => x.id === vid);
      if (v) return { v, p };
    }
    return { v: products[0].variants[0], p: products[0] };
  };

  const makeSale = (
    id: string,
    invoiceNumber: string,
    custId: string,
    daysAgo: number,
    status: string,
    paymentStatus: string,
    lines: { vid: string; qty: number }[],
  ) => {
    const cust = customers.find((c) => c.id === custId)!;
    let subtotal = 0;
    let taxAmount = 0;
    const items = lines.map((l, i) => {
      const { v, p } = findVar(l.vid);
      const base = round2(parseFloat(v.sellingPrice) * l.qty);
      const rate = parseFloat(p.taxRate);
      const tax = round2((base * rate) / 100);
      subtotal += base;
      taxAmount += tax;
      return {
        id: `${id}-it-${i}`,
        variantId: v.id,
        productNameSnapshot: p.name,
        skuSnapshot: v.sku,
        quantity: l.qty,
        unitPrice: v.sellingPrice,
        unitCostSnapshot: v.costPrice,
        discountAmount: '0.00',
        taxRate: p.taxRate,
        lineTotal: round2(base + tax).toFixed(2),
      };
    });
    const total = Math.round(subtotal + taxAmount);
    const paid =
      paymentStatus === 'PAID'
        ? total
        : paymentStatus === 'PARTIAL'
          ? Math.round(total * 0.5)
          : 0;
    return {
      id,
      invoiceNumber,
      customerId: cust.id,
      customer: cust,
      customerNameSnapshot: cust.name,
      locationId: 'loc-main',
      saleDate: daysAgoDate(daysAgo),
      status,
      paymentStatus,
      stockDeducted: status !== 'DRAFT' && status !== 'CANCELLED',
      subtotal: round2(subtotal).toFixed(2),
      discountAmount: '0.00',
      taxAmount: round2(taxAmount).toFixed(2),
      shippingAmount: '0.00',
      roundingAmount: round2(total - (subtotal + taxAmount)).toFixed(2),
      totalAmount: total.toFixed(2),
      paidAmount: paid.toFixed(2),
      items,
      createdAt: daysAgoIso(daysAgo),
    };
  };

  const sales = [
    makeSale('sale-1', 'INV-2026-0101', 'cust-1', 12, 'DELIVERED', 'PAID', [{ vid: 'var-1a', qty: 4 }, { vid: 'var-4a', qty: 2 }]),
    makeSale('sale-2', 'INV-2026-0102', 'cust-2', 10, 'DELIVERED', 'PAID', [{ vid: 'var-2a', qty: 3 }, { vid: 'var-7a', qty: 2 }]),
    makeSale('sale-3', 'INV-2026-0103', 'cust-6', 9, 'DELIVERED', 'PAID', [{ vid: 'var-6a', qty: 2 }, { vid: 'var-6b', qty: 2 }]),
    makeSale('sale-4', 'INV-2026-0104', 'cust-3', 7, 'DELIVERED', 'PAID', [{ vid: 'var-3a', qty: 2 }, { vid: 'var-8b', qty: 2 }]),
    makeSale('sale-5', 'INV-2026-0105', 'cust-4', 6, 'DELIVERED', 'PAID', [{ vid: 'var-5a', qty: 5 }, { vid: 'var-5b', qty: 2 }]),
    makeSale('sale-6', 'INV-2026-0106', 'cust-5', 5, 'SHIPPED', 'PARTIAL', [{ vid: 'var-4b', qty: 4 }, { vid: 'var-1c', qty: 3 }]),
    makeSale('sale-7', 'INV-2026-0107', 'cust-7', 3, 'SHIPPED', 'PAID', [{ vid: 'var-8a', qty: 3 }, { vid: 'var-1a', qty: 4 }]),
    makeSale('sale-8', 'INV-2026-0108', 'cust-8', 2, 'PROCESSING', 'PAID', [{ vid: 'var-2b', qty: 3 }, { vid: 'var-7b', qty: 2 }]),
    makeSale('sale-9', 'INV-2026-0109', 'cust-9', 1, 'CONFIRMED', 'PARTIAL', [{ vid: 'var-6a', qty: 3 }, { vid: 'var-3a', qty: 1 }]),
    makeSale('sale-10', 'INV-2026-0110', 'cust-1', 0, 'CONFIRMED', 'UNPAID', [{ vid: 'var-1b', qty: 4 }, { vid: 'var-4a', qty: 3 }]),
  ];

  const purchases = [
    {
      id: 'po-1',
      poNumber: 'PO-2026-0041',
      supplierId: 'sup-1',
      supplier: suppliers[0],
      locationId: 'loc-main',
      orderDate: daysAgoDate(18),
      status: 'RECEIVED',
      paymentStatus: 'PAID',
      subtotal: '19200.00',
      taxAmount: '2304.00',
      totalAmount: '21504.00',
      paidAmount: '21504.00',
      items: [
        { id: 'poi-1a', variantId: 'var-1a', orderedQty: 50, receivedQty: 50, damagedQty: 0, unitCost: '240.00', taxRate: '12.00', variant: { ...findVar('var-1a').v, product: { name: findVar('var-1a').p.name } } },
        { id: 'poi-1b', variantId: 'var-1b', orderedQty: 28, receivedQty: 28, damagedQty: 0, unitCost: '250.00', taxRate: '12.00', variant: { ...findVar('var-1b').v, product: { name: findVar('var-1b').p.name } } },
      ],
      createdAt: daysAgoIso(18),
    },
    {
      id: 'po-2',
      poNumber: 'PO-2026-0042',
      supplierId: 'sup-2',
      supplier: suppliers[1],
      locationId: 'loc-main',
      orderDate: daysAgoDate(8),
      status: 'PARTIALLY_RECEIVED',
      paymentStatus: 'PARTIAL',
      subtotal: '22000.00',
      taxAmount: '2640.00',
      totalAmount: '24640.00',
      paidAmount: '12320.00',
      items: [
        { id: 'poi-2a', variantId: 'var-2b', orderedQty: 30, receivedQty: 15, damagedQty: 0, unitCost: '440.00', taxRate: '12.00', variant: { ...findVar('var-2b').v, product: { name: findVar('var-2b').p.name } } },
        { id: 'poi-2b', variantId: 'var-2a', orderedQty: 20, receivedQty: 20, damagedQty: 0, unitCost: '420.00', taxRate: '12.00', variant: { ...findVar('var-2a').v, product: { name: findVar('var-2a').p.name } } },
      ],
      createdAt: daysAgoIso(8),
    },
    {
      id: 'po-3',
      poNumber: 'PO-2026-0043',
      supplierId: 'sup-3',
      supplier: suppliers[2],
      locationId: 'loc-main',
      orderDate: daysAgoDate(2),
      status: 'ORDERED',
      paymentStatus: 'UNPAID',
      subtotal: '14400.00',
      taxAmount: '1728.00',
      totalAmount: '16128.00',
      paidAmount: '0.00',
      items: [
        { id: 'poi-3a', variantId: 'var-3b', orderedQty: 20, receivedQty: 0, damagedQty: 0, unitCost: '720.00', taxRate: '12.00', variant: { ...findVar('var-3b').v, product: { name: findVar('var-3b').p.name } } },
      ],
      createdAt: daysAgoIso(2),
    },
  ];

  const expenses = [
    { id: 'exp-1', expenseNumber: 'EXP-2026-001', categoryId: 'ec-rent', category: expenseCategories[0], accountId: 'acc-hdfc', account: accounts[1], amount: '35000.00', expenseDate: daysAgoDate(15), payee: 'Indiranagar Retail Spaces', notes: 'Monthly store rent' },
    { id: 'exp-2', expenseNumber: 'EXP-2026-002', categoryId: 'ec-salary', category: expenseCategories[1], accountId: 'acc-hdfc', account: accounts[1], amount: '42000.00', expenseDate: daysAgoDate(12), payee: 'Store Operations Team', notes: 'Staff payroll' },
    { id: 'exp-3', expenseNumber: 'EXP-2026-003', categoryId: 'ec-mkt', category: expenseCategories[4], accountId: 'acc-upi', account: accounts[2], amount: '8500.00', expenseDate: daysAgoDate(7), payee: 'LensCraft Studio', notes: 'Winter catalogue photoshoot' },
    { id: 'exp-4', expenseNumber: 'EXP-2026-004', categoryId: 'ec-pack', category: expenseCategories[3], accountId: 'acc-cash', account: accounts[0], amount: '4200.00', expenseDate: daysAgoDate(3), payee: 'EcoPack Solutions', notes: 'Garment boxes & tissue wraps' },
    { id: 'exp-5', expenseNumber: 'EXP-2026-005', categoryId: 'ec-util', category: expenseCategories[2], accountId: 'acc-upi', account: accounts[2], amount: '3850.00', expenseDate: daysAgoDate(1), payee: 'FiberNet & Electricity', notes: 'Monthly store utilities' },
  ];

  const returns = [
    {
      id: 'ret-1',
      returnNumber: 'RET-2026-001',
      saleId: 'sale-2',
      sale: { invoiceNumber: 'INV-2026-0102' },
      reason: 'Size mismatch (requested larger size)',
      disposition: 'RESTOCK',
      refundAmount: '1006.88',
      inspected: true,
      createdAt: daysAgoIso(4),
      items: [],
    },
  ];

  const stockMovements = [
    { id: 'mov-1', variantId: 'var-1a', type: 'PURCHASE_RECEIPT', quantityDelta: 50, balanceAfter: 50, reason: 'Goods receipt for PO-2026-0041', actor: { name: 'Kiran Desai' }, createdAt: daysAgoIso(14) },
    { id: 'mov-2', variantId: 'var-1a', type: 'SALE', quantityDelta: -4, balanceAfter: 46, reason: 'Order confirmed: INV-2026-0101', actor: { name: 'Rohan Verma' }, createdAt: daysAgoIso(12) },
    { id: 'mov-3', variantId: 'var-2a', type: 'SALE', quantityDelta: -3, balanceAfter: 22, reason: 'Order confirmed: INV-2026-0102', actor: { name: 'Rohan Verma' }, createdAt: daysAgoIso(10) },
    { id: 'mov-4', variantId: 'var-2b', type: 'PURCHASE_RECEIPT', quantityDelta: 15, balanceAfter: 15, reason: 'Partial receipt for PO-2026-0042', actor: { name: 'Kiran Desai' }, createdAt: daysAgoIso(6) },
    { id: 'mov-5', variantId: 'var-6a', type: 'SALE', quantityDelta: -3, balanceAfter: 18, reason: 'Order confirmed: INV-2026-0109', actor: { name: 'Rohan Verma' }, createdAt: daysAgoIso(1) },
  ];

  const transactions = [
    { id: 'tx-1', accountId: 'acc-hdfc', account: accounts[1], type: 'INCOME', amount: '45800.00', balanceAfter: '398300.00', description: 'Monthly retail sales settlement', createdAt: daysAgoIso(18) },
    { id: 'tx-2', accountId: 'acc-hdfc', account: accounts[1], type: 'EXPENSE', amount: '-35000.00', balanceAfter: '363300.00', description: 'Expense EXP-2026-001 - Store Rent', createdAt: daysAgoIso(15) },
    { id: 'tx-3', accountId: 'acc-hdfc', account: accounts[1], type: 'EXPENSE', amount: '-42000.00', balanceAfter: '321300.00', description: 'Expense EXP-2026-002 - Staff Salaries', createdAt: daysAgoIso(12) },
    { id: 'tx-4', accountId: 'acc-upi', account: accounts[2], type: 'INCOME', amount: '24600.00', balanceAfter: '94900.00', description: 'UPI collections batch #14', createdAt: daysAgoIso(8) },
    { id: 'tx-5', accountId: 'acc-upi', account: accounts[2], type: 'EXPENSE', amount: '-8500.00', balanceAfter: '86400.00', description: 'Expense EXP-2026-003 - Photoshoot', createdAt: daysAgoIso(7) },
    { id: 'tx-6', accountId: 'acc-cash', account: accounts[0], type: 'EXPENSE', amount: '-4200.00', balanceAfter: '64250.00', description: 'Expense EXP-2026-004 - Packaging', createdAt: daysAgoIso(3) },
  ];

  const notifications = [
    { id: 'notif-1', title: 'Low Stock Alert', message: 'Kids Organic Cotton T-Shirt (KF-TSH-6Y-GRN) has 6 units left.', type: 'LOW_STOCK', isRead: false, createdAt: daysAgoIso(1) },
    { id: 'notif-2', title: 'Out of Stock', message: 'Quilted Winter Jacket (KF-JKT-8Y-OLI) is out of stock. PO-2026-0043 is ordered.', type: 'LOW_STOCK', isRead: false, createdAt: daysAgoIso(1) },
    { id: 'notif-3', title: 'New Order Confirmed', message: 'INV-2026-0110 for Aarav Sharma confirmed.', type: 'ORDER', isRead: false, createdAt: daysAgoIso(0) },
  ];

  const auditLogs = [
    { id: 'aud-1', actorName: 'Rohan Verma', action: 'CONFIRM_SALE', entity: 'Sale', entityId: 'sale-10', metadata: { invoiceNumber: 'INV-2026-0110' }, createdAt: daysAgoIso(0) },
    { id: 'aud-2', actorName: 'Kiran Desai', action: 'GOODS_RECEIPT', entity: 'Purchase', entityId: 'po-2', metadata: { poNumber: 'PO-2026-0042', received: 15 }, createdAt: daysAgoIso(1) },
    { id: 'aud-3', actorName: 'Meera Joshi', action: 'CREATE_EXPENSE', entity: 'Expense', entityId: 'exp-5', metadata: { amount: 3850 }, createdAt: daysAgoIso(1) },
    { id: 'aud-4', actorName: 'Priya Nair', action: 'STOCK_ADJUSTMENT', entity: 'ProductVariant', entityId: 'var-1a', metadata: { delta: 4, reason: 'Cycle count verified' }, createdAt: daysAgoIso(2) },
    { id: 'aud-5', actorName: 'Arshad Khan (Demo)', action: 'LOGIN', entity: 'User', entityId: 'usr-demo-owner', metadata: { mode: 'DEMO' }, createdAt: daysAgoIso(0) },
  ];

  const settings = {
    businessName: 'KidFit',
    tagline: 'Little Legend Looks — Stylish, Comfortable, Made for Kids.',
    phone: '+91 98000 00001',
    email: 'hello@kidfit-suite.example',
    address: '42 Sample Avenue, Indiranagar, Bengaluru 560038',
    gstin: '29DEMO00000F1Z5',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD-MM-YYYY',
    invoicePrefix: 'INV',
    purchasePrefix: 'PO',
    defaultTaxRate: '12.00',
    lowStockAlertsEnabled: true,
  };

  return {
    demoUser,
    roles,
    users,
    customers,
    suppliers,
    categories,
    products,
    locations,
    stockBalances,
    stockMovements,
    purchases,
    sales,
    returns,
    accounts,
    expenseCategories,
    expenses,
    payments: [],
    transactions,
    notifications,
    auditLogs,
    settings,
  };
}

export function loadDemoStore(): DemoStore {
  if (typeof window === 'undefined') return createInitialDemoStore();
  const raw = localStorage.getItem(DEMO_STORE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoStore;
    } catch {
      // fall through and re-seed
    }
  }
  const initial = createInitialDemoStore();
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(initial));
  return initial;
}

export function saveDemoStore(store: DemoStore): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
}

export function resetDemoStore(): DemoStore {
  const initial = createInitialDemoStore();
  saveDemoStore(initial);
  return initial;
}
