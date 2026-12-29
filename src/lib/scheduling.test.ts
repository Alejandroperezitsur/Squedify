import { describe, expect, it } from 'vitest';
import { getAvailableSlots, hasOverlap, isOpenOn, nextOpenDay } from './scheduling';
import type { Appointment, BusinessProfile, WorkingHours } from '@/types';

const hours: WorkingHours = { start: '09:00', end: '12:00' };
const monday = '2026-12-28'; // lunes
const tuesday = '2026-12-29';

const profile: BusinessProfile = {
  id: 'p', name: 'Estudio', workingHours: hours, slotDuration: 30, daysOpen: [1, 2, 3, 4, 5],
};

const appointment = (overrides: Partial<Appointment> = {}): Appointment => ({
  id: 'a1', clientId: 'c1', serviceId: 's1', date: monday,
  startTime: '10:00', endTime: '10:30', status: 'scheduled', ...overrides,
});

describe('agenda y disponibilidad', () => {
  it('abre solo los días configurados y sugiere el siguiente día abierto', () => {
    expect(isOpenOn(monday, profile)).toBe(true);
    expect(isOpenOn('2027-01-02', profile)).toBe(false); // sábado
    expect(nextOpenDay('2027-01-02', profile)).toBe('2027-01-04'); // lunes
  });

  it('genera huecos dentro del horario y descarta los que no caben completos', () => {
    const slots = getAvailableSlots(monday, hours, 30, [], 60);
    expect(slots.map(s => s.time)).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00']);
    expect(slots.find(s => s.time === '11:00')?.available).toBe(true);
    expect(slots.find(s => s.time === '11:30')?.available).toBe(false);
    expect(slots.find(s => s.time === '12:00')?.available).toBe(false);
  });

  it('bloquea huecos que se solapan con una cita y libera los de citas canceladas', () => {
    const active = getAvailableSlots(monday, hours, 30, [appointment()], 30);
    expect(active.find(s => s.time === '09:30')?.available).toBe(true); // termina justo a las 10:00
    expect(active.find(s => s.time === '10:00')?.available).toBe(false);
    expect(active.find(s => s.time === '10:30')?.available).toBe(true);

    const cancelled = getAvailableSlots(monday, hours, 30, [appointment({ status: 'cancelled' })], 30);
    expect(cancelled.find(s => s.time === '10:00')?.available).toBe(true);
  });

  it('detecta traslapes ignorando la propia cita y citas canceladas', () => {
    const existing = [appointment()];
    expect(hasOverlap(appointment({ id: 'otra', startTime: '09:45', endTime: '10:15' }), existing)).toBe(true);
    expect(hasOverlap(appointment({ id: 'otra', startTime: '10:30', endTime: '11:00' }), existing)).toBe(false);
    expect(hasOverlap(appointment(), existing, 'a1')).toBe(false);
    expect(hasOverlap(appointment(), existing)).toBe(true);
    expect(hasOverlap(appointment({ id: 'otra', startTime: '10:15', endTime: '10:45' }), [appointment({ status: 'cancelled' })])).toBe(false);
    expect(hasOverlap(appointment({ id: 'otra', date: tuesday }), existing)).toBe(false);
  });

  it('devuelve lista vacía ante horarios o duraciones inválidas', () => {
    expect(getAvailableSlots(monday, { start: '12:00', end: '09:00' }, 30, [], 30)).toEqual([]);
    expect(getAvailableSlots(monday, hours, 0, [], 30)).toEqual([]);
    expect(getAvailableSlots(monday, hours, 30, [], -10)).toEqual([]);
  });
});
