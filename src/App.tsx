import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './features/discover/Home';
import { BrightSide } from './features/discover/BrightSide';
import { StoryDetail } from './features/discover/StoryDetail';
import { MissionFlow } from './features/missions/MissionFlow';
import { DailyGood } from './features/missions/DailyGood';
import { SpreadHub } from './features/spread/SpreadHub';
import { LeaveSpark } from './features/spread/LeaveSpark';
import { DearStranger } from './features/spread/DearStranger';
import { PassItOn } from './features/spread/PassItOn';
import { GiftLanding } from './features/spread/GiftLanding';
import { HappyMail } from './features/inbox/HappyMail';
import { Listen } from './features/listen/Listen';
import { MyRipplePage } from './features/ripple/MyRipple';
import { About } from './features/discover/About';
import { SparkPage } from './features/map/SparkPage';
import { Spinner } from './components/ui';

// Leaflet and the scanner are the heaviest chunks, so they load only when opened.
const loadCityPulse = () => import('./features/map/CityPulse');
const CityPulse = lazy(loadCityPulse);

// Warm up the map while the rest of the app starts: its code, its style and its workers.
if (typeof window !== 'undefined') {
  const warm = () => {
    void loadCityPulse().then((m) => m.prewarmMap());
    void import('./features/map/mapStyle').then((m) => m.loadMunisonStyle()).catch(() => undefined);
  };
  if (location.pathname === '/map') warm();
  else ('requestIdleCallback' in window ? requestIdleCallback : (f: () => void) => setTimeout(f, 1500))(warm);
}
const Scan = lazy(() => import('./features/spread/Scan'));

export function App() {
  return (
    <Routes>
      <Route path="/gift/:token" element={<GiftLanding />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="brightside" element={<BrightSide />} />
        <Route path="brightside/:id" element={<StoryDetail />} />
        <Route path="daily-good" element={<DailyGood />} />
        <Route path="mission/:id" element={<MissionFlow />} />
        <Route path="map" element={<Suspense fallback={<Spinner label="Loading the map…" />}><CityPulse /></Suspense>} />
        <Route path="spark/:id" element={<SparkPage />} />
        <Route path="spread" element={<SpreadHub />} />
        <Route path="spread/spark" element={<LeaveSpark />} />
        <Route path="spread/stranger" element={<DearStranger />} />
        <Route path="spread/pass" element={<PassItOn />} />
        <Route path="scan" element={<Suspense fallback={<Spinner label="Starting scanner…" />}><Scan /></Suspense>} />
        <Route path="mail" element={<HappyMail />} />
        <Route path="listen" element={<Listen />} />
        <Route path="me" element={<MyRipplePage />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<div className="p-8 text-center">This page wandered off. <a className="underline" href="/">Back home</a></div>} />
      </Route>
    </Routes>
  );
}
