/** The border between listings within the chosen distance and the ones farther away. */
export function FarDivider({ hasNear, km }: { hasNear: boolean; km: number }) {
  return (
    <div className="col-span-full rounded-xl border border-surface bg-elevated/50 px-4 py-3" role="status">
      <p className="text-[14px] font-semibold text-app-primary">{hasNear ? `Dalje od ${km} km` : `Nema oglasa do ${km} km`}</p>
      <p className="mt-1 text-xs leading-5 text-app-secondary">
        Ispod su oglasi iz ostalih mesta.
      </p>
    </div>
  );
}
