import React from 'react';
import type { ComponentType, SavedBuildItem } from '../../types';
import { thumbnailUrl } from '../../utils/images';
import { SLOT_NAMES } from '../../utils/specLabel';
import { CrossIcon } from '../ui/icons';

interface BuildRouteProps {
  slots: ComponentType[];
  items: SavedBuildItem[];
}

const markClass = (item?: SavedBuildItem) => {
  if (!item) return 'bg-white border-[#bbc5e9]';
  if (!item.isAvailable) return 'bg-alert border-alert text-white';
  return 'bg-brand border-brand';
};

const BuildRoute: React.FC<BuildRouteProps> = ({ slots, items }) => {
  const stations = slots.map((slot) => ({ slot, item: items.find((item) => item.category === slot) }));

  return (
    <ol className="mt-3 flex">
      {stations.map(({ slot, item }, index) => {
        const previous = stations[index - 1]?.item;
        const connected = item?.isAvailable && previous?.isAvailable;

        return (
          <li key={slot} className="relative flex-1 min-w-0 flex flex-col items-center text-center">
            {index > 0 && (
              <span className={`absolute right-1/2 top-[71px] sm:top-[99px] w-full h-1.5 ${connected ? 'bg-brand' : 'bg-line'}`} />
            )}
            <span className="h-14 sm:h-21 w-full px-0.5 sm:px-1 flex items-center justify-center text-xs max-[359px]:text-[11px] sm:text-[13px] leading-tight text-ink-soft">
              {!item && 'Not chosen'}
              {item?.imageUrl && (
                <img
                  src={thumbnailUrl(item.imageUrl, 200)}
                  alt=""
                  loading="lazy"
                  className={`max-w-full sm:max-w-23 max-h-full object-contain ${item.isAvailable ? '' : 'opacity-40'}`}
                />
              )}
            </span>
            <span className={`relative z-1 mt-2 mb-1.5 w-5 h-5 flex items-center justify-center rounded-full border-4 ${markClass(item)}`}>
              {item && !item.isAvailable && <CrossIcon className="w-3.5 h-3.5 shrink-0" />}
            </span>
            <span className="text-[13px] max-[359px]:text-[11px] sm:text-[15px] font-bold leading-tight" title={SLOT_NAMES[slot]}>
              {slot === 'FlightController' ? 'FC' : SLOT_NAMES[slot]}
            </span>
            {item && (
              <span className="max-sm:sr-only px-1.5 text-[13px] leading-snug text-ink-soft wrap-anywhere line-clamp-2" title={item.productName}>
                {item.quantity > 1 && `${item.quantity} × `}{item.productName}
              </span>
            )}
            {item && !item.isAvailable && (
              <span className="max-sm:sr-only text-[13px] font-semibold text-alert-ink">No longer sold</span>
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default BuildRoute;
