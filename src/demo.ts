import { addDays, format } from 'date-fns';
import { db } from '@/db';
import { demoMode } from './demoMode';

export async function prepareAgenda() {
  if (!demoMode) return;
  await db.transaction('rw', db.business, db.clients, db.services, db.appointments, async () => {
    if (await db.business.count()) return;
    await db.business.add({ id: 'studio', name: 'Estudio Alameda', workingHours: { start: '09:00', end: '17:00' }, daysOpen: [0,1,2,3,4,5,6], slotDuration: 30 });
    await db.services.bulkAdd([
      { id: 'cut', name: 'Corte', duration: 30, price: 160, color: '#0f766e' },
      { id: 'style', name: 'Peinado', duration: 60, price: 240, color: '#7759a6' }
    ]);
    await db.clients.bulkAdd([{ id: 'ana', name: 'Ana Solís' }, { id: 'leo', name: 'Leo Rivera' }]);
    const today = new Date();
    for (const offset of [0, 1, 2, 4]) {
      const date = format(addDays(today, offset), 'yyyy-MM-dd');
      await db.appointments.bulkAdd([
        { id: date + '-am', clientId: 'ana', serviceId: 'cut', date, startTime: '09:30', endTime: '10:00', status: 'scheduled' },
        { id: date + '-pm', clientId: 'leo', serviceId: 'style', date, startTime: '13:00', endTime: '14:00', status: 'scheduled' }
      ]);
    }
  });
}
