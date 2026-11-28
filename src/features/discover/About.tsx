import { PageHeader } from '../../components/ui';
import { useApp } from '../../lib/store';

export function About() {
  const { mode } = useApp();
  return (
    <div className="space-y-5 text-sm leading-relaxed">
      <PageHeader kicker="About" title="MUNISON — Munich in Unison">
        Happiness is contagious. Pass it on. Hear it grow.
      </PageHeader>
      <section className="card space-y-2 p-5">
        <h2 className="font-display text-lg font-bold text-forest">What this is</h2>
        <p>MUNISON turns Munich’s good news into small good actions, those actions into Sparks on a shared map, and Sparks into music. It’s a HackaTUM prototype. It is not an official City of Munich service and implies no partnership.</p>
        <p>Success isn’t time on your phone. It’s what you do when you put it down.</p>
      </section>
      <section className="card space-y-2 p-5">
        <h2 className="font-display text-lg font-bold text-forest">Privacy</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>No account or location permission is needed. You get a pseudonymous anonymous session.</li>
          <li><strong>Public:</strong> Sparks you choose to put on CityPulse (text, approximate place rounded to ~100 m or a district/landmark, time). Never your identity.</li>
          <li><strong>Private:</strong> Dear Stranger and Pass It On messages are only visible to you and the one recipient. Neither side sees the other’s identity.</li>
          <li>We never track your live position. “Use my district” keeps only the district.</li>
          <li>Messages are filtered for links, contact details and unkind language; you can report or dismiss anything.</li>
          <li>You can delete your Sparks in My Ripple. Mood is optional and never used to judge or diagnose you.</li>
          <li>{mode === 'local' ? 'This instance runs in local demo mode: all data stays in your browser’s storage.' : 'Data is stored in a Supabase (PostgreSQL) database with row-level security.'}</li>
          <li>A prototype is not a GDPR compliance certification; a public launch would need a full review.</li>
        </ul>
      </section>
      <section className="card space-y-2 p-5">
        <h2 className="font-display text-lg font-bold text-forest">Sources & data</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>BrightSide stories link to their original publishers, mostly the official <a className="underline" href="https://ru.muenchen.de/" target="_blank" rel="noreferrer">Rathaus Umschau</a> and <a className="underline" href="https://stadt.muenchen.de/" target="_blank" rel="noreferrer">stadt.muenchen.de</a>, plus Abendzeitung München’s good-news series <a className="underline" href="https://www.abendzeitung-muenchen.de/muenchen/das-ist-gut/" target="_blank" rel="noreferrer">“Das ist gut”</a>. Titles are translated from German; summaries and missions are AI-assisted and labelled.</li>
          <li>District boundaries: <a className="underline" href="https://opendata.muenchen.de/dataset/vablock_stadtbezirke_opendata" target="_blank" rel="noreferrer">Landeshauptstadt München, Open Data</a>, Datenlizenz Deutschland – Namensnennung 2.0.</li>
          <li>Map: <a className="underline" href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> vector tiles (© OpenMapTiles, data © OpenStreetMap contributors), repainted in MUNISON’s watercolour style. Landmark drawings are original illustrations.</li>
          <li>Landmark outlines (Olympiapark, Englischer Garten, Isar, Marienplatz, Glockenbachviertel) are hand-drawn approximations.</li>
          <li>Sparks and messages marked “Demo” are invented examples seeded for the prototype, not real reports.</li>
          <li>All music is generated live from original motifs (Tone.js / Web Audio). No samples.</li>
        </ul>
      </section>
      <p className="text-center font-display text-lg text-forest italic">Every kindness starts with a spark. Every spark can create a ripple. Together, they become the pulse of Munich.</p>
    </div>
  );
}
