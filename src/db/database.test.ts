import 'fake-indexeddb/auto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SquedifyDB } from './index';

// demoMode lee location.search al importar el módulo de la base de datos.
beforeAll(() => {
  Object.defineProperty(globalThis, 'location', { value: { search: '' }, configurable: true });
});

let db: SquedifyDB;

beforeAll(async () => {
  ({ db } = await import('./index'));
});

afterAll(async () => {
  await db?.delete().catch(() => undefined);
});

const profile = {
  id: 'main',
  name: 'Barbería de prueba',
  workingHours: { start: '09:00', end: '18:00' },
  slotDuration: 30,
  daysOpen: [1, 2, 3, 4, 5],
};
const service = { id: 's1', name: 'Corte', duration: 30, price: 120, color: '#0d9488' };
const client = { id: 'c1', name: 'Ana', phone: '4450000000' };
const appointment = {
  id: 'a1', clientId: 'c1', serviceId: 's1', date: '2026-01-05',
  startTime: '10:00', endTime: '10:30', status: 'scheduled' as const, revision: 0,
};

describe('base de datos Squedify (Dexie + fake-indexeddb)', () => {
  it('persiste perfil, servicios, clientes y citas entre aperturas', async () => {
    await db.business.put(profile);
    await db.services.put(service);
    await db.clients.put(client);
    await db.appointments.put(appointment);

    db.close();
    await db.open();

    expect((await db.business.get('main'))?.name).toBe('Barbería de prueba');
    expect((await db.services.get('s1'))?.duration).toBe(30);
    expect((await db.clients.get('c1'))?.phone).toBe('4450000000');
    const stored = await db.appointments.get('a1');
    expect(stored?.startTime).toBe('10:00');
    expect(stored?.revision).toBe(0);
  });

  it('consulta citas por fecha y actualiza su estado conservando índices', async () => {
    const byDate = await db.appointments.where('date').equals('2026-01-05').toArray();
    expect(byDate).toHaveLength(1);

    await db.appointments.update('a1', { status: 'cancelled', revision: 1 });

    const cancelled = await db.appointments.where('status').equals('cancelled').toArray();
    expect(cancelled.map((item) => item.id)).toContain('a1');
    expect((await db.appointments.get('a1'))?.revision).toBe(1);
  });
});
