const API = process.env.CATALOG_API_URL ?? 'http://localhost:3000';
const products = await (await fetch(`${API}/products`)).json();

for (const p of products)
{
    console.log(
        `INSERT INTO stock_items (product_id, sku, on_hand, reserved)` +
        `VALUES ('${p.id}', '${p.sku}', 10, 0) ON CONFLICT (product_id) DO NOTHING;`
    );
}