/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { AssistantPanel } from './components/AssistantPanel';
import { DirectorySection } from './components/DirectorySection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { RouteExplorer } from './components/RouteExplorer';
import { WingsShowcase } from './components/WingsShowcase';
import { getShopById, getWaypointById } from './data/mallData';
import type { FloorId, Shop, ShopCategory } from './types/mall';
import { computeRoute } from './utils/pathfinding';

const DEFAULT_START_ID = 'gate-1';
const DEFAULT_DEST_ID = 'amouage';

export default function App() {
  const [startId, setStartId] = useState<string>(DEFAULT_START_ID);
  const [destinationId, setDestinationId] = useState<string>(DEFAULT_DEST_ID);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(DEFAULT_DEST_ID);
  const [activeFloor, setActiveFloor] = useState<FloorId>('G');

  // Directory filters
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [floorFilter, setFloorFilter] = useState<FloorId | 'ALL'>('ALL');

  // Assistant state
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | undefined>(undefined);

  const selectedShop = useMemo(
    () => (selectedShopId ? getShopById(selectedShopId) ?? null : null),
    [selectedShopId]
  );

  const route = useMemo(() => {
    const start = getWaypointById(startId);
    const dest = getWaypointById(destinationId);
    if (!start || !dest) return null;
    return computeRoute(start, dest);
  }, [startId, destinationId]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleOpenAssistant = useCallback((prompt?: string) => {
    setAssistantPrompt(prompt);
    setAssistantOpen(true);
  }, []);

  const handleConsumePrompt = useCallback(() => {
    setAssistantPrompt(undefined);
  }, []);

  const handleLocateShop = useCallback(
    (shop: Shop) => {
      setSelectedShopId(shop.id);
      setDestinationId(shop.id);
      setActiveFloor(shop.floor);
      scrollToSection('map-explorer');
    },
    [scrollToSection]
  );

  const handleApplyRoute = useCallback(
    (newStartId: string, newDestId: string) => {
      setStartId(newStartId);
      setDestinationId(newDestId);
      const destShop = getShopById(newDestId);
      if (destShop) {
        setSelectedShopId(destShop.id);
        setActiveFloor(destShop.floor);
      } else {
        const wp = getWaypointById(newDestId);
        if (wp) setActiveFloor(wp.floor);
      }
      scrollToSection('map-explorer');
    },
    [scrollToSection]
  );

  const handleJumpToSearch = useCallback(
    (query: string) => {
      setDirectoryQuery(query);
      setSelectedCategory('All');
      setFloorFilter('ALL');
      scrollToSection('directory');
    },
    [scrollToSection]
  );

  const handleExploreCategory = useCallback(
    (category: ShopCategory | string) => {
      setDirectoryQuery('');
      setSelectedCategory(category);
      setFloorFilter('ALL');
      scrollToSection('directory');
    },
    [scrollToSection]
  );

  const handleDestinationChange = useCallback((id: string) => {
    setDestinationId(id);
    const maybeShop = getShopById(id);
    if (maybeShop) {
      setSelectedShopId(maybeShop.id);
      setActiveFloor(maybeShop.floor);
    } else {
      const wp = getWaypointById(id);
      if (wp) setActiveFloor(wp.floor);
    }
  }, []);

  const handleStartChange = useCallback((id: string) => {
    setStartId(id);
    const wp = getWaypointById(id);
    if (wp) setActiveFloor(wp.floor);
  }, []);

  const handleSwapLocations = useCallback(() => {
    setStartId(destinationId);
    setDestinationId(startId);
    const nextDestShop = getShopById(startId);
    if (nextDestShop) {
      setSelectedShopId(nextDestShop.id);
      setActiveFloor(nextDestShop.floor);
    }
  }, [startId, destinationId]);

  const handleResetRoute = useCallback(() => {
    setStartId(DEFAULT_START_ID);
    setDestinationId(DEFAULT_DEST_ID);
    setSelectedShopId(DEFAULT_DEST_ID);
    setActiveFloor('G');
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Header
        onOpenAssistant={() => handleOpenAssistant()}
        onNavigateSection={scrollToSection}
      />

      <main>
        <HeroSection
          onSelectShopFromHero={handleLocateShop}
          onJumpToSearch={handleJumpToSearch}
          onOpenMap={() => scrollToSection('map-explorer')}
          onQuickCategory={handleExploreCategory}
          onOpenAssistant={handleOpenAssistant}
        />

        <RouteExplorer
          activeFloor={activeFloor}
          onFloorChange={setActiveFloor}
          startId={startId}
          destinationId={destinationId}
          onStartChange={handleStartChange}
          onDestinationChange={handleDestinationChange}
          onSwapLocations={handleSwapLocations}
          onResetRoute={handleResetRoute}
          selectedShop={selectedShop}
          onSelectShop={(shop) => {
            setSelectedShopId(shop.id);
            setActiveFloor(shop.floor);
          }}
          route={route}
          onOpenAssistant={handleOpenAssistant}
        />

        <WingsShowcase onExploreCategory={handleExploreCategory} />

        <DirectorySection
          searchQuery={directoryQuery}
          onSearchQueryChange={setDirectoryQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          floorFilter={floorFilter}
          onFloorFilterChange={setFloorFilter}
          selectedShopId={selectedShopId}
          onLocateShop={handleLocateShop}
          onOpenAssistant={handleOpenAssistant}
        />
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onOpenAssistant={() => handleOpenAssistant()}
      />

      <AssistantPanel
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        initialPrompt={assistantPrompt}
        onConsumeInitialPrompt={handleConsumePrompt}
        onLocateShop={handleLocateShop}
        onApplyRoute={handleApplyRoute}
      />
    </div>
  );
}
