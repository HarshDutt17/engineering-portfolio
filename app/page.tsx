import { About } from '@/components/About';
import { Contact } from '@/components/Contact';
import { Hero } from '@/components/Hero';
import { Intro } from '@/components/Intro';
import { Ledger } from '@/components/Ledger';
import { OnCall } from '@/components/OnCall';
import { RiotMarquee } from '@/components/RiotMarquee';
import { Thread } from '@/components/Thread';
import { Work } from '@/components/Work';
import { homeJsonLd, jsonLdScript } from '@/lib/seo';

export default function Home() {
  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(homeJsonLd()) }} />
      <Hero />
      <Intro />
      <RiotMarquee />
      <Ledger />
      <Work />
      <OnCall />
      <About />
      <Contact />
      <Thread />
    </main>
  );
}
