import { DomainError } from '../../shared/domain/domain-error';
import { Money } from './money';
import { Product } from './product';
import { ProductId } from './product-id';
import { ProductName } from './product-name';
import { Sku } from './sku';
import { ProductCreated } from './events/product-created.event';
import { ProductPriceChanged } from './events/product-price-changed.event';
import { ProductPublished } from './events/product-published.event';

const aProduct = (priceInCents = 1000): Product =>
  Product.create({
    id: ProductId.generate(),
    sku: Sku.create('TSHIRT-001'),
    name: ProductName.create('T-shirt'),
    description: 'Cotton t-shirt',
    price: Money.create(priceInCents, 'EUR'),
  });

describe('Product', () => {
  it('starts as DRAFT and records ProductCreated', () => {
    const product = aProduct();
    expect(product.status).toBe('DRAFT');
    expect(product.pullEvents()[0]).toBeInstanceOf(ProductCreated);
  });

  it('publishes a product with positive price and records ProductPublished', () => {
    const product = aProduct();
    product.pullEvents();

    product.publish();

    expect(product.status).toBe('PUBLISHED');
    expect(product.pullEvents()[0]).toBeInstanceOf(ProductPublished);
  });

  it('refuses to publish with zero price', () => {
    const product = aProduct(0);
    expect(() => product.publish()).toThrow(DomainError);
    expect(product.status).toBe('DRAFT');
  });

  it('publishing twice is a no-op without a second event', () => {
    const product = aProduct();
    product.publish();
    product.pullEvents();

    product.publish();

    expect(product.pullEvents()).toHaveLength(0);
  });

  it('records ProductPriceChanged with old and new price', () => {
    const product = aProduct(1000);
    product.pullEvents();

    product.changePrice(Money.create(1500, 'EUR'));

    const [event] = product.pullEvents() as ProductPriceChanged[];
    expect(event).toBeInstanceOf(ProductPriceChanged);
    expect(event.oldPrice.amountInCents).toBe(1000);
    expect(event.newPrice.amountInCents).toBe(1500);
  });

  it('does not record an event when the price is unchanged', () => {
    const product = aProduct(1000);
    product.pullEvents();

    product.changePrice(Money.create(1000, 'EUR'));

    expect(product.pullEvents()).toHaveLength(0);
  });

  it('refuses to set price to zero on a published product', () => {
    const product = aProduct();
    product.publish();
    expect(() => product.changePrice(Money.zero('EUR'))).toThrow(DomainError);
  });

  it('refuses any change after archiving', () => {
    const product = aProduct();
    product.archive();

    expect(() => product.rename(ProductName.create('Other'))).toThrow(DomainError);
    expect(() => product.changePrice(Money.create(1, 'EUR'))).toThrow(DomainError);
    expect(() => product.publish()).toThrow(DomainError);
  });

  it('pullEvents empties the event list', () => {
    const product = aProduct();
    product.pullEvents();
    expect(product.pullEvents()).toHaveLength(0);
  });
});
