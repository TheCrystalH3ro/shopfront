const API = process.env.CATALOG_API_URL ?? 'http://localhost:3000';

const products = [
  {
    sku: 'T-SHIRT-001',
    name: 'Basic T-shirt',
    description: 'Soft cotton t-shirt',
    priceInCents: 1999,
    publish: true,
  },
  {
    sku: 'MUG-001',
    name: 'Ceramic mug',
    description: 'Dishwasher safe, 330 ml',
    priceInCents: 1250,
    publish: true,
  },
  {
    sku: 'HOODIE-001',
    name: 'Zip hoodie',
    description: 'Warm fleece hoodie',
    priceInCents: 4990,
    publish: true,
  },
  {
    sku: 'JACKET-001',
    name: 'Unreleased jacket',
    description: 'Not for sale yet',
    priceInCents: 8990,
    publish: false,
  },
];

for (const { publish, ...body } of products) {
  const res = await fetch(`${API}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, currency: 'EUR' }),
  });

  if (!res.ok) {
    const error = await res.json();
    console.log(`skip ${body.sku}: ${error.code ?? res.status}`);
    continue;
  }

  const { id } = await res.json();

  if (publish) {
    await fetch(`${API}/products/${id}/publish`, { method: 'POST' });
  }

  console.log(`ok ${body.sku} ${publish ? 'PUBLISHED' : 'DRAFT'} ${id}`);
}
