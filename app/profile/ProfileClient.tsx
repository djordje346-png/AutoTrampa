'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, Bell, Car, ChevronRight, CircleHelp, FileText, Inbox, LogOut, MapPin, Moon, Pencil, Phone, Plus, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { SignedOutPage } from '@/components/SignedOut';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { useTheme } from '@/hooks/use-theme';
import { useUser, initials } from '@/hooks/use-user';
import { requestPhoneAction } from '@/hooks/use-phone-gate';
import { usePreferences, type Preferences } from '@/hooks/use-preferences';
import { formatEuro } from '@/lib/cars';
import { MyGarageCar } from '@/types';
import CarForm from '@/components/CarForm';
import { ProfileEditSheet } from '@/components/ProfileEditSheet';
import { MobilePreferences } from '@/components/MobilePreferences';
import { brandLabel, modelLabel } from '@/lib/car-brands';

/** One line that says what the car would be swapped for, so the row can be read without opening it. */
function swapTerms(p: Preferences): string {
  const parts: string[] = [];
  if (p.tradePreference === 'cheaper') parts.push(p.minReceived > 0 ? `primam bar ${formatEuro(p.minReceived)}` : 'primam doplatu');
  else if (p.noTopUp) parts.push('bez moje doplate');
  else if (p.budget) parts.push(`doplata do ${formatEuro(p.budget)}`);
  else if (p.tradePreference === 'similar') parts.push('slična vrednost');
  else if (p.tradePreference === 'expensive') parts.push('skuplji auto');
  else parts.push('bilo koja doplata');
  if (p.radius && p.radius < 550) parts.push(`do ${p.radius} km`);
  return parts.length ? parts.join(' · ') : 'Nisu podešeni';
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 px-1 text-[13px] font-semibold text-app-muted">{title}</h2>
      <div className="divide-y divide-[hsl(var(--surface-border))] overflow-hidden rounded-2xl border border-surface bg-card-surface">{children}</div>
    </section>
  );
}

const rowClass = 'control-focus flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-hover-surface';

function RowBody({ icon, title, detail, right }: { icon: ReactNode; title: string; detail?: ReactNode; right?: ReactNode }) {
  return (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-app-secondary" aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-app-primary">{title}</span>
        {detail && <span className="mt-0.5 block text-[13px] leading-snug text-app-muted">{detail}</span>}
      </span>
      {right ?? <ChevronRight size={18} className="shrink-0 text-app-muted" aria-hidden="true" />}
    </>
  );
}

function Toggle({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-control' : 'border border-surface bg-elevated'}`}>
      <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-control-thumb shadow-sm transition-transform duration-200 ${on ? 'translate-x-5' : ''}`} />
    </span>
  );
}

export default function ProfileClient() {
  const router = useRouter();
  const { logout, isLoggedIn, userId, mounted: authReady } = useAuth();
  const { cars, selectedCar, addCar, selectCar, canAddCar, limit: garageLimit, mounted } = useGarage();
  const { theme, toggleTheme } = useTheme();
  const { user, profileReady, setEmailNotifications } = useUser();
  const { preferences, update: updatePreferences, mounted: preferencesReady } = usePreferences();
  const [showAddForm, setShowAddForm] = useState(false);
  const [preferencesCarId, setPreferencesCarId] = useState<string | null>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [saving, setSaving] = useState<'phone' | 'email' | null>(null);
  const activeCar = cars.length > 0 ? selectedCar : null;

  async function togglePhonePrivacy() {
    if (!preferencesReady || saving) return;
    setSaving('phone');
    const result = await updatePreferences({ phoneAfterMatch: !preferences.phoneAfterMatch });
    setSaving(null);
    if (!result.ok) toast.error(result.message || 'Podešavanje nije sačuvano. Pokušaj ponovo.');
  }

  async function toggleEmail() {
    if (!profileReady || saving) return;
    setSaving('email');
    const result = await setEmailNotifications(!user.emailNotifications);
    setSaving(null);
    if (!result.ok) toast.error(result.message || 'Podešavanje nije sačuvano. Pokušaj ponovo.');
  }

  async function handleLogout() {
    const result = await logout();
    if (!result.ok) {
      toast.error(result.message || 'Odjava nije uspela. Pokušaj ponovo.');
      return;
    }
    router.replace('/');
  }

  async function handleAddCar(car: MyGarageCar) {
    const result = await addCar(car);
    if (!result.ok) {
      toast.error(garageErrorMessage(result.error, 'add', garageLimit));
      return;
    }
    const createdId = result.id ?? car.id;
    selectCar(createdId);
    setShowAddForm(false);
    setPreferencesCarId(createdId);
    toast.success('Auto je dodat. Podesi šta bi prihvatio u zamenu.');
  }

  function openAddCarForm() {
    requestPhoneAction(() => setShowAddForm(true), profileReady && user.id === userId ? user.phone : null);
  }

  function openSwapTerms() {
    if (!activeCar) return openAddCarForm();
    setPreferencesCarId(activeCar.id);
  }

  if (authReady && !isLoggedIn) {
    return (
      <SignedOutPage
        heading="Profil"
        title="Nemaš aktivan nalog"
        description="Prijavi se da podesiš profil, uslove zamene i obaveštenja."
        reason="Prijavi se da otvoriš profil"
      />
    );
  }

  const header = (
    <header className="app-page-header safe-top">
      <div className="app-container py-4">
        <h1 className="app-page-title text-app-primary">Profil</h1>
      </div>
    </header>
  );

  if (!mounted || !authReady) {
    return (
      <div className="flex flex-col">
        {header}
        <div className="app-container space-y-3 pt-5">
          <div className="h-28 animate-pulse rounded-2xl bg-card-surface" />
          <div className="h-44 animate-pulse rounded-2xl bg-card-surface" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col pb-8">
      {header}

      {/* Phones: one column. Desktop: you and your swaps on the left, settings and help on the right. */}
      <div className="app-container grid items-start gap-5 pt-5 lg:grid-cols-2 lg:gap-8">
      <div className="grid gap-5">
      {/* Who you are, with one way to change it. */}
      <div>
        <div className="flex items-center gap-4 rounded-2xl border border-surface bg-card-surface p-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-xl font-black text-on-accent" aria-hidden="true">
            {initials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold text-app-primary">{user.name}</p>
            <p className="truncate text-[13px] text-app-muted">{user.email}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-app-muted">
              {user.city && <><MapPin size={12} aria-hidden="true" />{user.city}</>}
              {user.verified && <span className="ml-2 inline-flex items-center gap-1 font-semibold text-tone-positive"><Shield size={12} aria-hidden="true" />Verifikovan</span>}
            </p>
          </div>
          <button type="button" onClick={() => setShowEditProfile(true)} className="control-focus inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-surface px-3 text-[13px] font-semibold text-app-primary hover:bg-hover-surface">
            <Pencil size={14} aria-hidden="true" />Uredi
          </button>
        </div>
        {user.trades > 0 && (
          <p className="mt-2 px-1 text-[13px] text-app-muted">
            {user.trades} {user.trades % 10 >= 2 && user.trades % 10 <= 4 && (user.trades % 100 < 12 || user.trades % 100 > 14) ? 'zamene' : 'zamena'} · ocena {user.rating}
          </p>
        )}
      </div>

      <Group title="Zamena">
        <Link href="/messages?tab=offers" className={rowClass}>
          <RowBody icon={<Inbox size={18} />} title="Moje ponude" detail="Primljene i poslate ponude za zamenu" />
        </Link>
        <Link href="/garage" className={rowClass}>
          <RowBody
            icon={<Car size={18} />}
            title="Moja garaža"
            detail={activeCar ? `${brandLabel(activeCar.brand)} ${modelLabel(activeCar.model)} · ${formatEuro(activeCar.price)}${cars.length > 1 ? ` i još ${cars.length - 1}` : ''}` : 'Još nemaš dodat auto'}
            right={<span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-app-muted">{cars.length}/{garageLimit}<ChevronRight size={18} aria-hidden="true" /></span>}
          />
        </Link>
        {activeCar ? (
          <button type="button" onClick={openSwapTerms} className={rowClass} disabled={!preferencesReady}>
            <RowBody
              icon={<ArrowLeftRight size={18} />}
              title="Uslovi zamene"
              detail={preferencesReady ? `${cars.length > 1 ? `${brandLabel(activeCar.brand)} ${modelLabel(activeCar.model)}: ` : ''}${swapTerms(preferences)}` : 'Učitavanje…'}
            />
          </button>
        ) : canAddCar && (
          <button type="button" onClick={openAddCarForm} className={rowClass}>
            <RowBody icon={<Plus size={18} />} title="Dodaj svoj auto" detail="Besplatno, za par minuta. Tada možeš da šalješ i primaš ponude." />
          </button>
        )}
      </Group>

      </div>
      <div className="grid gap-5">
      <Group title="Podešavanja">
        <button type="button" role="switch" aria-checked={user.emailNotifications} onClick={() => void toggleEmail()} disabled={!profileReady || saving === 'email'} className={rowClass}>
          <RowBody icon={<Bell size={18} />} title="Obaveštenja na e-mail" detail="Kad stigne ponuda, odgovor ili nova poruka" right={<Toggle on={user.emailNotifications} />} />
        </button>
        <button type="button" role="switch" aria-checked={preferences.phoneAfterMatch} onClick={() => void togglePhonePrivacy()} disabled={!preferencesReady || saving === 'phone'} className={rowClass}>
          <RowBody icon={<Phone size={18} />} title="Sakrij moj broj telefona" detail={user.phone ? 'Dok je uključeno, broj ne vidi niko drugi. Dogovor ide porukama.' : 'Broj još nisi dodao. Dodaješ ga preko „Uredi“.'} right={<Toggle on={preferences.phoneAfterMatch} />} />
        </button>
        <button type="button" role="switch" aria-checked={theme === 'dark'} onClick={toggleTheme} className={rowClass}>
          <RowBody icon={<Moon size={18} />} title="Tamna tema" right={<Toggle on={theme === 'dark'} />} />
        </button>
      </Group>

      <Group title="Pomoć">
        <Link href="/help" className={rowClass}><RowBody icon={<CircleHelp size={18} />} title="Česta pitanja" /></Link>
        <Link href="/safety" className={rowClass}><RowBody icon={<ShieldCheck size={18} />} title="Bezbedna zamena" /></Link>
        <Link href="/terms" className={rowClass}><RowBody icon={<FileText size={18} />} title="Uslovi korišćenja" /></Link>
        <Link href="/privacy" className={rowClass}><RowBody icon={<ShieldAlert size={18} />} title="Politika privatnosti" /></Link>
      </Group>

      <div>
        <button type="button" onClick={() => void handleLogout()} className="control-focus flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-surface bg-card-surface text-[15px] font-semibold text-tone-negative hover:bg-hover-surface">
          <LogOut size={17} aria-hidden="true" />Odjavi se
        </button>
      </div>
      </div>
      </div>

      {preferencesCarId && selectedCar?.id === preferencesCarId && (
        <MobilePreferences key={preferencesCarId} hasGarageCar autoOpen hideTrigger onDismiss={() => setPreferencesCarId(null)} />
      )}
      {showAddForm && <CarForm onSave={handleAddCar} onCancel={() => setShowAddForm(false)} />}
      <ProfileEditSheet open={showEditProfile} onClose={() => setShowEditProfile(false)} />
    </div>
  );
}
