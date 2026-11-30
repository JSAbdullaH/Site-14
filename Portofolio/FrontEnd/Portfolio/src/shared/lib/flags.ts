import type { DeviceType } from "./deviceTypes";

export const flags = {
  marketplace: false,
  devices: {
    phone: true,
    tablet: true,
    watch: true,
    laptop: true,
    desktop: true,
    tracker: false,
  } satisfies Record<DeviceType, boolean>,
};
