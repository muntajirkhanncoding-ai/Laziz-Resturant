import { hashPassword } from './password.js';

const pad = (n) => String(n).padStart(2, '0');

function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateTimeStr(offsetDays = 0, time = '12:00') {
  return `${dateStr(offsetDays)} ${time}:00`;
}

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const zones = [
  { id: 1, name: 'Main Hall', description: 'Classic dining under warm chandeliers', emoji: '🏛️', sort_order: 1 },
  { id: 2, name: 'Terrace Garden', description: 'Open-air seating with fairy lights', emoji: '🌿', sort_order: 2 },
  { id: 3, name: 'Royal Majlis', description: 'Private booths for celebrations', emoji: '👑', sort_order: 3 },
];

const tables = [
  { id: 1, table_number: 'T1', zone_id: 1, capacity: 2, status: 'available' },
  { id: 2, table_number: 'T2', zone_id: 1, capacity: 2, status: 'available' },
  { id: 3, table_number: 'T3', zone_id: 1, capacity: 4, status: 'available' },
  { id: 4, table_number: 'T4', zone_id: 1, capacity: 4, status: 'available' },
  { id: 5, table_number: 'T5', zone_id: 1, capacity: 6, status: 'available' },
  { id: 6, table_number: 'T6', zone_id: 2, capacity: 2, status: 'available' },
  { id: 7, table_number: 'T7', zone_id: 2, capacity: 4, status: 'available' },
  { id: 8, table_number: 'T8', zone_id: 2, capacity: 4, status: 'available' },
  { id: 9, table_number: 'T9', zone_id: 2, capacity: 6, status: 'available' },
  { id: 10, table_number: 'T10', zone_id: 3, capacity: 8, status: 'available' },
  { id: 11, table_number: 'T11', zone_id: 3, capacity: 10, status: 'available' },
  { id: 12, table_number: 'T12', zone_id: 3, capacity: 12, status: 'cleaning' },
];

const menuCategories = [
  { id: 1, name: 'Starters & Chaat', description: 'Small plates to begin the feast', sort_order: 1 },
  { id: 2, name: 'Tandoor & Kebabs', description: 'Straight from the clay oven', sort_order: 2 },
  { id: 3, name: 'Curries & Mains', description: 'Slow-cooked royal gravies', sort_order: 3 },
  { id: 4, name: 'Biryani & Rice', description: 'Sealed-pot dum biryanis', sort_order: 4 },
  { id: 5, name: 'Breads', description: 'Fresh from the tandoor', sort_order: 5 },
  { id: 6, name: 'Desserts', description: 'A sweet finish', sort_order: 6 },
  { id: 7, name: 'Beverages', description: 'Coolers, chai & lassi', sort_order: 7 },
];

const menuItems = [
  { id: 1, category_id: 1, name: 'Dahi Ke Sholay', description: 'Crisp hung-curd parcels with mint chutney', price: 245, is_veg: true, is_spicy: false, is_available: true, prep_time: 12, emoji: '🥟' },
  { id: 2, category_id: 1, name: 'Paneer Tikka Shashlik', description: 'Char-grilled paneer, peppers & onion', price: 295, is_veg: true, is_spicy: true, is_available: true, prep_time: 15, emoji: '🧀' },
  { id: 3, category_id: 1, name: 'Galouti Kebab', description: 'Melt-in-mouth Awadhi lamb kebabs', price: 345, is_veg: false, is_spicy: true, is_available: true, prep_time: 18, emoji: '🍢' },
  { id: 4, category_id: 1, name: 'Tandoori Mushroom', description: 'Button mushrooms in smoky tandoori masala', price: 265, is_veg: true, is_spicy: true, is_available: true, prep_time: 14, emoji: '🍄' },
  { id: 5, category_id: 2, name: 'Murgh Malai Kebab', description: 'Creamy saffron chicken kebabs', price: 365, is_veg: false, is_spicy: false, is_available: true, prep_time: 20, emoji: '🍗' },
  { id: 6, category_id: 2, name: 'Seekh Kebab Laziz', description: 'House-special minced lamb seekh', price: 335, is_veg: false, is_spicy: true, is_available: true, prep_time: 18, emoji: '🍖' },
  { id: 7, category_id: 2, name: 'Tandoori Chicken (Half)', description: 'Classic clay-oven chicken', price: 385, is_veg: false, is_spicy: true, is_available: true, prep_time: 25, emoji: '🍗' },
  { id: 8, category_id: 2, name: 'Afghani Chicken', description: 'Velvety cashew-cream marinade', price: 395, is_veg: false, is_spicy: false, is_available: true, prep_time: 22, emoji: '🍗' },
  { id: 9, category_id: 3, name: 'Butter Chicken Laziz', description: 'Signature tomato-butter gravy', price: 425, is_veg: false, is_spicy: false, is_available: true, prep_time: 20, emoji: '🍛' },
  { id: 10, category_id: 3, name: 'Dal Laziz (24-hr Black Dal)', description: 'Slow-cooked overnight, smoked finish', price: 295, is_veg: true, is_spicy: false, is_available: true, prep_time: 15, emoji: '🥘' },
  { id: 11, category_id: 3, name: 'Paneer Lababdar', description: 'Cottage cheese in rich onion-tomato gravy', price: 345, is_veg: true, is_spicy: true, is_available: true, prep_time: 18, emoji: '🧀' },
  { id: 12, category_id: 3, name: 'Rogan Josh', description: 'Kashmiri-style slow braised lamb', price: 445, is_veg: false, is_spicy: true, is_available: true, prep_time: 25, emoji: '🍲' },
  { id: 13, category_id: 3, name: 'Malai Kofta', description: 'Silken koftas in cashew cream', price: 325, is_veg: true, is_spicy: false, is_available: true, prep_time: 18, emoji: '🥥' },
  { id: 14, category_id: 3, name: 'Kadhai Chicken', description: 'Wok-tossed with peppers & kadhai masala', price: 395, is_veg: false, is_spicy: true, is_available: true, prep_time: 20, emoji: '🍳' },
  { id: 15, category_id: 4, name: 'Hyderabadi Dum Biryani (Chicken)', description: 'Sealed-pot dum biryani with mirchi ka salan', price: 385, is_veg: false, is_spicy: true, is_available: true, prep_time: 25, emoji: '🍚' },
  { id: 16, category_id: 4, name: 'Subz Awadhi Biryani', description: 'Garden vegetables, saffron & kewra', price: 315, is_veg: true, is_spicy: false, is_available: true, prep_time: 22, emoji: '🍚' },
  { id: 17, category_id: 4, name: 'Saffron Pulao', description: 'Basmati kissed with saffron & ghee', price: 245, is_veg: true, is_spicy: false, is_available: true, prep_time: 15, emoji: '🌾' },
  { id: 18, category_id: 4, name: 'Jeera Rice', description: 'Cumin-tempered basmati', price: 175, is_veg: true, is_spicy: false, is_available: true, prep_time: 10, emoji: '🍚' },
  { id: 19, category_id: 5, name: 'Butter Naan', description: 'Soft naan brushed with butter', price: 65, is_veg: true, is_spicy: false, is_available: true, prep_time: 6, emoji: '🫓' },
  { id: 20, category_id: 5, name: 'Garlic Naan', description: 'Naan topped with garlic & coriander', price: 75, is_veg: true, is_spicy: false, is_available: true, prep_time: 6, emoji: '🧄' },
  { id: 21, category_id: 5, name: 'Laccha Paratha', description: 'Flaky layered whole-wheat paratha', price: 70, is_veg: true, is_spicy: false, is_available: true, prep_time: 7, emoji: '🫓' },
  { id: 22, category_id: 5, name: 'Tandoori Roti', description: 'Whole-wheat roti from the tandoor', price: 45, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '🫓' },
  { id: 23, category_id: 6, name: 'Shahi Tukda', description: 'Royal saffron bread pudding', price: 195, is_veg: true, is_spicy: false, is_available: true, prep_time: 10, emoji: '🍮' },
  { id: 24, category_id: 6, name: 'Gulab Jamun (2 pc)', description: 'Warm rose-syrup dumplings', price: 145, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '🍡' },
  { id: 25, category_id: 6, name: 'Kesar Phirni', description: 'Chilled saffron rice custard', price: 165, is_veg: true, is_spicy: false, is_available: true, prep_time: 8, emoji: '🍚' },
  { id: 26, category_id: 7, name: 'Masala Chai', description: 'Kadak chai with ginger & cardamom', price: 90, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '☕' },
  { id: 27, category_id: 7, name: 'Sweet Lassi', description: 'Thick curd lassi, rose water finish', price: 120, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '🥛' },
  { id: 28, category_id: 7, name: 'Jaljeera Cooler', description: 'Cumin-mint cooler with black salt', price: 95, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '🍹' },
  { id: 29, category_id: 7, name: 'Rose Sherbet', description: 'Chilled rose & basil seed drink', price: 110, is_veg: true, is_spicy: false, is_available: true, prep_time: 5, emoji: '🌹' },
];

const customers = [
  { id: 1, name: 'Rohan Mehta', phone: '9876543210', email: 'rohan.mehta@example.com', loyalty_points: 120, total_visits: 8, total_spent: 18450, notes: 'Prefers window tables', created_at: dateTimeStr(-160, '18:00') },
  { id: 2, name: 'Priya Sharma', phone: '9812345678', email: 'priya.s@example.com', loyalty_points: 75, total_visits: 5, total_spent: 11200, notes: 'Jain food only', created_at: dateTimeStr(-120, '13:00') },
  { id: 3, name: 'Aditya Verma', phone: '9900112233', email: 'aditya.v@example.com', loyalty_points: 40, total_visits: 3, total_spent: 6300, notes: '', created_at: dateTimeStr(-90, '20:00') },
  { id: 4, name: 'Sneha Iyer', phone: '9765432109', email: 'sneha.iyer@example.com', loyalty_points: 150, total_visits: 10, total_spent: 22800, notes: 'Celebrates birthdays here', created_at: dateTimeStr(-200, '19:00') },
  { id: 5, name: 'Farhan Khan', phone: '9822334455', email: 'farhan.k@example.com', loyalty_points: 60, total_visits: 4, total_spent: 8900, notes: '', created_at: dateTimeStr(-75, '14:00') },
  { id: 6, name: 'Kabir Anand', phone: '9877001122', email: 'kabir.anand@example.com', loyalty_points: 0, total_visits: 1, total_spent: 0, notes: 'Cancelled a booking earlier', created_at: dateTimeStr(-10, '12:00') },
];

const users = [
  { id: 1, name: 'Aarav Khanna', email: 'admin@laziz.com', password: hashPassword('admin123'), role: 'admin', phone: '+91 98100 11001', is_active: true, created_at: dateTimeStr(-90, '09:00') },
  { id: 2, name: 'Meera Kapoor', email: 'manager@laziz.com', password: hashPassword('manager123'), role: 'manager', phone: '+91 98100 11002', is_active: true, created_at: dateTimeStr(-90, '09:10') },
  { id: 3, name: 'Imran Sheikh', email: 'waiter@laziz.com', password: hashPassword('waiter123'), role: 'waiter', phone: '+91 98100 11003', is_active: true, created_at: dateTimeStr(-80, '11:00') },
];

const completedOrdersPlan = [
  { daysAgo: 6, time: '20:15', method: 'upi', customer: 0, tableId: 4, items: [['Butter Chicken Laziz', 1], ['Butter Naan', 4], ['Sweet Lassi', 2]] },
  { daysAgo: 6, time: '13:40', method: 'cash', customer: 2, tableId: 7, items: [['Subz Awadhi Biryani', 2], ['Masala Chai', 2]] },
  { daysAgo: 5, time: '21:05', method: 'card', customer: 1, tableId: 9, items: [['Tandoori Chicken (Half)', 1], ['Laccha Paratha', 3], ['Jaljeera Cooler', 2]] },
  { daysAgo: 4, time: '19:50', method: 'upi', customer: 3, tableId: 10, items: [['Hyderabadi Dum Biryani (Chicken)', 2], ['Sweet Lassi', 2], ['Gulab Jamun (2 pc)', 1]] },
  { daysAgo: 4, time: '13:15', method: 'cash', customer: null, tableId: 6, items: [['Paneer Lababdar', 1], ['Butter Naan', 3], ['Jeera Rice', 1]] },
  { daysAgo: 3, time: '20:40', method: 'card', customer: 4, tableId: 11, items: [['Rogan Josh', 1], ['Saffron Pulao', 2], ['Masala Chai', 2]] },
  { daysAgo: 3, time: '14:10', method: 'upi', customer: 2, tableId: 8, items: [['Dal Laziz (24-hr Black Dal)', 1], ['Garlic Naan', 2], ['Kesar Phirni', 2]] },
  { daysAgo: 2, time: '19:30', method: 'upi', customer: 0, tableId: 4, items: [['Murgh Malai Kebab', 1], ['Butter Chicken Laziz', 1], ['Butter Naan', 4], ['Rose Sherbet', 2]] },
  { daysAgo: 1, time: '20:55', method: 'card', customer: 3, tableId: 9, items: [['Seekh Kebab Laziz', 2], ['Kadhai Chicken', 1], ['Tandoori Roti', 4]] },
  { daysAgo: 1, time: '13:25', method: 'cash', customer: null, tableId: 6, items: [['Dahi Ke Sholay', 1], ['Subz Awadhi Biryani', 1], ['Masala Chai', 2]] },
  { daysAgo: 0, time: '12:45', method: 'upi', customer: 1, tableId: 7, items: [['Butter Chicken Laziz', 1], ['Butter Naan', 2], ['Sweet Lassi', 1]] },
  { daysAgo: 0, time: '13:20', method: 'cash', customer: 4, tableId: 8, items: [['Hyderabadi Dum Biryani (Chicken)', 1], ['Jaljeera Cooler', 1]] },
];

function buildOrderItems(itemPlan, itemStatus) {
  return itemPlan.map(([name, quantity], index) => {
    const menuItem = menuItems.find((m) => m.name === name);
    return {
      id: index + 1,
      menu_item_id: menuItem.id,
      item_name: menuItem.name,
      quantity,
      unit_price: menuItem.price,
      status: itemStatus,
    };
  });
}

function moneyFields(items) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  const taxAmount = round2(subtotal * 0.05);
  return { subtotal: round2(subtotal), tax_rate: 5, tax_amount: taxAmount, discount: 0, total: round2(subtotal + taxAmount) };
}

const orders = completedOrdersPlan.map((plan, index) => {
  const items = buildOrderItems(plan.items, 'served');
  const customer = plan.customer === null ? null : customers[plan.customer];
  const closedAt = dateTimeStr(-plan.daysAgo, plan.time);
  return {
    id: index + 1,
    order_number: `LZ-${1001 + index}`,
    table_id: plan.tableId,
    customer_id: customer ? customer.id : null,
    guest_name: customer ? customer.name : 'Walk-in Guests',
    waiter_id: 3,
    status: 'completed',
    items,
    ...moneyFields(items),
    payment_method: plan.method,
    notes: null,
    created_at: closedAt,
    closed_at: closedAt,
  };
});

const activeItems = buildOrderItems(
  [['Seekh Kebab Laziz', 1], ['Butter Chicken Laziz', 1], ['Butter Naan', 2]],
  'preparing'
);
orders.push({
  id: orders.length + 1,
  order_number: `LZ-${1001 + orders.length}`,
  table_id: 2,
  customer_id: null,
  guest_name: 'Walk-in Guests',
  waiter_id: 3,
  status: 'preparing',
  items: activeItems,
  ...moneyFields(activeItems),
  payment_method: null,
  notes: 'One guest is Jain — no onion in the chicken.',
  created_at: dateTimeStr(0, '13:10'),
  closed_at: null,
});

const reservations = [
  {
    id: 1,
    customer_id: 1,
    guest_name: 'Rohan Mehta',
    phone: '9876543210',
    email: 'rohan.mehta@example.com',
    reservation_date: dateStr(0),
    reservation_time: '13:00',
    party_size: 4,
    table_id: 3,
    status: 'confirmed',
    special_requests: 'Anniversary — window table if possible',
    created_by: 2,
    created_at: dateTimeStr(0, '09:20'),
    updated_at: dateTimeStr(0, '09:20'),
  },
  {
    id: 2,
    customer_id: 2,
    guest_name: 'Priya Sharma',
    phone: '9812345678',
    email: 'priya.s@example.com',
    reservation_date: dateStr(0),
    reservation_time: '14:30',
    party_size: 2,
    table_id: 1,
    status: 'seated',
    special_requests: 'Jain food only',
    created_by: 3,
    created_at: dateTimeStr(0, '10:05'),
    updated_at: dateTimeStr(0, '14:28'),
  },
  {
    id: 3,
    customer_id: 3,
    guest_name: 'Aditya Verma',
    phone: '9900112233',
    email: 'aditya.v@example.com',
    reservation_date: dateStr(0),
    reservation_time: '19:30',
    party_size: 6,
    table_id: 5,
    status: 'confirmed',
    special_requests: 'Birthday cake cutting at 20:30',
    created_by: 2,
    created_at: dateTimeStr(-1, '17:40'),
    updated_at: dateTimeStr(-1, '17:40'),
  },
  {
    id: 4,
    customer_id: 4,
    guest_name: 'Sneha Iyer',
    phone: '9765432109',
    email: 'sneha.iyer@example.com',
    reservation_date: dateStr(0),
    reservation_time: '20:00',
    party_size: 8,
    table_id: 10,
    status: 'confirmed',
    special_requests: 'Private booth, quiet corner',
    created_by: 2,
    created_at: dateTimeStr(-2, '11:15'),
    updated_at: dateTimeStr(-2, '11:15'),
  },
  {
    id: 5,
    customer_id: 5,
    guest_name: 'Farhan Khan',
    phone: '9822334455',
    email: 'farhan.k@example.com',
    reservation_date: dateStr(1),
    reservation_time: '13:30',
    party_size: 10,
    table_id: 11,
    status: 'confirmed',
    special_requests: 'Family lunch, high chair needed',
    created_by: 2,
    created_at: dateTimeStr(-1, '15:00'),
    updated_at: dateTimeStr(-1, '15:00'),
  },
  {
    id: 6,
    customer_id: 6,
    guest_name: 'Kabir Anand',
    phone: '9877001122',
    email: 'kabir.anand@example.com',
    reservation_date: dateStr(0),
    reservation_time: '12:30',
    party_size: 2,
    table_id: 7,
    status: 'cancelled',
    special_requests: '',
    created_by: 3,
    created_at: dateTimeStr(-1, '19:10'),
    updated_at: dateTimeStr(0, '11:00'),
  },
];

// Final table statuses reflect live orders + reservations above.
const tableStatus = {
  1: 'occupied', // Priya seated
  2: 'occupied', // active order
  3: 'reserved', // Rohan 13:00
  5: 'reserved', // Aditya 19:30
  10: 'reserved', // Sneha 20:00
  12: 'cleaning',
};
tables.forEach((t) => {
  if (tableStatus[t.id]) t.status = tableStatus[t.id];
});

const settings = {
  restaurant_name: 'Laziz Restaurant',
  tagline: 'Where every meal feels like a celebration',
  address: '12, Heritage Lane, Hazratganj, Lucknow 226001',
  phone: '+91 522 400 1234',
  email: 'hello@lazizrestaurant.in',
  tax_rate: '5',
  currency: '₹',
  opening_hours: '12:00 PM – 11:30 PM',
  instagram: '@laziz.restaurant',
};

const activity = [
  { id: 6, user_id: 2, user_name: 'Meera Kapoor', action: 'reservation', details: 'Confirmed reservation for Rohan Mehta (T3, 13:00)', created_at: dateTimeStr(0, '09:20') },
  { id: 5, user_id: 3, user_name: 'Imran Sheikh', action: 'order', details: 'Started preparing order LZ-1013 for T2', created_at: dateTimeStr(0, '13:12') },
  { id: 4, user_id: 1, user_name: 'Aarav Khanna', action: 'menu', details: "Updated 'Butter Chicken Laziz' price to ₹425", created_at: dateTimeStr(0, '11:05') },
  { id: 3, user_id: 2, user_name: 'Meera Kapoor', action: 'order', details: 'Order LZ-1012 completed', created_at: dateTimeStr(0, '13:25') },
  { id: 2, user_id: 3, user_name: 'Imran Sheikh', action: 'reservation', details: 'Seated Priya Sharma at T1', created_at: dateTimeStr(0, '14:28') },
  { id: 1, user_id: 1, user_name: 'Aarav Khanna', action: 'staff', details: 'Added waiter account for Imran Sheikh', created_at: dateTimeStr(-1, '18:20') },
].sort((a, b) => b.created_at.localeCompare(a.created_at));

/** Builds a fresh, complete demo database for Laziz Restaurant. */
export function buildSeed() {
  return {
    meta: { version: 1, seeded_at: dateTimeStr(0, new Date().toTimeString().slice(0, 5)) },
    users,
    zones,
    tables,
    customers,
    menu_categories: menuCategories,
    menu_items: menuItems,
    reservations,
    orders,
    settings,
    activity,
  };
}
