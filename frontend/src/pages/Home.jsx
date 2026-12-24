import { useEffect } from 'react';
import TryTheLook from '../components/home/TryTheLook';
import { ServiceStrip, CategoryRunway, ProductTabs, Reels, Services, StitchBento, HowItWorks, CraftBand, HomeFaq } from '../components/home/Sections';
import { Testimonials } from '../components/service';
import { useMenu } from '../lib/useMenu';
import { setHeroDark } from '../lib/heroTone';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';
import '../home.css';

export default function Home() {
  const menu = useMenu();
  useSeo({ ...PAGE_META['/'], path: '/' });

  useEffect(() => {
    setHeroDark(false); // light hero → dark header text
    return () => setHeroDark(true);
  }, []);

  return (
    <div className="home">
      <TryTheLook />
      <ServiceStrip />
      <CategoryRunway menu={menu?.menu} />
      <ProductTabs />
      <Reels />
      <Services />
      <StitchBento />
      <HowItWorks />
      <CraftBand />
      <Testimonials />
      <HomeFaq />
    </div>
  );
}
