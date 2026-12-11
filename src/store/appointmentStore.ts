import { create } from 'zustand';
import type { Appointment } from '@/types';
import { hasOverlap, isOpenOn } from '@/lib/scheduling';
import { db } from '@/db';

interface AppointmentState {
  appointments: Appointment[];
  loaded: boolean;
  loadAppointments: () => Promise<void>;
  addAppointment: (appointment: Appointment) => Promise<void>;
  updateAppointment: (appointment: Appointment) => Promise<void>;
  deleteAppointment: (id: string) => Promise<void>;
  getAppointmentsByDate: (date: string) => Appointment[];
  getAppointmentsByClient: (clientId: string) => Appointment[];
}

async function checkAvailability(appointment: Appointment) {
  if (appointment.status !== 'scheduled') return;
  const profile = await db.business.toCollection().first();
  if (!profile || !isOpenOn(appointment.date, profile) ||
      !profile.workingHours || appointment.startTime < profile.workingHours.start ||
      appointment.endTime > profile.workingHours.end || appointment.endTime <= appointment.startTime) {
    throw new Error('Fuera del horario de atención');
  }
  const day = await db.appointments.where('date').equals(appointment.date).toArray();
  if (hasOverlap(appointment, day, appointment.id)) throw new Error('Horario ocupado');
}

export const useAppointmentStore = create<AppointmentState>((set, get) => ({
  appointments: [],
  loaded: false,
  loadAppointments: async () => {
    const items = await db.appointments.toArray();
    set({ appointments: items, loaded: true });
  },
  addAppointment: async (appointment) => {
    await db.transaction('rw', db.appointments, db.business, async () => {
      await checkAvailability(appointment);
      await db.appointments.add(appointment);
    });
    set({ appointments: [...get().appointments, appointment] });
  },
  updateAppointment: async (appointment) => {
    await db.transaction('rw', db.appointments, db.business, async () => {
      await checkAvailability(appointment);
      await db.appointments.put(appointment);
    });
    set({
      appointments: get().appointments.map((a) =>
        a.id === appointment.id ? appointment : a
      ),
    });
  },
  deleteAppointment: async (id) => {
    await db.appointments.delete(id);
    set({
      appointments: get().appointments.filter((a) => a.id !== id),
    });
  },
  getAppointmentsByDate: (date) =>
    get().appointments
      .filter((a) => a.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
  getAppointmentsByClient: (clientId) =>
    get().appointments
      .filter((a) => a.clientId === clientId)
      .sort((a, b) => a.startTime.localeCompare(b.startTime)),
}));
