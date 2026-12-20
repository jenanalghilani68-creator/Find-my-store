import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { ZONE_IMAGES } from '../data/mallData';
import type { ShopCategory } from '../types/mall';

interface WingsShowcaseProps {
  onExploreCategory: (category: ShopCategory) => void;
}

interface WingCardData {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  alt: string;
  category: ShopCategory;
  ctaLabel: string;
}

const WINGS: WingCardData[] = [
  {
    id: 'fashion-boulevard',
    title: 'North Atrium Fashion Boulevard',
    subtitle: 'Ground Floor & Level 1 · North Atrium',
    description:
      'Contemporary tailoring, minimalist staples, and athletic footwear arranged along the sunlit north concourse.',
    image: ZONE_IMAGES.fashionBoulevard,
    alt: 'Minimalist fashion gallery corridor with glass storefronts and pale stone flooring',
    category: 'Fashion',
    ctaLabel: 'Browse fashion stores',
  },
  {
    id: 'fragrance-gallery',
    title: 'Fragrance & Oud Gallery',
    subtitle: 'Ground Floor · West Gallery & East Promenade',
    description:
      'Discover Omani high perfumery, aged oud, bakhoor, and international beauty houses beside the central fountain.',
    image: ZONE_IMAGES.fragranceGallery,
    alt: 'Luxury perfumery boutique displaying amber glass flacons on travertine shelves',
    category: 'Fragrance & Beauty',
    ctaLabel: 'Explore fragrance & beauty',
  },
  {
    id: 'dining-terrace',
    title: 'Dining Terrace & Coffee Courts',
    subtitle: 'Ground Floor & Level 1 · South Terrace',
    description:
      'From Omani kahwa and artisanal bakeries to family dining overlooking the glass-roofed atrium.',
    image: ZONE_IMAGES.diningTerrace,
    alt: 'Sunlit specialty cafe and dining terrace surrounded by indoor greenery',
    category: 'Dining & Café',
    ctaLabel: 'Find cafés & dining',
  },
];

export function WingsShowcase({ onExploreCategory }: WingsShowcaseProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      id="wings"
      className="border-t border-hairline bg-surface py-14 lg:py-20"
      aria-labelledby="wings-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-accent">Mall Wings</p>
          <h2
            id="wings-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
          >
            Three signature districts inside the sample map
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
            Jump straight into curated retail zones across both floors. Zone photography is illustrative.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
          {WINGS.map((wing) => (
            <button
              key={wing.id}
              type="button"
              onClick={() => onExploreCategory(wing.category)}
              className="group flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone">
                {!failedImages[wing.id] ? (
                  <img
                    src={wing.image}
                    alt={wing.alt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [wing.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone to-accent-soft p-6 text-center">
                    <span className="font-display text-lg font-semibold text-ink">
                      {wing.title}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-muted">{wing.subtitle}</p>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-ink group-hover:text-accent transition-colors">
                  {wing.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {wing.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                  <span>{wing.ctaLabel}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
