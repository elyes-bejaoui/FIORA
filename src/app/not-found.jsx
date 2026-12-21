import { Navigate } from '../router.jsx';

/** Adresse inconnue : retour à l'accueil. */
export default function NotFound() {
  return <Navigate to="/" />;
}
