import { DomainError } from '../../shared/domain/domain-error';
import type { DomainEvent } from '../../shared/domain/domain-event';
import type { DomainEventPublisher } from '../ports/domain-event-publisher';
import { InMemoryProductRepository } from '../../infrastructure/product/in-memory-product.repository';
import { ProductCreated } from '../../domain/product/events/product-created.event';
import { CreateProductCommand } from './create-product.command';
import { CreateProductHandler } from './create-product.handler';

class RecordingPublisher implements DomainEventPublisher {
  published: DomainEvent[] = [];
  async publish(events: DomainEvent[]): Promise<void> {
    this.published.push(...events);
  }
}

const command = (sku = 'TSHIRT-001') =>
  new CreateProductCommand(sku, 'T-shirt', 'Cotton', 1999, 'EUR');

describe('CreateProductHandler', () => {
  let repository: InMemoryProductRepository;
  let publisher: RecordingPublisher;
  let handler: CreateProductHandler;

  beforeEach(() => {
    repository = new InMemoryProductRepository();
    publisher = new RecordingPublisher();
    handler = new CreateProductHandler(repository, publisher);
  });

  it('saves the product and publishes ProductCreated', async () => {
    const { id } = await handler.execute(command());

    expect(publisher.published[0]).toBeInstanceOf(ProductCreated);
    expect(repository.allStates().map((s) => s.id.value)).toContain(id);
  });

  it('rejects a duplicate SKU, case-insensitively', async () => {
    await handler.execute(command('TSHIRT-001'));

    await expect(handler.execute(command('tshirt-001'))).rejects.toThrow(DomainError);
    expect(publisher.published).toHaveLength(1);
  });
});
