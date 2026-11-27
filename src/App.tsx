import { useEffect } from 'react';
import { Loader } from './components/Loader';
import { Nav } from './components/Nav';
import { CanvasScene } from './components/CanvasScene';
import { HeroSection } from './components/HeroSection';
import { InsideSection } from './components/InsideSection';
import { ShopSection } from './components/ShopSection';
import { RangeSection } from './components/RangeSection';
import { Basket } from './components/Basket';
import { ProductDetailsDrawer } from './components/ProductDetailsDrawer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { useScrollSections } from './hooks/useScrollSections';
import { disposePackTextures } from './utils/textureCache';
import { scrollState } from './store/scrollState';

export default function App() {
  const { scrollToSection, scrollToInsideStep } = useScrollSections();

  useEffect(() => {
    const onResize = () => {
      scrollState.isMobile = window.innerWidth < 900;
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      disposePackTextures();
    };
  }, []);

  return (
    <div className="relative w-full min-h-screen overflow-x-clip bg-[#090A0F]">
      <Loader />
      <Nav onScrollToSection={scrollToSection} />
      <CanvasScene />
      <main>
        <HeroSection />
        <InsideSection onSelectStep={scrollToInsideStep} />
        <ShopSection />
        <RangeSection />
      </main>
      <Basket />
      <ProductDetailsDrawer />
      <WhatsAppFloat />
    </div>
  );
}
