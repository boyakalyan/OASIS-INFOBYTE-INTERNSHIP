import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { getDb } from './database';
import { env } from './env';

export async function seed(force = false) {
  const db = getDb();

  if (!force) {
    const { rows: existing } = await db.query<{ count: number }>('SELECT COUNT(*) as count FROM users');
    if (existing[0]?.count > 0) {
      return;
    }
  }

  console.log('Seeding ZAAP PIZZA database...');

  const adminPasswordHash = await bcrypt.hash(env.adminPassword, 12);
  const adminId = uuidv4();
  await db.execute(
    `INSERT INTO users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)`,
    [adminId, env.adminEmail, 'ZAAP Kitchen Admin', '9999999999', adminPasswordHash, 'admin']
  );

  const customerPasswordHash = await bcrypt.hash('Customer@123', 12);
  const customerId = uuidv4();
  await db.execute(
    `INSERT INTO users (id, email, name, phone, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)`,
    [customerId, 'demo@customer.com', 'Aarav Sharma', '9876543210', customerPasswordHash, 'customer']
  );

  // Delivery zones (configurable demo zones across Indian cities)
  const zones = [
    { city: 'Bengaluru', area: 'Koramangala', pincode: '560034', estimated_minutes: 25, delivery_fee: 4900 },
    { city: 'Bengaluru', area: 'Indiranagar', pincode: '560038', estimated_minutes: 28, delivery_fee: 4900 },
    { city: 'Bengaluru', area: 'HSR Layout', pincode: '560102', estimated_minutes: 30, delivery_fee: 4900 },
    { city: 'Mumbai', area: 'Bandra West', pincode: '400050', estimated_minutes: 30, delivery_fee: 4900 },
    { city: 'Mumbai', area: 'Andheri West', pincode: '400053', estimated_minutes: 32, delivery_fee: 4900 },
    { city: 'Delhi', area: 'Connaught Place', pincode: '110001', estimated_minutes: 28, delivery_fee: 4900 },
    { city: 'Delhi', area: 'Hauz Khas', pincode: '110016', estimated_minutes: 30, delivery_fee: 4900 },
    { city: 'Hyderabad', area: 'Jubilee Hills', pincode: '500033', estimated_minutes: 30, delivery_fee: 4900 },
    { city: 'Pune', area: 'Koregaon Park', pincode: '411001', estimated_minutes: 27, delivery_fee: 4900 },
  ];

  for (const z of zones) {
    await db.execute(
      `INSERT OR IGNORE INTO delivery_zones (id, city, area, pincode, estimated_minutes, delivery_fee) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), z.city, z.area, z.pincode, z.estimated_minutes, z.delivery_fee]
    );
  }

  // Product categories
  const categories = [
    { id: uuidv4(), name: 'Veg Pizza', slug: 'veg-pizza', image_url: '/images/categories/cat-veg.jpg', display_order: 1 },
    { id: uuidv4(), name: 'Non-Veg Pizza', slug: 'non-veg-pizza', image_url: '/images/categories/cat-nonveg.jpg', display_order: 2 },
    { id: uuidv4(), name: 'Indian Specials', slug: 'indian-specials', image_url: '/images/banners/indian-specials-banner.jpg', display_order: 3 },
    { id: uuidv4(), name: 'Cheese Burst', slug: 'cheese-burst', image_url: '/images/products/cheese-burst.jpg', display_order: 4 },
    { id: uuidv4(), name: 'Combos', slug: 'combos', image_url: '/images/banners/combo-banner.jpg', display_order: 5 },
    { id: uuidv4(), name: 'Garlic Bread', slug: 'garlic-bread', image_url: '/images/products/garlic-bread.jpg', display_order: 6 },
    { id: uuidv4(), name: 'Sides', slug: 'sides', image_url: '/images/categories/cat-sides.jpg', display_order: 7 },
    { id: uuidv4(), name: 'Desserts', slug: 'desserts', image_url: '/images/categories/cat-desserts.jpg', display_order: 8 },
    { id: uuidv4(), name: 'Beverages', slug: 'beverages', image_url: '/images/categories/cat-beverages.jpg', display_order: 9 },
  ];

  for (const cat of categories) {
    await db.execute(
      `INSERT INTO product_categories (id, name, slug, image_url, display_order) VALUES ($1, $2, $3, $4, $5)`,
      [cat.id, cat.name, cat.slug, cat.image_url, cat.display_order]
    );
  }

  const getCat = (slug: string) => categories.find((c) => c.slug === slug)!.id;

  // All 15 named pizzas + Cheese Burst + Combos + Garlic Bread + Sides + Desserts + Beverages
  const products = [
    {
      id: uuidv4(),
      name: 'Classic Margherita',
      slug: 'classic-margherita',
      description: 'Hand-tossed sourdough base layered with San Marzano style spiced tomato sauce, fresh buffalo mozzarella, and fragrant sweet basil.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 24900,
      image_url: '/images/products/classic-margherita.jpg',
      tags: JSON.stringify(['classic', 'bestseller', 'basil', 'mozzarella']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.6,
      rating_count: 2847,
      sort_order: 1,
    },
    {
      id: uuidv4(),
      name: 'Farmhouse',
      slug: 'farmhouse',
      description: 'Loaded with crunchy green capsicum, roasted button mushrooms, crisp red onions, and juicy vine tomatoes over gooey mozzarella.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 29900,
      image_url: '/images/products/farmhouse.jpg',
      tags: JSON.stringify(['fresh', 'capsicum', 'mushroom', 'onion']),
      is_featured: 1,
      is_bestseller: 0,
      rating: 4.4,
      rating_count: 1923,
      sort_order: 2,
    },
    {
      id: uuidv4(),
      name: 'Paneer Tikka',
      slug: 'paneer-tikka',
      description: 'Char-grilled paneer cubes marinated in spiced curd and Kashmiri chilli, topped with diced capsicum, red onion, and makhani drizzle.',
      category_id: getCat('indian-specials'),
      is_veg: 1,
      base_price: 33900,
      image_url: '/images/products/paneer-tikka.jpg',
      tags: JSON.stringify(['indian', 'paneer', 'tikka', 'bestseller']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.8,
      rating_count: 4512,
      sort_order: 3,
    },
    {
      id: uuidv4(),
      name: 'Tandoori Paneer',
      slug: 'tandoori-paneer',
      description: 'Smoky tandoori-spiced malai paneer paired with roasted bell peppers, red paprika, mint chutney drizzle, and molten cheese.',
      category_id: getCat('indian-specials'),
      is_veg: 1,
      base_price: 34900,
      image_url: '/images/products/tandoori-paneer.jpg',
      tags: JSON.stringify(['indian', 'tandoori', 'paneer', 'smoky']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.7,
      rating_count: 3201,
      sort_order: 4,
    },
    {
      id: uuidv4(),
      name: 'Peri Peri Paneer',
      slug: 'peri-peri-paneer',
      description: 'Fiery African bird-eye peri-peri marinated paneer cubes with pickled jalapeños, red onions, and spicy paprika cheese sauce.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 32900,
      image_url: '/images/products/peri-peri-paneer.jpg',
      tags: JSON.stringify(['spicy', 'peri-peri', 'paneer', 'jalapeno']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.5,
      rating_count: 1876,
      sort_order: 5,
    },
    {
      id: uuidv4(),
      name: 'Achari Paneer',
      slug: 'achari-paneer',
      description: 'Tangy North-Indian pickle-spiced paneer tossed with mustard seeds, nigella, crisp capsicum, and roasted onions on a zesty base.',
      category_id: getCat('indian-specials'),
      is_veg: 1,
      base_price: 33900,
      image_url: '/images/products/achari-paneer.jpg',
      tags: JSON.stringify(['indian', 'achari', 'tangy', 'paneer']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.4,
      rating_count: 987,
      sort_order: 6,
    },
    {
      id: uuidv4(),
      name: 'Masala Corn',
      slug: 'masala-corn',
      description: 'Golden sweet corn kernels tossed in house chaat masala with red onions and black pepper over creamy mozzarella.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 26900,
      image_url: '/images/products/masala-corn.jpg',
      tags: JSON.stringify(['corn', 'chaat', 'kids-favourite']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.3,
      rating_count: 1243,
      sort_order: 7,
    },
    {
      id: uuidv4(),
      name: 'Mexican Green Wave',
      slug: 'mexican-green-wave',
      description: 'Crunchy onions, green capsicum, juicy tomatoes, pickled jalapeños, and black olives finished with Mexican herb seasoning.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 28900,
      image_url: '/images/products/mexican-green-wave.jpg',
      tags: JSON.stringify(['mexican', 'jalapeno', 'olives', 'zesty']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.3,
      rating_count: 1121,
      sort_order: 8,
    },
    {
      id: uuidv4(),
      name: 'Chicken Tikka',
      slug: 'chicken-tikka',
      description: 'Juicy boneless chicken chunks marinated in authentic tikka spices, flame-roasted and baked over rich tomato gravy and mozzarella.',
      category_id: getCat('indian-specials'),
      is_veg: 0,
      base_price: 37900,
      image_url: '/images/products/chicken-tikka.jpg',
      tags: JSON.stringify(['chicken', 'indian', 'tikka', 'bestseller']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.8,
      rating_count: 5632,
      sort_order: 9,
    },
    {
      id: uuidv4(),
      name: 'Tandoori Chicken',
      slug: 'tandoori-chicken',
      description: 'Clay-oven style tandoori chicken strips, crunchy onion rings, green capsicum, and mint-coriander drizzle.',
      category_id: getCat('non-veg-pizza'),
      is_veg: 0,
      base_price: 38900,
      image_url: '/images/products/tandoori-chicken.jpg',
      tags: JSON.stringify(['chicken', 'tandoori', 'smoky']),
      is_featured: 1,
      is_bestseller: 0,
      rating: 4.7,
      rating_count: 3201,
      sort_order: 10,
    },
    {
      id: uuidv4(),
      name: 'BBQ Chicken',
      slug: 'bbq-chicken',
      description: 'Hickory-smoked barbecue chicken tossed with caramelised onions and roasted peppers over melted mozzarella.',
      category_id: getCat('non-veg-pizza'),
      is_veg: 0,
      base_price: 38900,
      image_url: '/images/products/bbq-chicken.jpg',
      tags: JSON.stringify(['chicken', 'bbq', 'smoky']),
      is_featured: 0,
      is_bestseller: 1,
      rating: 4.6,
      rating_count: 2987,
      sort_order: 11,
    },
    {
      id: uuidv4(),
      name: 'Butter Chicken Pizza',
      slug: 'butter-chicken-pizza',
      description: 'Velvety Old-Delhi style makhani gravy base topped with pulled tandoori chicken, kasuri methi, cream swirl, and cheddar-mozzarella.',
      category_id: getCat('indian-specials'),
      is_veg: 0,
      base_price: 42900,
      image_url: '/images/products/butter-chicken-pizza.jpg',
      tags: JSON.stringify(['chicken', 'makhani', 'indian', 'bestseller']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.9,
      rating_count: 7823,
      sort_order: 12,
    },
    {
      id: uuidv4(),
      name: 'Pepperoni',
      slug: 'pepperoni',
      description: 'Crisp smoked chicken pepperoni slices baked over tangy herb marinara and bubbling double mozzarella.',
      category_id: getCat('non-veg-pizza'),
      is_veg: 0,
      base_price: 41900,
      image_url: '/images/products/pepperoni.jpg',
      tags: JSON.stringify(['pepperoni', 'classic', 'non-veg']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.7,
      rating_count: 3640,
      sort_order: 13,
    },
    {
      id: uuidv4(),
      name: 'Four Cheese',
      slug: 'four-cheese',
      description: 'A molten quartet of mozzarella, aged cheddar, creamy gouda, and sharp parmesan finished with cracked black pepper and oregano.',
      category_id: getCat('cheese-burst'),
      is_veg: 1,
      base_price: 44900,
      image_url: '/images/products/four-cheese.jpg',
      tags: JSON.stringify(['cheese', 'mozzarella', 'cheddar', 'indulgent']),
      is_featured: 1,
      is_bestseller: 0,
      rating: 4.7,
      rating_count: 4102,
      sort_order: 14,
    },
    {
      id: uuidv4(),
      name: 'Spicy Schezwan',
      slug: 'spicy-schezwan',
      description: 'Desi Indo-Chinese heat — fiery house schezwan sauce, crunchy bell peppers, sweet corn, spring onions, and chilli flakes.',
      category_id: getCat('veg-pizza'),
      is_veg: 1,
      base_price: 29900,
      image_url: '/images/products/spicy-schezwan.jpg',
      tags: JSON.stringify(['schezwan', 'spicy', 'indo-chinese']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.4,
      rating_count: 1656,
      sort_order: 15,
    },
    {
      id: uuidv4(),
      name: 'Molten Cheese Burst',
      slug: 'molten-cheese-burst',
      description: 'Double-layered crust oozing with liquid cheddar-mozzarella cheese, topped with roasted garlic, herbs, and golden corn.',
      category_id: getCat('cheese-burst'),
      is_veg: 1,
      base_price: 39900,
      image_url: '/images/products/cheese-burst.jpg',
      tags: JSON.stringify(['cheese-burst', 'bestseller', 'molten']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.8,
      rating_count: 5120,
      sort_order: 16,
    },
    {
      id: uuidv4(),
      name: 'ZAAP Feast Combo',
      slug: 'zaap-feast-combo',
      description: 'Value party box: 1 Medium Butter Chicken or Paneer Tikka Pizza + 1 Garlic Bread + 2 Chilled Soft Drinks. Saves ₹130!',
      category_id: getCat('combos'),
      is_veg: 0,
      base_price: 54900,
      image_url: '/images/products/zaap-feast-combo.jpg',
      tags: JSON.stringify(['combo', 'value', 'party', 'bestseller']),
      is_featured: 1,
      is_bestseller: 1,
      rating: 4.8,
      rating_count: 2410,
      sort_order: 17,
    },
    {
      id: uuidv4(),
      name: 'Paneer Party Combo',
      slug: 'paneer-party-combo',
      description: 'Pure veg crowd-pleaser: 1 Medium Paneer Tikka Pizza + 1 Masala Potato Wedges + 1 Cold Coffee. Saves ₹95!',
      category_id: getCat('combos'),
      is_veg: 1,
      base_price: 49900,
      image_url: '/images/products/paneer-party-combo.jpg',
      tags: JSON.stringify(['combo', 'veg', 'value']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.6,
      rating_count: 1580,
      sort_order: 18,
    },
    {
      id: uuidv4(),
      name: 'Garlic Bread',
      slug: 'garlic-bread',
      description: 'Oven-baked artisan garlic bread brushed with roasted garlic herb butter and topped with molten mozzarella.',
      category_id: getCat('garlic-bread'),
      is_veg: 1,
      base_price: 12900,
      image_url: '/images/products/garlic-bread.jpg',
      tags: JSON.stringify(['garlic', 'side', 'bestseller']),
      is_featured: 0,
      is_bestseller: 1,
      rating: 4.6,
      rating_count: 8921,
      sort_order: 19,
    },
    {
      id: uuidv4(),
      name: 'Potato Wedges',
      slug: 'potato-wedges',
      description: 'Crispy skin-on potato wedges dusted with smoked paprika and desi peri-peri masala, served with creamy dip.',
      category_id: getCat('sides'),
      is_veg: 1,
      base_price: 11900,
      image_url: '/images/products/potato-wedges.jpg',
      tags: JSON.stringify(['side', 'crispy', 'potato']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.3,
      rating_count: 2341,
      sort_order: 20,
    },
    {
      id: uuidv4(),
      name: 'Chocolate Brownie',
      slug: 'chocolate-brownie',
      description: 'Warm, dense Belgian dark chocolate brownie with crackly crust and molten fudge centre.',
      category_id: getCat('desserts'),
      is_veg: 1,
      base_price: 14900,
      image_url: '/images/products/chocolate-brownie.jpg',
      tags: JSON.stringify(['dessert', 'chocolate', 'sweet']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.7,
      rating_count: 1876,
      sort_order: 21,
    },
    {
      id: uuidv4(),
      name: 'Cold Coffee',
      slug: 'cold-coffee',
      description: 'Chilled South-Indian filter espresso blended thick with milk, ice cream, and cocoa dust.',
      category_id: getCat('beverages'),
      is_veg: 1,
      base_price: 9900,
      image_url: '/images/products/cold-coffee.jpg',
      tags: JSON.stringify(['beverage', 'coffee', 'cold']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.4,
      rating_count: 1023,
      sort_order: 22,
    },
    {
      id: uuidv4(),
      name: 'Soft Drink',
      slug: 'soft-drink',
      description: 'Ice-cold sparkling cola or lemon-lime fizz (330 ml) to cut through rich, cheesy slices.',
      category_id: getCat('beverages'),
      is_veg: 1,
      base_price: 7900,
      image_url: '/images/products/soft-drink.jpg',
      tags: JSON.stringify(['beverage', 'cola', 'chilled']),
      is_featured: 0,
      is_bestseller: 0,
      rating: 4.2,
      rating_count: 2104,
      sort_order: 23,
    },
  ];

  const pizzaCats = ['veg-pizza', 'non-veg-pizza', 'indian-specials', 'cheese-burst'];

  for (const p of products) {
    await db.execute(
      `INSERT INTO products (id, name, slug, description, category_id, is_veg, base_price, image_url, tags, is_featured, is_bestseller, rating, rating_count, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        p.id,
        p.name,
        p.slug,
        p.description,
        p.category_id,
        p.is_veg,
        p.base_price,
        p.image_url,
        p.tags,
        p.is_featured,
        p.is_bestseller,
        p.rating,
        p.rating_count,
        p.sort_order,
      ]
    );

    const catObj = categories.find((c) => c.id === p.category_id);
    if (catObj && pizzaCats.includes(catObj.slug)) {
      const sizes = [
        { id: uuidv4(), size_name: 'Regular (7")', size_code: 'S', price_addition: 0, is_default: 0 },
        { id: uuidv4(), size_name: 'Medium (10")', size_code: 'M', price_addition: 10000, is_default: 1 },
        { id: uuidv4(), size_name: 'Large (13")', size_code: 'L', price_addition: 22000, is_default: 0 },
      ];
      for (const s of sizes) {
        await db.execute(
          `INSERT INTO product_sizes (id, product_id, size_name, size_code, price_addition, is_default) VALUES ($1, $2, $3, $4, $5, $6)`,
          [s.id, p.id, s.size_name, s.size_code, s.price_addition, s.is_default]
        );
      }

      const crusts = [
        { id: uuidv4(), crust_name: 'Classic Hand Tossed', price_addition: 0 },
        { id: uuidv4(), crust_name: 'Thin & Crispy', price_addition: 0 },
        { id: uuidv4(), crust_name: 'Wheat Thin Crust', price_addition: 3000 },
        { id: uuidv4(), crust_name: 'Cheese Stuffed Crust', price_addition: 6000 },
      ];
      for (const c of crusts) {
        await db.execute(
          `INSERT INTO product_crusts (id, product_id, crust_name, price_addition) VALUES ($1, $2, $3, $4)`,
          [c.id, p.id, c.crust_name, c.price_addition]
        );
      }
    }
  }

  // Coupons
  const coupons = [
    {
      id: uuidv4(),
      code: 'WELCOME50',
      description: 'Flat ₹50 off on orders above ₹249',
      discount_type: 'flat',
      discount_value: 5000,
      min_order_value: 24900,
    },
    {
      id: uuidv4(),
      code: 'ZAAP20',
      description: '20% off (up to ₹150) on orders above ₹499',
      discount_type: 'percent',
      discount_value: 20,
      min_order_value: 49900,
      max_discount: 15000,
    },
    {
      id: uuidv4(),
      code: 'PIZZADAY',
      description: 'Flat ₹100 off on feast orders above ₹699',
      discount_type: 'flat',
      discount_value: 10000,
      min_order_value: 69900,
    },
    {
      id: uuidv4(),
      code: 'DESI30',
      description: '30% off up to ₹120 on Indian Specials & orders above ₹299',
      discount_type: 'percent',
      discount_value: 30,
      min_order_value: 29900,
      max_discount: 12000,
    },
  ];
  for (const c of coupons) {
    await db.execute(
      `INSERT INTO coupons (id, code, description, discount_type, discount_value, min_order_value, max_discount) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [c.id, c.code, c.description, c.discount_type, c.discount_value, c.min_order_value, c.max_discount ?? null]
    );
  }

  // Sample addresses for demo customer
  await db.execute(
    `INSERT INTO addresses (id, user_id, label, full_name, phone, flat_no, street, area, city, state, pincode, landmark, delivery_instructions, is_default)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      uuidv4(),
      customerId,
      'Home',
      'Aarav Sharma',
      '9876543210',
      'Flat 402, Amber Residency',
      '100 Feet Road',
      'Koramangala 4th Block',
      'Bengaluru',
      'Karnataka',
      '560034',
      'Opposite Sony World Signal',
      'Ring bell once, leave at door if no answer',
      1,
    ]
  );

  console.log('Database seeded successfully.');
}

if (require.main === module) {
  seed().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
