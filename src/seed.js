// Datos semilla definidos en la sección 3.2 de las HU refinadas.
// Montos en céntimos y pesos en gramos para evitar errores de punto flotante.
const crypto = require('crypto');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(candidate, 'hex'));
}

const CATEGORIES = ['Mancuernas', 'Discos', 'Barras', 'Bancas', 'Accesorios', 'Suplementos'];

const LIMA_DISTRICTS = [
  'Ancón', 'Ate', 'Barranco', 'Breña', 'Carabayllo', 'Chaclacayo', 'Chorrillos', 'Cieneguilla',
  'Comas', 'El Agustino', 'Independencia', 'Jesús María', 'La Molina', 'La Victoria', 'Lima',
  'Lince', 'Los Olivos', 'Lurigancho', 'Lurín', 'Magdalena del Mar', 'Miraflores', 'Pachacámac',
  'Pucusana', 'Pueblo Libre', 'Puente Piedra', 'Punta Hermosa', 'Punta Negra', 'Rímac',
  'San Bartolo', 'San Borja', 'San Isidro', 'San Juan de Lurigancho', 'San Juan de Miraflores',
  'San Luis', 'San Martín de Porres', 'San Miguel', 'Santa Anita', 'Santa María del Mar',
  'Santa Rosa', 'Santiago de Surco', 'Surquillo', 'Villa El Salvador', 'Villa María del Triunfo',
];

const COUPONS = {
  SRPQ10: { code: 'SRPQ10', type: 'percent', value: 10, minCents: 15000 },
  VERANO50: { code: 'VERANO50', type: 'fixed', value: 5000, minCents: 40000 },
};
// 31/03/2027 23:59:59 hora de Lima (UTC-5)
const COUPON_VALID_UNTIL = Date.parse('2027-03-31T23:59:59-05:00');

function seed() {
  return {
    users: [
      { id: 'U1', name: 'Ana Torres', email: 'ana.torres@correo.com', role: 'Cliente', passwordHash: hashPassword('Cliente123') },
      { id: 'U2', name: 'Luis Rojas', email: 'luis.rojas@correo.com', role: 'Cliente', passwordHash: hashPassword('Cliente456') },
      { id: 'U3', name: 'Admin SRPQ Fit', email: 'admin@srpqfit.pe', role: 'Administrador', passwordHash: hashPassword('Admin12345') },
    ],
    products: [
      { id: 'P01', name: 'Par de mancuernas hexagonales 10 kg', category: 'Mancuernas', priceCents: 15000, weightGrams: 20000, stock: 15, active: true },
      { id: 'P02', name: 'Par de mancuernas hexagonales 5 kg', category: 'Mancuernas', priceCents: 8500, weightGrams: 10000, stock: 20, active: true },
      { id: 'P03', name: 'Disco olímpico 20 kg', category: 'Discos', priceCents: 18000, weightGrams: 20000, stock: 10, active: true },
      { id: 'P04', name: 'Disco olímpico 5 kg', category: 'Discos', priceCents: 4990, weightGrams: 5000, stock: 30, active: true },
      { id: 'P05', name: 'Barra olímpica 20 kg', category: 'Barras', priceCents: 42000, weightGrams: 20000, stock: 5, active: true },
      { id: 'P06', name: 'Banca plegable ajustable', category: 'Bancas', priceCents: 39999, weightGrams: 12000, stock: 3, active: true },
      { id: 'P07', name: 'Cuerda para saltar', category: 'Accesorios', priceCents: 2500, weightGrams: 300, stock: 50, active: true },
      { id: 'P08', name: 'Guantes de entrenamiento', category: 'Accesorios', priceCents: 4550, weightGrams: 200, stock: 40, active: true },
      { id: 'P09', name: 'Proteína whey 2 kg', category: 'Suplementos', priceCents: 15555, weightGrams: 2000, stock: 25, active: true },
      { id: 'P10', name: 'Creatina monohidratada 300 g', category: 'Suplementos', priceCents: 9999, weightGrams: 300, stock: 1, active: true },
      { id: 'P11', name: 'Kettlebell 16 kg', category: 'Accesorios', priceCents: 12000, weightGrams: 16000, stock: 0, active: true },
      { id: 'P12', name: 'Banda elástica de resistencia', category: 'Accesorios', priceCents: 3000, weightGrams: 100, stock: 10, active: false },
    ],
    carts: {},          // userId -> { items: { productId: qty }, coupon: code|null }
    orders: [],
    loginAttempts: {},  // email -> { failures, lockedUntil }
    nextUserId: 4,
    nextProductId: 13,
    nextOrderNumber: 1,
  };
}

module.exports = { seed, hashPassword, verifyPassword, CATEGORIES, LIMA_DISTRICTS, COUPONS, COUPON_VALID_UNTIL };
