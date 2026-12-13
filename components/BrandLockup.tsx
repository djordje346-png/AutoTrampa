import Image from 'next/image';

type BrandLockupProps = {
  header?: boolean;
  /** Use auto on surfaces that follow the application's light/dark theme. */
  variant?: 'dark' | 'light' | 'auto';
};

/** Approved vector logo shared by the headers, footers and sign-in screen. */
export default function BrandLockup({ header = false, variant = 'dark' }: BrandLockupProps) {
  const size = header
    ? 'h-[28px] w-[137px] min-[375px]:h-[31px] min-[375px]:w-[152px] sm:h-[34px] sm:w-[166px] lg:h-[38px] lg:w-[186px]'
    : 'h-[45px] w-[220px]';

  function logo(surface: 'dark' | 'light', visibility = '') {
    return (
      <Image
        src={`/brand/autotrampa-${surface}.svg`}
        alt="AutoTrampa.rs"
        width={1316}
        height={269}
        priority={header}
        unoptimized
        draggable={false}
        className={`h-full w-full object-contain ${visibility}`}
      />
    );
  }

  return (
    <span className={`inline-flex shrink-0 items-center justify-center leading-none ${size}`} translate="no">
      {variant === 'auto' ? (
        <>
          {logo('light', 'block dark:hidden')}
          {logo('dark', 'hidden dark:block')}
        </>
      ) : logo(variant)}
    </span>
  );
}
