import { createContext, use } from 'react';

/** How much of the window the banner takes away from the screens. */
export const BannerHeight = createContext(0);

export const useBannerHeight = () => use(BannerHeight);
