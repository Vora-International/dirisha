// GET /api/weather?town=nairobi  ->  the weather now, in the few numbers the building needs.
// Source: MET Norway Locationforecast 2.0. Free, no key, licence CC BY 4.0 (credit is required on the site).
const TOWNS = {
  nairobi: [-1.29, 36.82],
  rongai: [-1.4, 36.76],
  ruiru: [-1.15, 36.96],
  thika: [-1.03, 37.07],
  machakos: [-1.52, 37.26],
  nakuru: [-0.3, 36.07],
  nyeri: [-0.42, 36.95],
  eldoret: [0.52, 35.27],
  kisumu: [-0.1, 34.76],
  mombasa: [-4.05, 39.67],
};
const WHO = 'HalisiRent/1.0 (+https://vorainternational.com)'; // MET blocks callers that do not say who they are

export function read(json, now = Date.now()) {
  const all = json.properties.timeseries;
  // the last entry that has already started
  const t = all.filter((x) => Date.parse(x.time) <= now).pop() || all[0];
  const d = t.data.instant.details,
    h1 = t.data.next_1_hours,
    h6 = t.data.next_6_hours,
    code = (h1 || h6)?.summary?.symbol_code || '',
    mm = h1 ? h1.details.precipitation_amount : h6 ? h6.details.precipitation_amount / 6 : 0;
  return {
    cloud: Math.min(1, Math.max(0, (d.cloud_area_fraction ?? 0) / 100)), // 0 clear, 1 fully covered
    rain: Math.round((mm || 0) * 10) / 10, // millimetres an hour
    thunder: code.includes('thunder'),
    fog: code.startsWith('fog'),
    wind: d.wind_speed ?? 0, // metres a second
    windFrom: d.wind_from_direction ?? 0, // degrees, 0 is north
    temp: d.air_temperature ?? null,
    at: t.time,
  };
}

const send = (body, status, cache) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': cache },
  });

export async function GET(request) {
  const town = new URL(request.url).searchParams.get('town') || 'nairobi';
  if (!Object.hasOwn(TOWNS, town)) return send({ error: 'unknown town' }, 400, 'public, s-maxage=86400');
  const [lat, lon] = TOWNS[town];
  try {
    const r = await fetch(
      `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`,
      {
        headers: { 'user-agent': WHO },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!r.ok) throw new Error('MET ' + r.status);
    // Never ask again before MET says new data can exist.
    const wait = Math.ceil((Date.parse(r.headers.get('expires')) - Date.now()) / 1000);
    const keep = Math.min(7200, Math.max(900, wait || 900));
    return send(
      { town, ...read(await r.json()) },
      200,
      `public, max-age=300, s-maxage=${keep}, stale-while-revalidate=3600`,
    );
  } catch {
    return send({ error: 'no weather' }, 503, 'public, s-maxage=60');
  }
}
