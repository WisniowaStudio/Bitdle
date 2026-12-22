import type { Metadata } from 'next';
import AddForm from './AddForm';

export const metadata: Metadata = { title: 'bitdle · dodaj teksty', robots: { index: false } };

export default function Page() {
  return <AddForm />;
}
