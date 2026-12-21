import PlantCare from '../../../views/PlantCare.jsx';
import { shareMetadata } from '../../../share.js';

export const generateMetadata = async ({ params }) => {
  const { id } = await params;
  return shareMetadata('fiche', id);
};

export default function Page() {
  return <PlantCare />;
}
