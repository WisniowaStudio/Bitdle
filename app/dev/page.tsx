import { notFound } from 'next/navigation';
import DevPreview from './DevPreview';

/** Podgląd okien i karty „reveal” do porównań wizualnych – tylko w trybie deweloperskim. */
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <DevPreview />;
}
