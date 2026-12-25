import { toast as sonner } from 'sonner';

type Options = Parameters<typeof sonner.error>[1];
const open = new Set<string | number>();

function clearErrors() {
  open.forEach((id) => sonner.dismiss(id));
  open.clear();
}

/**
 * Sonner, with one difference: an error stays until it is closed or the next attempt
 * succeeds. Three seconds is not enough to read what went wrong and fix it.
 */
export const toast = Object.assign((...args: Parameters<typeof sonner>) => sonner(...args), {
  message: sonner.message,
  info: sonner.info,
  success(message: string, options?: Options) {
    clearErrors();
    return sonner.success(message, options);
  },
  warning(message: string, options?: Options) {
    return sonner.warning(message, { duration: 6000, ...options });
  },
  /** The same message twice is shown once. */
  error(message: string, options?: Options) {
    const id = sonner.error(message, { id: message, duration: Infinity, closeButton: true, ...options });
    open.add(id);
    return id;
  },
});
