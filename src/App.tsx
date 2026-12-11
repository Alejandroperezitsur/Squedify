import { demoMode } from '@/demoMode';
import { prepareAgenda } from '@/demo';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Scissors,
  Users,
  Settings,
  Plus,
} from 'lucide-react';
import { useBusinessStore } from '@/store/businessStore';
import { useServiceStore } from '@/store/serviceStore';
import { useClientStore } from '@/store/clientStore';
import { useAppointmentStore } from '@/store/appointmentStore';
import { useUIStore } from '@/store/uiStore';
import OnboardingPage from '@/pages/OnboardingPage';
import DashboardPage from '@/pages/DashboardPage';
import AgendaPage from '@/pages/AgendaPage';
import NewAppointmentPage from '@/pages/NewAppointmentPage';
import ServicesPage from '@/pages/ServicesPage';
import ClientsPage from '@/pages/ClientsPage';
import SettingsPage from '@/pages/SettingsPage';
import { Skeleton } from '@/components/ui/skeleton';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import type { AppPage } from '@/types';

const navItems: { page: AppPage; icon: typeof LayoutDashboard; label: string }[] = [
  { page: 'dashboard', icon: LayoutDashboard, label: 'Inicio' },
  { page: 'agenda', icon: CalendarDays, label: 'Agenda' },
  { page: 'services', icon: Scissors, label: 'Servicios' },
  { page: 'clients', icon: Users, label: 'Clientes' },
  { page: 'settings', icon: Settings, label: 'Ajustes' },
];

export default function App() {
  const { currentPage, setPage, toast: toastMsg, clearToast } = useUIStore();
  const { profile, loaded: businessLoaded, loadProfile } = useBusinessStore();
  const { loaded: servicesLoaded, loadServices } = useServiceStore();
  const { loaded: clientsLoaded, loadClients } = useClientStore();
  const { loaded: appointmentsLoaded, loadAppointments } = useAppointmentStore();
  const [initDone, setInitDone] = useState(false);
  const [initError, setInitError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const init = async () => {
      await prepareAgenda();
      await Promise.all([
        loadProfile(),
        loadServices(),
        loadClients(),
        loadAppointments(),
      ]);
      setInitDone(true);
    };
    void init().catch(() => setInitError(true));
  }, [loadAttempt, loadProfile, loadServices, loadClients, loadAppointments]);

  useEffect(() => {
    if (toastMsg) {
      toast[toastMsg.type](toastMsg.message);
      clearToast();
    }
  }, [toastMsg, clearToast]);

  if (initError) return (
    <main className="mx-auto max-w-sm space-y-4 p-6">
      <p role="alert">No se pudo cargar la agenda.</p>
      <button className="min-h-11 rounded-lg border px-4" onClick={() => {
        setInitError(false);
        setLoadAttempt(value => value + 1);
      }}>Reintentar</button>
    </main>
  );

  if (!initDone || !businessLoaded || !servicesLoaded || !clientsLoaded || !appointmentsLoaded) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-6" role="status">
        <span className="sr-only">Cargando agenda…</span>
        <Skeleton className="mx-auto h-10 w-36 rounded-lg motion-reduce:animate-none" />
        <Skeleton className="h-14 w-full rounded-xl motion-reduce:animate-none" />
        <Skeleton className="h-24 w-full rounded-xl motion-reduce:animate-none" />
        <Skeleton className="h-16 w-full rounded-xl motion-reduce:animate-none" />
      </main>
    );
  }

  // If no profile, force onboarding
  if (!profile) {
    return (
      <div className="h-screen w-screen bg-gray-50 overflow-hidden">
        <OnboardingPage />
      </div>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'agenda':
        return <AgendaPage />;
      case 'new-appointment':
        return <NewAppointmentPage />;
      case 'services':
        return <ServicesPage />;
      case 'clients':
        return <ClientsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="h-dvh w-full flex flex-col bg-gray-50 overflow-hidden">
      <Toaster position="top-center" richColors />
      {demoMode && <aside className="flex items-center justify-between bg-teal-900 px-4 text-sm text-white"><strong>Agenda de muestra</strong><a className="inline-flex min-h-11 items-center underline" href="./">Salir de la muestra</a></aside>}
      <main className="agenda-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-20">
        {renderPage()}
      </main>

      {/* Floating action button for new appointment */}
      {currentPage !== 'new-appointment' && currentPage !== 'onboarding' && (
        <button
          onClick={() => setPage('new-appointment')}
          className="appointment-fab fixed bottom-20 right-4 z-50 w-14 h-14 bg-teal-600 hover:bg-teal-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all active:scale-95"
          aria-label="Nueva cita"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Bottom nav */}
      <nav className="agenda-nav fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-2 pb-safe">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.page;
            return (
              <button
                key={item.page}
                onClick={() => setPage(item.page)}
                className={`flex flex-col items-center justify-center gap-0.5 w-16 h-full transition-colors ${
                  isActive ? 'text-teal-600' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
