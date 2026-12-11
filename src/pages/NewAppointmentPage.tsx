import { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowLeft, Sparkles, UserPlus, Check, AlertCircle } from 'lucide-react';
import { format, parseISO, addMinutes } from 'date-fns';
import { useBusinessStore } from '@/store/businessStore';
import { useServiceStore } from '@/store/serviceStore';
import { useClientStore } from '@/store/clientStore';
import { useAppointmentStore } from '@/store/appointmentStore';
import { useUIStore } from '@/store/uiStore';
import { getAvailableSlots, suggestBestSlots, hasOverlap, isOpenOn, nextOpenDay } from '@/lib/scheduling';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Appointment, Client, DeadTimeBlock } from '@/types';

interface AppointmentFormProps {
  existing?: Appointment;
  reservationGap?: DeadTimeBlock;
  onDone?: (saved?: Appointment) => void;
}

export default function NewAppointmentPage({ existing, reservationGap, onDone }: AppointmentFormProps = {}) {
  const profile = useBusinessStore((s) => s.profile);
  const services = useServiceStore((s) => s.services);
  const clients = useClientStore((s) => s.clients);
  const addClient = useClientStore((s) => s.addClient);
  const all = useAppointmentStore((s) => s.appointments);
  const appointments = useMemo(() => all.filter(a => a.id !== existing?.id), [all, existing?.id]);
  const loadAppointments = useAppointmentStore(s => s.loadAppointments);
  const updateAppointment = useAppointmentStore(s => s.updateAppointment);
  const selectedDate = useUIStore(s => s.selectedDate);
  const setSelectedDate = useUIStore(s => s.setSelectedDate);
  const addAppointment = useAppointmentStore((s) => s.addAppointment);
  const setPage = useUIStore((s) => s.setPage);
  const showToast = useUIStore((s) => s.showToast);

  const [date, setDate] = useState(existing?.date ?? selectedDate);
  const [selectedServiceId, setSelectedServiceId] = useState(existing?.serviceId ?? '');
  const [selectedClientId, setSelectedClientId] = useState(existing?.clientId ?? '');
  const [selectedTime, setSelectedTime] = useState(existing?.startTime ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [notesOpen, setNotesOpen] = useState(Boolean(existing?.notes));
  const [slotError, setSlotError] = useState('');
  const clientChange = useRef<HTMLButtonElement>(null);
  const focusClientInput = useRef(false);
  const slotsHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (slotError) slotsHeading.current?.focus();
  }, [slotError]);
  const [clientSearch, setClientSearch] = useState('');
  const [showNewClient, setShowNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [error, setError] = useState('');
  const [limitToGap, setLimitToGap] = useState(Boolean(reservationGap));
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const activeGap = limitToGap ? reservationGap : undefined;

  const selectedClient = clients.find(client => client.id === selectedClientId);
  const selectedService = services.find((s) => s.id === selectedServiceId);

  const closed = !!profile && date !== '' && !isOpenOn(date, profile);
  const nextDate = closed && profile ? nextOpenDay(date, profile) : undefined;
  function slotsForService(duration: number) {
    if (!profile || closed || !date) return [];
    const base = getAvailableSlots(date, profile.workingHours, profile.slotDuration, appointments, duration);
    return activeGap ? base.filter(slot =>
      slot.time >= activeGap.start && format(addMinutes(parseISO(date + 'T' + slot.time), duration), 'HH:mm') <= activeGap.end,
    ) : base;
  }

  const startChoices = selectedService ? slotsForService(selectedService.duration) : [];
  const slots = profile && selectedService
    ? suggestBestSlots(startChoices, appointments, date, selectedService.duration, profile.slotDuration)
    : [];
  const visibleServices = activeGap
    ? services.filter(service => slotsForService(service.duration).some(slot => slot.available))
    : services;
  const selectedSlotAvailable = slots.some(slot => slot.available && slot.time === selectedTime);
  const endTime = selectedTime && date && selectedService && selectedSlotAvailable
    ? format(addMinutes(parseISO(date + 'T' + selectedTime), selectedService.duration), 'HH:mm')
    : '';

  const filteredClients = useMemo(() => {
    if (!clientSearch.trim()) return clients;
    return clients.filter((c) =>
      c.name.toLowerCase().includes(clientSearch.toLowerCase())
    );
  }, [clients, clientSearch]);

  const handleCreateClient = async () => {
    if (!newClientName.trim()) return;
    const newClient: Client = {
      id: crypto.randomUUID(),
      name: newClientName.trim(),
      phone: newClientPhone || undefined,
    };
    await addClient(newClient);
    setSelectedClientId(newClient.id);
    setShowNewClient(false);
    setNewClientName('');
    setNewClientPhone('');
    setClientSearch(newClient.name);
  };

  const handleSubmit = async () => {
    if (submitting.current) return;
    setError('');
    if (!selectedService || !selectedClient || !selectedTime) {
      setError('Selecciona servicio, cliente y horario');
      return;
    }

    if (!endTime) { setError('Elige un horario disponible'); return; }

    const newApt: Appointment = {
      id: existing?.id ?? crypto.randomUUID(),
      clientId: selectedClient.id,
      serviceId: selectedService.id,
      date,
      startTime: selectedTime,
      endTime,
      status: 'scheduled',
      notes: notes || undefined,
    };

    function showSlotConflict() {
      setLimitToGap(false);
      setSelectedTime('');
      setSlotError('El horario acaba de ocuparse. Elige otra hora.');
    }
    if (hasOverlap(newApt, appointments)) {
      showSlotConflict();
      return;
    }

    submitting.current = true;
    setSaving(true);
    try {
      await (existing ? updateAppointment(newApt, existing) : addAppointment(newApt));
    } catch (error) {
      if (error instanceof Error && error.message === 'Horario ocupado') {
        await loadAppointments().catch(() => undefined);
        showSlotConflict();
      } else if (error instanceof Error && error.message === 'La cita cambió en otra pestaña') {
        onDone?.();
        showToast('La cita cambió en otra pestaña. Revisa la agenda actualizada.', 'error');
      } else {
        setError('No se pudo guardar la cita. Revisa el horario e inténtalo de nuevo.');
      }
      return;
    } finally {
      submitting.current = false;
      setSaving(false);
    }
    setSelectedDate(date);
    showToast(existing ? 'Cita reprogramada' : 'Cita creada con éxito', 'success');
    onDone?.(newApt);
    setPage('agenda');
  };

  return (
    <div data-appointment-form className="mx-auto max-w-lg space-y-4 px-4 pt-5 sm:pb-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onDone ? onDone() : setPage('agenda')}
          aria-label="Volver a la agenda"
          className="w-11 h-11 rounded-lg bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">{existing ? 'Reprogramar cita' : 'Nueva cita'}</h1>
      </div>

      {activeGap && <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2">
        <p className="text-sm font-semibold text-teal-950">Horario disponible · {activeGap.start}–{activeGap.end}</p>
        <button type="button" className="min-h-11 text-sm text-teal-900 underline" onClick={() => {
          setLimitToGap(false);
          setSelectedTime('');
        }}>Ver otros horarios</button>
      </div>}

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Service selection */}
      <div className="space-y-2">
        <Label>Servicio</Label>
        {services.length === 0 ? (
          <div className="bg-gray-50 rounded-xl p-4 text-center border border-gray-200">
            <p className="text-sm text-gray-500">No hay servicios creados</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => setPage('services')}
            >
              Crear servicio
            </Button>
          </div>
        ) : visibleServices.length === 0 ? (
          <p role="status" className="text-sm text-gray-700">Ningún servicio cabe en este horario.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {visibleServices.map((service) => (
              <button
                key={service.id}
                onClick={() => {
                  setSlotError('');
                  setSelectedServiceId(service.id);
                  setSelectedTime(activeGap ? slotsForService(service.duration).find(slot => slot.available)?.time ?? '' : '');
                }}
                aria-pressed={selectedServiceId === service.id}
                className={`p-3 rounded-xl border text-left transition-all ${
                  selectedServiceId === service.id
                    ? 'border-teal-500 bg-teal-50 shadow-sm'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: service.color }}
                  />
                  <span className="text-sm font-semibold text-gray-900 truncate">
                    {service.name}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{service.duration} min</p>
                {service.price && (
                  <p className="text-xs font-medium text-teal-600">${service.price}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Client selection */}
      <div className="space-y-2">
        {selectedClient ? <Label>Cliente</Label> : <Label htmlFor="appointment-client">Cliente</Label>}
        {!selectedClient && <div className="relative">
          <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            id="appointment-client"
            ref={element => {
              if (element && focusClientInput.current) {
                focusClientInput.current = false;
                element.focus();
              }
            }}
            value={clientSearch}
            onChange={(e) => {
              setClientSearch(e.target.value);
              setSelectedClientId('');
            }}
            placeholder="Buscar cliente..."
            className="min-h-11 pl-9 text-base"
          />
        </div>}

        {clientSearch && !selectedClient && filteredClients.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm max-h-40 overflow-y-auto">
            {filteredClients.map((client) => (
              <button
                key={client.id}
                onClick={() => {
                  setSelectedClientId(client.id);
                  setClientSearch(client.name);
                  requestAnimationFrame(() => clientChange.current?.focus());
                }}
                className="w-full min-h-11 px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between border-b border-gray-100 last:border-0"
              >
                <span className="text-sm text-gray-900">{client.name}</span>
                {client.phone && <span className="text-xs text-gray-400">{client.phone}</span>}
              </button>
            ))}
          </div>
        )}

        {clientSearch && !selectedClient && filteredClients.length === 0 && (
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500 mb-2">No encontrado</p>
            <Button
              variant="outline"
              size="sm"
              className="text-teal-600 border-teal-200"
              onClick={() => {
                setNewClientName(clientSearch);
                setShowNewClient(true);
              }}
            >
              <UserPlus className="w-3 h-3 mr-1" /> Crear "{clientSearch}"
            </Button>
          </div>
        )}

        {selectedClient && (
          <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3">
            <Check className="size-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span className="break-words text-sm font-medium text-teal-900">{selectedClient.name}</span>
            <button
              type="button"
              ref={clientChange}
              onClick={() => {
                focusClientInput.current = true;
                setSelectedClientId('');
                setClientSearch('');
              }}
              className="ml-auto min-h-11 min-w-11 shrink-0 text-sm text-teal-800 underline"
            >
              Cambiar
            </button>
          </div>
        )}
      </div>

      {/* Date */}
      <div className="space-y-2">
        <Label htmlFor="appointment-date">Fecha</Label>
        <Input
          id="appointment-date"
          type="date"
          value={date}
          onChange={(e) => {
            setLimitToGap(false);
            setSlotError('');
            setDate(e.target.value);
            setSelectedTime('');
          }}
          className="h-12"
        />
      </div>

      {closed && <aside className="rounded-xl bg-amber-50 p-4 text-amber-950">
        <p className="font-semibold">Negocio cerrado</p>
        {nextDate && <button className="min-h-11 underline" onClick={() => { setDate(nextDate); setSelectedTime(''); }}>Ir al próximo día disponible</button>}
      </aside>}
      {/* Time slots */}
      {selectedService && !closed && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 ref={slotsHeading} tabIndex={-1} className="scroll-mt-4 text-sm font-medium outline-none">Horario</h2>
            {slots.some((s) => s.recommended) && (
              <span className="text-xs text-teal-600 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Recomendados
              </span>
            )}
          </div>
          {slotError && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">{slotError}</p>}
          <div className="grid grid-cols-4 gap-2">
            {!slots.some(slot => slot.available) && <p className="col-span-4 py-2 text-sm text-gray-700">No quedan horarios para este servicio.</p>}
            {slots.map((slot) => (
              <button
                key={slot.time}
                disabled={!slot.available}
                aria-pressed={selectedTime === slot.time}
                onClick={() => { setSelectedTime(slot.time); setSlotError(''); }}
                className={`min-h-11 py-2.5 rounded-lg text-sm font-medium transition-all relative ${
                  !slot.available
                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                    : selectedTime === slot.time
                    ? 'bg-teal-600 text-white shadow-md'
                    : slot.recommended
                    ? 'bg-teal-50 text-teal-700 border-2 border-teal-300 hover:border-teal-400'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300'
                }`}
              >
                {slot.time}
                {slot.recommended && selectedTime !== slot.time && (
                  <Sparkles className="absolute -top-1 -right-1 w-3 h-3 text-teal-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <button type="button" aria-expanded={notesOpen} aria-controls="appointment-note"
          className="min-h-11 text-sm font-medium text-teal-800 underline" onClick={() => setNotesOpen(open => !open)}>
          {notesOpen ? 'Ocultar nota' : 'Agregar nota'}
        </button>
        <div id="appointment-note" hidden={!notesOpen}>
          <Label htmlFor="appointment-note-text">Nota (opcional)</Label>
          <textarea
            id="appointment-note-text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-2 h-20 w-full scroll-mb-4 resize-none rounded-xl border border-gray-300 px-3 py-2 text-base focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      <footer className="appointment-summary -mx-4 space-y-2 border-t border-gray-200 bg-white px-4 pt-3">
        <div className="flex items-baseline justify-between gap-3 text-sm text-gray-900" aria-live="polite">
          <div className="min-w-0">
            <strong className="break-words">{selectedService?.name ?? 'Selecciona un servicio'}</strong>
            <p className="text-gray-600">{endTime ? 'Inicio ' + selectedTime + ' · Termina ' + endTime : 'Selecciona un horario'}</p>
          </div>
          {selectedService?.price != null && <strong className="shrink-0 tabular-nums">
            {selectedService.price.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })}
          </strong>}
        </div>
        <Button
          onClick={handleSubmit}
          disabled={saving || closed || !selectedService || !selectedClient || !selectedSlotAvailable}
          className="h-12 w-full bg-teal-700 text-base hover:bg-teal-800"
        >
          {saving ? 'Guardando…' : existing ? 'Guardar cambio' : 'Crear cita'}
        </Button>
      </footer>

      {/* New client dialog */}
      <Dialog open={showNewClient} onOpenChange={setShowNewClient}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg">Nuevo cliente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={newClientName}
                onChange={(e) => setNewClientName(e.target.value)}
                placeholder="Nombre completo"
              />
            </div>
            <div className="space-y-2">
              <Label>Teléfono (opcional)</Label>
              <Input
                value={newClientPhone}
                onChange={(e) => setNewClientPhone(e.target.value)}
                placeholder="Ej: 555-1234"
              />
            </div>
            <Button
              onClick={handleCreateClient}
              disabled={!newClientName.trim()}
              className="w-full bg-teal-600 hover:bg-teal-700"
            >
              Crear cliente
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
