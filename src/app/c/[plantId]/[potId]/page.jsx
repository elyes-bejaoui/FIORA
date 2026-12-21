import { ShareCompo } from '../../../../views/Product.jsx';
import { shareMetadata } from '../../../../share.js';

export const generateMetadata = async ({ params }) => {
  const { plantId, potId } = await params;
  return shareMetadata('compo', plantId, potId);
};

export default function Page() {
  return <ShareCompo />;
}
