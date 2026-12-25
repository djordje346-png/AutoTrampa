'use client';

import { useEffect, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { toast } from '@/lib/toast';
import { BottomSheet } from '@/components/BottomSheet';
import { useUser, shortName, type UserProfile } from '@/hooks/use-user';
import { garageErrorMessage, useGarage } from '@/hooks/use-garage';
import { isValidPhoneNumber, normalizePhoneNumber } from '@/lib/phone';
import { CitySelect } from '@/components/CitySelect';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Field = 'name' | 'email' | 'phone' | 'city';

interface ProfileEditSheetProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileEditSheet({ open, onClose }: ProfileEditSheetProps) {
  const { user, updateUser } = useUser();
  const { cars, updateCar } = useGarage();
  const [draft, setDraft] = useState<UserProfile>(user);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  useEffect(() => {
    if (open) {
      setDraft(user);
      setErrors({});
    }
  }, [open, user]);

  function validate(): Partial<Record<Field, string>> {
    const next: Partial<Record<Field, string>> = {};
    if (draft.name.trim().length < 3) next.name = 'Unesi ime i prezime.';
    if (draft.email.trim() && !EMAIL_RE.test(draft.email.trim())) {
      next.email = 'E-mail nije ispravan.';
    }
    if (draft.phone.trim() && !isValidPhoneNumber(draft.phone)) {
      next.phone = 'Unesi ispravan broj telefona.';
    }
    return next;
  }

  async function save() {
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const cleaned: Partial<UserProfile> = {
      name: draft.name.trim(),
      phone: draft.phone.trim() ? normalizePhoneNumber(draft.phone) : '',
      city: draft.city.trim(),
    };

    const result = await updateUser(cleaned);
    if (!result.ok) {
      toast.error('Profil nije sačuvan.');
      return;
    }

    // Garage cars carry the owner's details onto their listing, so they have to
    // follow the profile rather than keep whatever was true when they were added.
    const carResults = await Promise.all(
      cars.map((car) =>
        updateCar({
          ...car,
          owner: {
            ...car.owner,
            name: shortName(cleaned.name!),
            city: cleaned.city || car.owner.city,
          },
        }),
      ),
    );

    const failedCarUpdate = carResults.find((carResult) => !carResult.ok);
    if (failedCarUpdate && !failedCarUpdate.ok) {
      toast.warning('Profil je sačuvan, ali podaci na jednom ili više oglasa nisu ažurirani.', {
        description: garageErrorMessage(failedCarUpdate.error, 'update'),
      });
    } else {
      toast.success('Profil sačuvan.');
    }
    onClose();
  }

  const inputBase =
    'h-11 w-full rounded-xl border bg-elevated px-3.5 text-sm text-app-primary dark:text-app-primary outline-none transition placeholder:text-app-muted focus:ring-2 focus:ring-brand-500/10';
  const ok = 'border-surface dark:border-surface hover:border-brand-500/40 focus:border-brand-500';
  const bad = 'border-tone-negative focus:border-tone-negative focus:ring-ring/15';

  const fields: { key: Field; label: string; placeholder: string; type?: string }[] = [
    { key: 'name', label: 'Ime i prezime', placeholder: 'Nikola Vukovic' },
    { key: 'email', label: 'E-mail', placeholder: 'nikola@example.com', type: 'email' },
    { key: 'phone', label: 'Telefon', placeholder: '+381 64 123 4567', type: 'tel' },
    { key: 'city', label: 'Grad', placeholder: 'Kosovska Mitrovica' },
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title="Uredi profil">
      <div className="space-y-4">
        {fields.map(({ key, label, placeholder, type }) => (
          <div key={key}>
            <label htmlFor={`profile-${key}`} className="mb-2 block text-sm font-semibold text-app-primary">
              {key === 'phone' ? 'Broj telefona' : label}
            </label>
            {key === 'city' ? (
              <CitySelect
                id="profile-city"
                value={draft.city}
                onChange={(city) => setDraft({ ...draft, city })}
                className={`${inputBase} ${errors.city ? bad : ok}`}
                invalid={Boolean(errors.city)}
              />
            ) : (
              <input
                id={`profile-${key}`}
                type={type ?? 'text'}
                value={draft[key]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                readOnly={key === 'email'}
                placeholder={placeholder}
                aria-invalid={Boolean(errors[key])}
                className={`${inputBase} ${errors[key] ? bad : ok}`}
              />
            )}
            {errors[key] && (
              <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-tone-negative">
                <TriangleAlert size={12} className="flex-shrink-0" />
                {errors[key]}
              </p>
            )}
          </div>
        ))}

        <p className="text-[12px] leading-relaxed text-app-muted">
          Ime i grad se prikazuju na oglasima. Broj telefona ostaje privatan.
        </p>

        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 rounded-xl bg-elevated py-3 text-sm font-semibold text-app-primary dark:text-app-primary transition-colors hover:bg-hover-surface"
          >
            Otkaži
          </button>
          <button
            onClick={save}
            className="btn-primary text-[14px] flex-1"
          >
            Sačuvaj
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
