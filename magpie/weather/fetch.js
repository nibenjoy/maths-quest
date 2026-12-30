// Writes forecast.json: today and the next two days for places all over Australia.
// Run each morning with the news: node magpie/weather/fetch.js. Weather data by Open-Meteo.com (CC BY 4.0), free for non-commercial use.
// The app never sends a reader's place anywhere: every device receives the whole list and picks its own place.
const fs = require('fs'), path = require('path');
const PLACES = `
Australian Capital Territory|Canberra,-35.28,149.13
New South Wales|Albury,-36.08,146.92;Armidale,-30.51,151.67;Bathurst,-33.42,149.58;Broken Hill,-31.95,141.46;Coffs Harbour,-30.30,153.11;Dubbo,-32.24,148.60;Gosford,-33.42,151.34;Newcastle,-32.93,151.78;Nowra,-34.88,150.60;Port Macquarie,-31.43,152.91;Sydney,-33.87,151.21;Tamworth,-31.09,150.93;Wagga Wagga,-35.11,147.37;Western Sydney,-33.81,150.99;Wollongong,-34.42,150.89
Northern Territory|Alice Springs,-23.70,133.88;Darwin,-12.46,130.84;Katherine,-14.47,132.26;Tennant Creek,-19.65,134.19
Queensland|Brisbane,-27.47,153.03;Bundaberg,-24.87,152.35;Cairns,-16.92,145.77;Gold Coast,-28.00,153.43;Hervey Bay,-25.29,152.87;Longreach,-23.44,144.25;Mackay,-21.14,149.19;Mount Isa,-20.73,139.49;Rockhampton,-23.38,150.51;Sunshine Coast,-26.65,153.07;Toowoomba,-27.56,151.95;Townsville,-19.26,146.82
South Australia|Adelaide,-34.93,138.60;Coober Pedy,-29.01,134.75;Mount Gambier,-37.83,140.78;Port Augusta,-32.49,137.77;Port Lincoln,-34.73,135.86;Whyalla,-33.03,137.56
Tasmania|Burnie,-41.05,145.91;Devonport,-41.18,146.35;Hobart,-42.88,147.33;Launceston,-41.44,147.14
Victoria|Ballarat,-37.56,143.85;Bendigo,-36.76,144.28;Geelong,-38.15,144.36;Horsham,-36.71,142.20;Melbourne,-37.81,144.96;Mildura,-34.18,142.16;Sale,-38.10,147.07;Shepparton,-36.38,145.40;Warrnambool,-38.38,142.48
Western Australia|Albany,-35.02,117.88;Broome,-17.96,122.24;Bunbury,-33.33,115.64;Esperance,-33.86,121.89;Geraldton,-28.77,114.61;Kalgoorlie,-30.75,121.47;Karratha,-20.74,116.85;Perth,-31.95,115.86
`.trim().split('\n').flatMap(l => { const [state, list] = l.split('|'); return list.split(';').map(p => { const [name, lat, lon] = p.split(','); return { name, state, lat, lon }; }); });
const DAILY = ['weather_code', 'temperature_2m_min', 'temperature_2m_max', 'precipitation_probability_max', 'precipitation_sum', 'wind_speed_10m_max', 'wind_gusts_10m_max', 'uv_index_max'];

function shape(list) {
  if (!Array.isArray(list) || list.length !== PLACES.length) throw new Error('unexpected answer');
  return { made: new Date().toISOString(), places: PLACES.map((p, i) => {
    const { daily: d, hourly: h } = list[i], n = v => { if (typeof v !== 'number' || !isFinite(v)) throw new Error(`${p.name}: a number is missing`); return Math.round(v); };
    return { name: p.name, state: p.state, days: d.time.map((date, j) => {
      const at = t => { const k = h.time.indexOf(`${date}T${t}`); return [n(h.temperature_2m[k]), n(h.precipitation_probability[k])]; };
      const [code, lo, hi, rain, mm, wind, gust, uv] = DAILY.map(k => n(d[k][j]));
      if (lo < -25 || hi > 55 || lo > hi) throw new Error(`${p.name}: temperatures look wrong`);
      return { date, code, lo, hi, rain, mm, wind, gust, uv, parts: [at('09:00'), at('15:00'), at('19:00')] };
    }) };
  }) };
}

async function main() {
  const q = new URLSearchParams({ latitude: PLACES.map(p => p.lat).join(), longitude: PLACES.map(p => p.lon).join(), daily: DAILY.join(), hourly: 'temperature_2m,precipitation_probability', timezone: 'auto', forecast_days: '3' });
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
      fs.writeFileSync(path.join(__dirname, 'forecast.json'), JSON.stringify(shape(await r.json())).replace(/\{"name"/g, '\n$&') + '\n');
      return console.log(`${PLACES.length} places written`);
    } catch (e) { if (i === 3) throw e; console.log(e.message); await new Promise(f => setTimeout(f, 20000)); }
  }
}
module.exports = { PLACES, DAILY, shape };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
