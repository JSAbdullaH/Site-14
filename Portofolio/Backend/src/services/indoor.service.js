const config = require('../config');
const AppError = require('../utils/AppError');
const siteModel = require('../models/site.model');

const VENUE_URL = 'https://positioning-api.indooratlas.com/v1/venues/';
// IndoorAtlas image links expire and change between requests, so they are kept only briefly.
const CACHE_MS = 60 * 1000;
const TIMEOUT_MS = 8000;

const cache = new Map();

const corner = (c) =>
  c && Number.isFinite(c.lat) && Number.isFinite(c.lon) ? { lat: c.lat, lng: c.lon } : null;

function toFloor(fp) {
  const image = fp.image || {};
  const floor = {
    id: String(fp.id),
    name: fp.name || null,
    floor_number: Number.isFinite(fp.floorNumber) ? fp.floorNumber : null,
    image_url: typeof image.url === 'string' && image.url.startsWith('https://') ? image.url : null,
    top_left: corner(image.topLeft),
    top_right: corner(image.topRight),
    bottom_left: corner(image.bottomLeft),
    bottom_right: corner(image.bottomRight),
  };
  return floor.image_url && floor.top_left && floor.top_right && floor.bottom_left ? floor : null;
}

async function fetchVenue(venueId) {
  const hit = cache.get(venueId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.floors;

  let res;
  try {
    res = await fetch(`${VENUE_URL}${encodeURIComponent(venueId)}?key=${encodeURIComponent(config.INDOORATLAS_API_KEY)}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AppError(502, 'INDOOR_MAP_UNAVAILABLE', 'IndoorAtlas did not answer. Try again in a moment.');
  }
  if (res.status === 404) {
    throw new AppError(404, 'INDOOR_VENUE_NOT_FOUND', 'IndoorAtlas has no location with this ID. Check it on the site page.');
  }
  if (res.status === 401 || res.status === 403) {
    throw new AppError(502, 'INDOOR_MAP_UNAVAILABLE', 'IndoorAtlas refused the API key. It needs the Positioning API scope.');
  }
  if (!res.ok) throw new AppError(502, 'INDOOR_MAP_UNAVAILABLE', 'IndoorAtlas could not send the floor plans.');

  const body = await res.json();
  const floors = (Array.isArray(body.floorPlans) ? body.floorPlans : [])
    .map(toFloor)
    .filter(Boolean)
    .sort((a, b) => (a.floor_number ?? 0) - (b.floor_number ?? 0));
  cache.set(venueId, { at: Date.now(), floors });
  return floors;
}

async function indoorMap(auth, siteId) {
  const site = await siteModel.findInCompany(auth.companyId, siteId);
  if (!site) throw new AppError(404, 'NOT_FOUND', 'Site not found');
  const venueId = site.indoorAtlasVenueId;
  if (!venueId) return { venue_id: null, floors: [] };
  if (!config.INDOORATLAS_API_KEY) {
    throw new AppError(503, 'INDOOR_MAP_NOT_CONFIGURED', 'Set INDOORATLAS_API_KEY on the server to show floor plans.');
  }
  return { venue_id: venueId, floors: await fetchVenue(venueId) };
}

module.exports = { indoorMap };
