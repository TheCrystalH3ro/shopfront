import { DataSource } from 'typeorm';
import { DomainError } from '../../shared/domain/domain-error';
import { Money } from '../../domain/product/money';
import { Product } from '../../domain/product/product';
import { ProductId } from '../../domain/product/product-id';
import { ProductName } from '../../domain/product/product-name';
import { Sku } from '../../domain/product/sku';
import { dataSourceOptions } from '../database/data-source';
import { ProductOrmEntity } from './persistence/product.orm-entity';
import { TypeOrmProductRepository } from './typeorm-product.repository';

const aProduct = (sku: string): Product =>
  Product.create({
    id: ProductId.generate(),
    sku: Sku.create(sku),
    name: ProductName.create('T-shirt'),
    description: 'Cotton',
    price: Money.create(1999, 'EUR'),
  });

describe('TypeOrmProductRepository (integration)', () => {
  let dataSource: DataSource;
  let repository: TypeOrmProductRepository;

  beforeAll(async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) {
        throw new Error('TEST_DATABASE_URL is not set (see apps/catalog-service/.env)');
    }
    dataSource = new DataSource({ ...dataSourceOptions, url });
    await dataSource.initialize();
    await dataSource.runMigrations();
    repository = new TypeOrmProductRepository(dataSource.getRepository(ProductOrmEntity));
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE products');
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
        await dataSource.destroy();
    }
  });

  it('saves and loads a product by id and by sku', async () => {
    const product = aProduct('TSHIRT-001');
    await repository.save(product);

    const byId = await repository.findById(product.id);
    const bySku = await repository.findBySku(product.sku);

    expect(byId?.name.value).toBe('T-shirt');
    expect(byId?.price.equals(Money.create(1999, 'EUR'))).toBe(true);
    expect(bySku?.id.equals(product.id)).toBe(true);
  });

  it('persists state changes', async () => {
    const product = aProduct('TSHIRT-001');
    await repository.save(product);

    product.publish();
    await repository.save(product);

    expect((await repository.findById(product.id))?.status).toBe('PUBLISHED');
  });

  it('returns null for an unknown id', async () => {
    expect(await repository.findById(ProductId.generate())).toBeNull();
  });

  it('translates a unique violation into SKU_ALREADY_EXISTS', async () => {
    await repository.save(aProduct('TSHIRT-001'));

    await expect(repository.save(aProduct('TSHIRT-001'))).rejects.toMatchObject({
      code: 'SKU_ALREADY_EXISTS',
    });
    await expect(repository.save(aProduct('TSHIRT-001'))).rejects.toBeInstanceOf(DomainError);
  });

  it('lets only one of two concurrent saves with the same SKU win', async () => {
    const results = await Promise.allSettled([
      repository.save(aProduct('RACE-001')),
      repository.save(aProduct('RACE-001')),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
  });
});