import type { ServiceDetails } from '../types/api';

export interface ServiceInclusions {
  included: string[];
  excluded: string[];
}

/** Normalizes "What's included" and "Not included" lists uniformly across all service types. */
export function buildServiceInclusions(details: ServiceDetails): ServiceInclusions {
  if (details.kind === 'TOUR_PACKAGE') {
    return {
      included: details.inclusions,
      excluded: details.exclusions,
    };
  }
  if (details.kind === 'HOTEL') {
    return {
      included: details.amenities,
      excluded: ['In-app payment (pay directly at the property)'],
    };
  }
  const included: string[] = [];
  if (details.languages.length > 0) {
    included.push(`Guided in ${details.languages.join(', ')}`);
  }
  if (details.specialties.length > 0) {
    included.push(`Focus: ${details.specialties.join(', ')}`);
  }
  if (details.licenseNo) {
    included.push(`Licensed guide (${details.licenseNo})`);
  }
  return {
    included,
    excluded: ['Transport and site entry fees unless agreed', 'Personal expenses and tips'],
  };
}
