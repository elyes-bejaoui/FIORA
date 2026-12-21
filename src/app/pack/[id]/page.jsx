import { SharePack } from '../../../views/ShareView.jsx';
import { shareMetadata } from '../../../share.js';

export const generateMetadata = async ({ params }) => {
  const { id } = await params;
  return shareMetadata('pack', id);
};

export default function Page() {
  return <SharePack />;
}
