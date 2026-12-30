import { useState, useMemo, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Plus, Clock, Filter } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { format, addDays, subDays, parseISO, startOfWeek, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { useBusinessStore } from '@/store/businessStore';
import { useAppointmentStore } from '@/store/appointmentStore';
import { useServiceStore } from '@/store/serviceStore';
import { useClientStore } from '@/store/clientStore';
import { useUIStore } from '@/store/uiStore';
import type { Appointment, DeadTimeBlock } from '@/types';
import NewAppointmentPage from './NewAppointmentPage';
import { detectDeadTime, isOpenOn, nextOpenDay } from '@/lib/scheduling';

export default function AgendaPage() {
  const [editing, setEditing] = useState<Appointment>();
  const [updatingId, setUpdatingId] = useState<string>();
  const [reservationGap, setReservationGap] = useState<DeadTimeBlock>();
  const [savedId, setSavedId] = useState<string>();
  const savedEntry = useRef<HTMLDivElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'scheduled' | 'completed' | 'cancelled'>('all');
  const showToast = useUIStore(s => s.showToast);

  useEffect(() => {
    if (!savedId) return;
    savedEntry.current?.focus();
  }, [savedId]);
  const update = useAppointmentStore(s => s.updateAppointment);
  const profile = useBusinessStore((s) => s.profile);
  const appointments = useAppointmentStore((s) => s.appointments);
  const services = useServiceStore((s) => s.services);
  const clients = useClientStore((s) => s.clients);
  const selectedDate = useUIStore((s) => s.selectedDate);
  const setSelectedDate = useUIStore((s) => s.setSelectedDate);
  const setPage = useUIStore((s) => s.setPage);


  const currentDate = parseISO(selectedDate);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const dayAppointments = useMemo(() => {
    return appointments
      .filter((a) => a.date === selectedDate && a.status !== 'cancelled')
      .filter((a) => filterStatus === 'all' || a.status === filterStatus)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [appointments, selectedDate, filterStatus]);

  const closed = !!profile && !isOpenOn(selectedDate, profile);
  const nextDate = closed && profile ? nextOpenDay(selectedDate, profile) : undefined;
  const deadBlocks = useMemo(() => {
    if (!profile || closed) return [];
    return detectDeadTime(selectedDate, profile.workingHours, appointments, 15);
  }, [selectedDate, profile, appointments, closed]);

  const getService = (id: string) => services.find((s) => s.id === id);
  const getClient = (id: string) => clients.find((c) => c.id === id);

  // Generate timeline
  const timelineItems = useMemo(() => {
    if (!profile) return [];
    const items: {
      type: 'appointment' | 'deadtime';
      startTime: string;
      endTime: string;
      data?: (typeof dayAppointments)[0];
      duration: number;
    }[] = [];

    dayAppointments.forEach((apt) => {
      items.push({
        type: 'appointment',
        startTime: apt.startTime,
        endTime: apt.endTime,
        data: apt,
        duration: 0,
      });
    });

    deadBlocks.forEach((block) => {
      items.push({
        type: 'deadtime',
        startTime: block.start,
        endTime: block.end,
        duration: block.duration,
      });
    });

    return items.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [dayAppointments, deadBlocks, profile]);

  const goPrev = () => {
    const newDate = subDays(currentDate, 1);
    setSelectedDate(format(newDate, 'yyyy-MM-dd'));
  };

  const goNext = () => {
    const newDate = addDays(currentDate, 1);
    setSelectedDate(format(newDate, 'yyyy-MM-dd'));
  };

  const cancelled = appointments.filter(appointment => appointment.date === selectedDate && appointment.status === 'cancelled');

  async function closeAppointment(appointment: Appointment, status: 'completed' | 'cancelled') {
    if (updatingId || (status === 'cancelled' && !confirm('¿Cancelar esta cita y liberar el horario?'))) return;
    setUpdatingId(appointment.id);
    try {
      await update({ ...appointment, status }, appointment);
      showToast(status === 'completed' ? 'Cita marcada como atendida.' : 'Cita cancelada. Horario disponible.', 'success');
    } catch (error) {
      const stale = error instanceof Error && error.message === 'La cita cambió en otra pestaña';
      showToast(stale ? 'La cita cambió en otra pestaña. Agenda actualizada.' : 'No se pudo actualizar la cita.', 'error');
    } finally {
      setUpdatingId(undefined);
    }
  }

  function closeForm(saved?: Appointment) {
    setEditing(undefined);
    setReservationGap(undefined);
    if (saved) setSavedId(saved.id);
  }

  if (editing || reservationGap) {
    return <NewAppointmentPage existing={editing} reservationGap={reservationGap} onDone={closeForm} />;
  }

  const dateLabel = format(currentDate, "EEEE, d MMM", { locale: es });

  return (
    <div className="px-4 pt-6 pb-4 space-y-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          aria-label="Día anterior"
          onClick={goPrev}
          className="w-11 h-11 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-gray-900 capitalize">{dateLabel}</p>
          <p className="text-xs text-gray-600">
            {dayAppointments.filter(appointment => appointment.status === 'scheduled').length} pendientes · {dayAppointments.filter(appointment => appointment.status === 'completed').length} atendidas
          </p>
        </div>
        <button
          aria-label="Día siguiente"
          onClick={goNext}
          className="w-11 h-11 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          aria-label="Filtros"
          onClick={() => setFilterOpen(true)}
          className="w-11 h-11 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Week strip */}
      <div className="flex gap-1">
        {weekDays.map((day) => {
          const isSelected = isSameDay(day, currentDate);
          const dayStr = format(day, 'yyyy-MM-dd');
          const count = appointments.filter(
            (a) => a.date === dayStr && a.status !== 'cancelled'
          ).length;
          return (
            <button
              key={dayStr}
              aria-pressed={isSelected}
              onClick={() => setSelectedDate(dayStr)}
              className={`flex-1 min-w-0 min-h-11 py-2 rounded-xl flex flex-col items-center gap-0.5 transition-colors ${
                isSelected
                  ? 'bg-teal-700 text-white shadow-md'
                  : 'bg-white text-gray-500 hover:bg-gray-50 border border-gray-100'
              }`}
            >
              <span className="text-[10px] font-medium uppercase">
                {format(day, 'EEE', { locale: es })}
              </span>
              <span className="text-sm font-bold">{format(day, 'd')}</span>
              {count > 0 && (
                <span
                  aria-hidden="true"
                  className={`text-[9px] font-bold px-1 rounded-full ${
                    isSelected ? 'bg-white/30' : 'bg-teal-100 text-teal-700'
                  }`}
                >
                  {count}
                </span>
              )}
              <span className="sr-only">
                {` ${format(day, 'MMMM', { locale: es })}${profile && !isOpenOn(dayStr, profile) ? ', cerrado' : ''}${count > 0 ? `, ${count} citas` : ''}`}
              </span>
            </button>
          );
        })}
      </div>

      {closed && <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <p className="font-semibold">Negocio cerrado</p>
        {nextDate && <button className="min-h-11 underline" onClick={() => setSelectedDate(nextDate)}>Ir al próximo día disponible</button>}
      </aside>}

      {/* Timeline */}
      <div className="space-y-2">
        {timelineItems.length === 0 && !closed ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
            <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-500">Sin citas este día</p>
            <p className="text-xs text-gray-500 mt-1">
              La agenda está libre. Aprovecha para organizar nuevos turnos.
            </p>
            <button
              onClick={() => setPage('new-appointment')}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 hover:text-teal-700"
            >
              <Plus className="w-4 h-4" /> Nueva cita
            </button>
          </div>
        ) : (
          timelineItems.map(item => {
            if (item.type === 'appointment' && item.data) {
              const appointment = item.data;
              const service = getService(appointment.serviceId);
              const client = getClient(appointment.clientId);
              const justSaved = appointment.id === savedId;
              return (
                <div
                  key={appointment.id}
                  ref={justSaved ? savedEntry : undefined}
                  tabIndex={justSaved ? -1 : undefined}
                  className={'bg-white rounded-xl p-4 border shadow-sm flex items-start gap-3 ' + (justSaved ? 'booking-saved border-teal-500' : 'border-gray-200')}
                >
                  <div
                    className="w-1.5 h-full min-h-[40px] rounded-full shrink-0 self-stretch"
                    style={{ backgroundColor: service?.color || '#0f766e' }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="text-sm font-semibold text-gray-900">
                        {client?.name || 'Cliente'}
                      </p>
                      <span className="text-xs text-gray-700 tabular-nums">
                        {item.data.startTime}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {service?.name || 'Servicio'} · {item.data.startTime} - {item.data.endTime}
                    </p>
                    {appointment.status === 'scheduled' && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 text-sm">
                        <button type="button" disabled={Boolean(updatingId)} className="min-h-11 rounded-lg bg-teal-50 px-3 font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
                          onClick={() => void closeAppointment(appointment, 'completed')}>Marcar como atendida</button>
                        <button type="button" disabled={Boolean(updatingId)} className="min-h-11 text-teal-800 underline" onClick={() => setEditing(appointment)}>Reprogramar</button>
                        <button type="button" disabled={Boolean(updatingId)} className="min-h-11 text-gray-600 underline"
                          onClick={() => void closeAppointment(appointment, 'cancelled')}>Cancelar cita</button>
                      </div>
                    )}
                    {item.data.notes && (
                      <p className="text-xs text-gray-500 mt-1 italic">{item.data.notes}</p>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      item.data.status === 'completed'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {item.data.status === 'completed' ? 'Atendida' : 'Pendiente'}
                  </span>
                </div>
              );
            } else {
              return (
                <div
                  key={item.startTime + '-' + item.endTime}
                  className="flex flex-wrap items-center justify-between gap-x-3 rounded-xl border border-dashed border-teal-300 bg-teal-50/70 px-3 py-1"
                >
                  <div className="flex items-center gap-2 text-sm text-teal-950">
                    <Clock aria-hidden="true" className="size-4 shrink-0 text-teal-700" />
                    <span className="tabular-nums">{item.startTime}–{item.endTime}</span>
                    <span className="text-xs text-teal-900">{item.duration} min</span>
                  </div>
                  <button
                    type="button"
                    className="min-h-11 rounded-md px-2 text-sm font-semibold text-teal-900 hover:underline focus-visible:outline-2"
                    onClick={() => {
                      setSavedId(undefined);
                      setReservationGap({ start: item.startTime, end: item.endTime, duration: item.duration });
                    }}
                  >Reservar aquí<span className="sr-only"> de {item.startTime} a {item.endTime}</span></button>
                </div>
              );
            }
          })
        )}
      </div>
      {cancelled.length > 0 && (
        <details className="rounded-xl border border-gray-200 bg-white px-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-gray-700">
            Citas canceladas ({cancelled.length})
          </summary>
          <ul className="space-y-2 border-t py-3 text-sm text-gray-600">
            {cancelled.map(appointment => (
              <li key={appointment.id} className="flex flex-wrap justify-between gap-x-3">
                <span>{getClient(appointment.clientId)?.name ?? 'Cliente'} · {getService(appointment.serviceId)?.name ?? 'Servicio'}</span>
                <span className="tabular-nums">{appointment.startTime}–{appointment.endTime}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
      <DialogContent className="p-4 sm:p-6" showCloseButton>
        <DialogHeader>
          <DialogTitle>Filtrar citas</DialogTitle>
          <DialogDescription>Selecciona el estado de las citas que deseas ver.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <button
            onClick={() => { setFilterStatus('all'); setFilterOpen(false); }}
            className={`w-full text-left px-4 py-2 rounded-lg text-sm ${filterStatus === 'all' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Todas las citas
          </button>
          <button
            onClick={() => { setFilterStatus('scheduled'); setFilterOpen(false); }}
            className={`w-full text-left px-4 py-2 rounded-lg text-sm ${filterStatus === 'scheduled' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Pendientes
          </button>
          <button
            onClick={() => { setFilterStatus('completed'); setFilterOpen(false); }}
            className={`w-full text-left px-4 py-2 rounded-lg text-sm ${filterStatus === 'completed' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Atendidas
          </button>
          <button
            onClick={() => { setFilterStatus('cancelled'); setFilterOpen(false); }}
            className={`w-full text-left px-4 py-2 rounded-lg text-sm ${filterStatus === 'cancelled' ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-gray-700 hover:bg-gray-50'}`}
          >
            Canceladas
          </button>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <button className="w-full rounded-lg bg-white border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
              Cerrar
            </button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </div>
  );
}
