import { useEffect } from 'react';
import TryTheLook from '../components/home/TryTheLook';
import { ServiceStrip, CategoryRunway, ProductTabs, Reels, Services, StitchBento, HowItWorks, CraftBand } from '../components/home/Sections';
import { Testimonials } from '../components/service';
import { useMenu } from '../lib/useMenu';
import { setHeroDark } from '../lib/heroTone';
import { useSeo } from '../lib/seo';
import '../home.css';

export default function Home() {
  const menu = useMenu();
  useSeo({
    title: 'Karigari — Ready-to-Wear & Doorstep Tailoring in Jaipur',
    description: 'Shop men’s, women’s and kids’ ethnic, Indo-Western and Western wear, or book a tailor at home in Jaipur — measured at your door, stitched by karigars, delivered back to you.',
    path: '/',
  });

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
    </div>
  );
}
