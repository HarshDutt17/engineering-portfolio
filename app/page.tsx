import { About } from '@/components/About';
import { Contact } from '@/components/Contact';
import { Hero } from '@/components/Hero';
import { Ledger } from '@/components/Ledger';
import { OffTheClock } from '@/components/OffTheClock';
import { OnCall } from '@/components/OnCall';
import { Work } from '@/components/Work';

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <Ledger />
      <Work />
      <OnCall />
      <OffTheClock />
      <About />
      <Contact />
    </main>
  );
}
