'use client';
// Liens et navigation de FIORA, au-dessus du routeur de Next.js.
import { useEffect } from 'react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams as useNextParams } from 'next/navigation';

/** Lien interne. Les pages avec un numéro (produits, fiches) ne sont pas préchargées : la boutique en montre des dizaines. */
export const Link = ({ to, ...props }) => <NextLink href={to} prefetch={/\d/.test(to) ? false : undefined} {...props} />;

/** Lien de menu : classe « active » sur la page ouverte (end = adresse exacte). */
export function NavLink({ to, end, className = '', ...props }) {
  const path = usePathname();
  const active = path === to || (!end && to !== '/' && path.startsWith(`${to}/`));
  return <Link to={to} className={active ? `${className} active`.trim() : className || undefined} aria-current={active ? 'page' : undefined} {...props} />;
}

/** navigate('/adresse'), navigate(-1), ou navigate('/adresse', { replace: true }) pour changer l'adresse sans recharger la page. */
export function useNavigate() {
  const router = useRouter();
  return (to, { replace } = {}) => {
    if (to === -1) window.history.length > 1 ? router.back() : router.push('/'); // page ouverte par un QR code : rien derrière
    else if (replace) window.history.replaceState(null, '', to);
    else router.push(to);
  };
}

/** [paramètres, changer(nouveaux, { replace })] : l'adresse change sans recharger la page. */
export function useSearchParams() {
  const params = useNextParams();
  const setParams = (next, { replace } = {}) => {
    const q = new URLSearchParams(next).toString();
    window.history[replace ? 'replaceState' : 'pushState'](null, '', window.location.pathname + (q && `?${q}`));
  };
  return [params, setParams];
}

/** Redirection dès l'affichage. */
export function Navigate({ to }) {
  const router = useRouter();
  useEffect(() => router.replace(to), [router, to]);
  return null;
}
