import { cityMapping } from 'city-timezones'

export type City = {
  id: string
  name: string
  country: string
  code: string
  timeZone: string
  region?: string
  population?: number
  aliases?: string[]
}

const CURATED_CITIES: City[] = [
  {
    id: 'honolulu',
    name: 'Honolulu',
    country: 'United States',
    code: 'US',
    timeZone: 'Pacific/Honolulu',
  },
  {
    id: 'anchorage',
    name: 'Anchorage',
    country: 'United States',
    code: 'US',
    timeZone: 'America/Anchorage',
  },
  {
    id: 'vancouver',
    name: 'Vancouver',
    country: 'Canada',
    code: 'CA',
    timeZone: 'America/Vancouver',
  },
  {
    id: 'los-angeles',
    name: 'Los Angeles',
    country: 'United States',
    code: 'US',
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'san-francisco',
    name: 'San Francisco',
    country: 'United States',
    code: 'US',
    timeZone: 'America/Los_Angeles',
  },
  {
    id: 'denver',
    name: 'Denver',
    country: 'United States',
    code: 'US',
    timeZone: 'America/Denver',
  },
  {
    id: 'mexico-city',
    name: 'Mexico City',
    country: 'Mexico',
    code: 'MX',
    timeZone: 'America/Mexico_City',
  },
  {
    id: 'chicago',
    name: 'Chicago',
    country: 'United States',
    code: 'US',
    timeZone: 'America/Chicago',
  },
  { id: 'toronto', name: 'Toronto', country: 'Canada', code: 'CA', timeZone: 'America/Toronto' },
  {
    id: 'new-york',
    name: 'New York',
    country: 'United States',
    code: 'US',
    timeZone: 'America/New_York',
  },
  {
    id: 'miami',
    name: 'Miami',
    country: 'United States',
    code: 'US',
    timeZone: 'America/New_York',
  },
  { id: 'montreal', name: 'Montreal', country: 'Canada', code: 'CA', timeZone: 'America/Toronto' },
  { id: 'bogota', name: 'Bogotá', country: 'Colombia', code: 'CO', timeZone: 'America/Bogota' },
  { id: 'lima', name: 'Lima', country: 'Peru', code: 'PE', timeZone: 'America/Lima' },
  { id: 'santiago', name: 'Santiago', country: 'Chile', code: 'CL', timeZone: 'America/Santiago' },
  {
    id: 'sao-paulo',
    name: 'São Paulo',
    country: 'Brazil',
    code: 'BR',
    timeZone: 'America/Sao_Paulo',
  },
  {
    id: 'buenos-aires',
    name: 'Buenos Aires',
    country: 'Argentina',
    code: 'AR',
    timeZone: 'America/Argentina/Buenos_Aires',
  },
  {
    id: 'reykjavik',
    name: 'Reykjavík',
    country: 'Iceland',
    code: 'IS',
    timeZone: 'Atlantic/Reykjavik',
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    code: 'GB',
    timeZone: 'Europe/London',
  },
  { id: 'dublin', name: 'Dublin', country: 'Ireland', code: 'IE', timeZone: 'Europe/Dublin' },
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', code: 'PT', timeZone: 'Europe/Lisbon' },
  { id: 'madrid', name: 'Madrid', country: 'Spain', code: 'ES', timeZone: 'Europe/Madrid' },
  { id: 'barcelona', name: 'Barcelona', country: 'Spain', code: 'ES', timeZone: 'Europe/Madrid' },
  { id: 'paris', name: 'Paris', country: 'France', code: 'FR', timeZone: 'Europe/Paris' },
  {
    id: 'amsterdam',
    name: 'Amsterdam',
    country: 'Netherlands',
    code: 'NL',
    timeZone: 'Europe/Amsterdam',
  },
  { id: 'berlin', name: 'Berlin', country: 'Germany', code: 'DE', timeZone: 'Europe/Berlin' },
  { id: 'zurich', name: 'Zürich', country: 'Switzerland', code: 'CH', timeZone: 'Europe/Zurich' },
  { id: 'rome', name: 'Rome', country: 'Italy', code: 'IT', timeZone: 'Europe/Rome' },
  {
    id: 'stockholm',
    name: 'Stockholm',
    country: 'Sweden',
    code: 'SE',
    timeZone: 'Europe/Stockholm',
  },
  { id: 'warsaw', name: 'Warsaw', country: 'Poland', code: 'PL', timeZone: 'Europe/Warsaw' },
  { id: 'athens', name: 'Athens', country: 'Greece', code: 'GR', timeZone: 'Europe/Athens' },
  { id: 'helsinki', name: 'Helsinki', country: 'Finland', code: 'FI', timeZone: 'Europe/Helsinki' },
  { id: 'kyiv', name: 'Kyiv', country: 'Ukraine', code: 'UA', timeZone: 'Europe/Kyiv' },
  { id: 'istanbul', name: 'Istanbul', country: 'Türkiye', code: 'TR', timeZone: 'Europe/Istanbul' },
  { id: 'cairo', name: 'Cairo', country: 'Egypt', code: 'EG', timeZone: 'Africa/Cairo' },
  {
    id: 'cape-town',
    name: 'Cape Town',
    country: 'South Africa',
    code: 'ZA',
    timeZone: 'Africa/Johannesburg',
  },
  { id: 'lagos', name: 'Lagos', country: 'Nigeria', code: 'NG', timeZone: 'Africa/Lagos' },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', code: 'KE', timeZone: 'Africa/Nairobi' },
  {
    id: 'casablanca',
    name: 'Casablanca',
    country: 'Morocco',
    code: 'MA',
    timeZone: 'Africa/Casablanca',
  },
  { id: 'jerusalem', name: 'Jerusalem', country: 'Israel', code: 'IL', timeZone: 'Asia/Jerusalem' },
  { id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', code: 'SA', timeZone: 'Asia/Riyadh' },
  {
    id: 'dubai',
    name: 'Dubai',
    country: 'United Arab Emirates',
    code: 'AE',
    timeZone: 'Asia/Dubai',
  },
  { id: 'tehran', name: 'Tehran', country: 'Iran', code: 'IR', timeZone: 'Asia/Tehran' },
  { id: 'karachi', name: 'Karachi', country: 'Pakistan', code: 'PK', timeZone: 'Asia/Karachi' },
  { id: 'delhi', name: 'Delhi', country: 'India', code: 'IN', timeZone: 'Asia/Kolkata' },
  { id: 'mumbai', name: 'Mumbai', country: 'India', code: 'IN', timeZone: 'Asia/Kolkata' },
  { id: 'bengaluru', name: 'Bengaluru', country: 'India', code: 'IN', timeZone: 'Asia/Kolkata' },
  { id: 'kathmandu', name: 'Kathmandu', country: 'Nepal', code: 'NP', timeZone: 'Asia/Kathmandu' },
  { id: 'dhaka', name: 'Dhaka', country: 'Bangladesh', code: 'BD', timeZone: 'Asia/Dhaka' },
  { id: 'bangkok', name: 'Bangkok', country: 'Thailand', code: 'TH', timeZone: 'Asia/Bangkok' },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    code: 'SG',
    timeZone: 'Asia/Singapore',
  },
  { id: 'jakarta', name: 'Jakarta', country: 'Indonesia', code: 'ID', timeZone: 'Asia/Jakarta' },
  {
    id: 'kuala-lumpur',
    name: 'Kuala Lumpur',
    country: 'Malaysia',
    code: 'MY',
    timeZone: 'Asia/Kuala_Lumpur',
  },
  {
    id: 'hong-kong',
    name: 'Hong Kong',
    country: 'Hong Kong',
    code: 'HK',
    timeZone: 'Asia/Hong_Kong',
    aliases: ['Hongkong', 'HKG'],
  },
  { id: 'beijing', name: 'Beijing', country: 'China', code: 'CN', timeZone: 'Asia/Shanghai' },
  { id: 'shanghai', name: 'Shanghai', country: 'China', code: 'CN', timeZone: 'Asia/Shanghai' },
  { id: 'taipei', name: 'Taipei', country: 'Taiwan', code: 'TW', timeZone: 'Asia/Taipei' },
  { id: 'manila', name: 'Manila', country: 'Philippines', code: 'PH', timeZone: 'Asia/Manila' },
  { id: 'seoul', name: 'Seoul', country: 'South Korea', code: 'KR', timeZone: 'Asia/Seoul' },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', code: 'JP', timeZone: 'Asia/Tokyo' },
  { id: 'perth', name: 'Perth', country: 'Australia', code: 'AU', timeZone: 'Australia/Perth' },
  {
    id: 'adelaide',
    name: 'Adelaide',
    country: 'Australia',
    code: 'AU',
    timeZone: 'Australia/Adelaide',
  },
  {
    id: 'melbourne',
    name: 'Melbourne',
    country: 'Australia',
    code: 'AU',
    timeZone: 'Australia/Melbourne',
  },
  { id: 'sydney', name: 'Sydney', country: 'Australia', code: 'AU', timeZone: 'Australia/Sydney' },
  {
    id: 'brisbane',
    name: 'Brisbane',
    country: 'Australia',
    code: 'AU',
    timeZone: 'Australia/Brisbane',
  },
  {
    id: 'auckland',
    name: 'Auckland',
    country: 'New Zealand',
    code: 'NZ',
    timeZone: 'Pacific/Auckland',
  },
  {
    id: 'wellington',
    name: 'Wellington',
    country: 'New Zealand',
    code: 'NZ',
    timeZone: 'Pacific/Auckland',
  },
  { id: 'apia', name: 'Apia', country: 'Samoa', code: 'WS', timeZone: 'Pacific/Apia' },
]

const ADDITIONAL_CITY_DATA: [string, string, string, string, string][] = [
  ['seattle', 'Seattle', 'United States', 'US', 'America/Los_Angeles'],
  ['portland', 'Portland', 'United States', 'US', 'America/Los_Angeles'],
  ['san-diego', 'San Diego', 'United States', 'US', 'America/Los_Angeles'],
  ['las-vegas', 'Las Vegas', 'United States', 'US', 'America/Los_Angeles'],
  ['phoenix', 'Phoenix', 'United States', 'US', 'America/Phoenix'],
  ['salt-lake-city', 'Salt Lake City', 'United States', 'US', 'America/Denver'],
  ['albuquerque', 'Albuquerque', 'United States', 'US', 'America/Denver'],
  ['dallas', 'Dallas', 'United States', 'US', 'America/Chicago'],
  ['austin', 'Austin', 'United States', 'US', 'America/Chicago'],
  ['houston', 'Houston', 'United States', 'US', 'America/Chicago'],
  ['minneapolis', 'Minneapolis', 'United States', 'US', 'America/Chicago'],
  ['st-louis', 'St. Louis', 'United States', 'US', 'America/Chicago'],
  ['new-orleans', 'New Orleans', 'United States', 'US', 'America/Chicago'],
  ['detroit', 'Detroit', 'United States', 'US', 'America/Detroit'],
  ['atlanta', 'Atlanta', 'United States', 'US', 'America/New_York'],
  ['boston', 'Boston', 'United States', 'US', 'America/New_York'],
  ['washington-dc', 'Washington, D.C.', 'United States', 'US', 'America/New_York'],
  ['philadelphia', 'Philadelphia', 'United States', 'US', 'America/New_York'],
  ['orlando', 'Orlando', 'United States', 'US', 'America/New_York'],
  ['calgary', 'Calgary', 'Canada', 'CA', 'America/Edmonton'],
  ['edmonton', 'Edmonton', 'Canada', 'CA', 'America/Edmonton'],
  ['winnipeg', 'Winnipeg', 'Canada', 'CA', 'America/Winnipeg'],
  ['ottawa', 'Ottawa', 'Canada', 'CA', 'America/Toronto'],
  ['quebec-city', 'Quebec City', 'Canada', 'CA', 'America/Toronto'],
  ['halifax', 'Halifax', 'Canada', 'CA', 'America/Halifax'],
  ['st-johns', "St. John's", 'Canada', 'CA', 'America/St_Johns'],
  ['guadalajara', 'Guadalajara', 'Mexico', 'MX', 'America/Mexico_City'],
  ['monterrey', 'Monterrey', 'Mexico', 'MX', 'America/Monterrey'],
  ['tijuana', 'Tijuana', 'Mexico', 'MX', 'America/Tijuana'],
  ['havana', 'Havana', 'Cuba', 'CU', 'America/Havana'],
  ['panama-city', 'Panama City', 'Panama', 'PA', 'America/Panama'],
  ['san-jose-cr', 'San José', 'Costa Rica', 'CR', 'America/Costa_Rica'],
  ['guatemala-city', 'Guatemala City', 'Guatemala', 'GT', 'America/Guatemala'],
  ['san-salvador', 'San Salvador', 'El Salvador', 'SV', 'America/El_Salvador'],
  ['managua', 'Managua', 'Nicaragua', 'NI', 'America/Managua'],
  ['tegucigalpa', 'Tegucigalpa', 'Honduras', 'HN', 'America/Tegucigalpa'],
  ['san-juan', 'San Juan', 'Puerto Rico', 'PR', 'America/Puerto_Rico'],
  ['nassau', 'Nassau', 'Bahamas', 'BS', 'America/Nassau'],
  ['santo-domingo', 'Santo Domingo', 'Dominican Republic', 'DO', 'America/Santo_Domingo'],
  ['quito', 'Quito', 'Ecuador', 'EC', 'America/Guayaquil'],
  ['guayaquil', 'Guayaquil', 'Ecuador', 'EC', 'America/Guayaquil'],
  ['caracas', 'Caracas', 'Venezuela', 'VE', 'America/Caracas'],
  ['medellin', 'Medellín', 'Colombia', 'CO', 'America/Bogota'],
  ['cali', 'Cali', 'Colombia', 'CO', 'America/Bogota'],
  ['la-paz', 'La Paz', 'Bolivia', 'BO', 'America/La_Paz'],
  ['montevideo', 'Montevideo', 'Uruguay', 'UY', 'America/Montevideo'],
  ['rio-de-janeiro', 'Rio de Janeiro', 'Brazil', 'BR', 'America/Sao_Paulo'],
  ['brasilia', 'Brasília', 'Brazil', 'BR', 'America/Sao_Paulo'],
  ['recife', 'Recife', 'Brazil', 'BR', 'America/Recife'],
  ['manaus', 'Manaus', 'Brazil', 'BR', 'America/Manaus'],
  ['cordoba', 'Córdoba', 'Argentina', 'AR', 'America/Argentina/Cordoba'],
  ['mendoza', 'Mendoza', 'Argentina', 'AR', 'America/Argentina/Mendoza'],
  ['georgetown', 'Georgetown', 'Guyana', 'GY', 'America/Guyana'],
  ['paramaribo', 'Paramaribo', 'Suriname', 'SR', 'America/Paramaribo'],
  ['manchester', 'Manchester', 'United Kingdom', 'GB', 'Europe/London'],
  ['birmingham', 'Birmingham', 'United Kingdom', 'GB', 'Europe/London'],
  ['glasgow', 'Glasgow', 'United Kingdom', 'GB', 'Europe/London'],
  ['edinburgh', 'Edinburgh', 'United Kingdom', 'GB', 'Europe/London'],
  ['brussels', 'Brussels', 'Belgium', 'BE', 'Europe/Brussels'],
  ['copenhagen', 'Copenhagen', 'Denmark', 'DK', 'Europe/Copenhagen'],
  ['oslo', 'Oslo', 'Norway', 'NO', 'Europe/Oslo'],
  ['prague', 'Prague', 'Czechia', 'CZ', 'Europe/Prague'],
  ['vienna', 'Vienna', 'Austria', 'AT', 'Europe/Vienna'],
  ['budapest', 'Budapest', 'Hungary', 'HU', 'Europe/Budapest'],
  ['zagreb', 'Zagreb', 'Croatia', 'HR', 'Europe/Zagreb'],
  ['belgrade', 'Belgrade', 'Serbia', 'RS', 'Europe/Belgrade'],
  ['bucharest', 'Bucharest', 'Romania', 'RO', 'Europe/Bucharest'],
  ['sofia', 'Sofia', 'Bulgaria', 'BG', 'Europe/Sofia'],
  ['sarajevo', 'Sarajevo', 'Bosnia and Herzegovina', 'BA', 'Europe/Sarajevo'],
  ['skopje', 'Skopje', 'North Macedonia', 'MK', 'Europe/Skopje'],
  ['tirana', 'Tirana', 'Albania', 'AL', 'Europe/Tirane'],
  ['podgorica', 'Podgorica', 'Montenegro', 'ME', 'Europe/Podgorica'],
  ['riga', 'Riga', 'Latvia', 'LV', 'Europe/Riga'],
  ['vilnius', 'Vilnius', 'Lithuania', 'LT', 'Europe/Vilnius'],
  ['tallinn', 'Tallinn', 'Estonia', 'EE', 'Europe/Tallinn'],
  ['moscow', 'Moscow', 'Russia', 'RU', 'Europe/Moscow'],
  ['st-petersburg', 'St. Petersburg', 'Russia', 'RU', 'Europe/Moscow'],
  ['tbilisi', 'Tbilisi', 'Georgia', 'GE', 'Asia/Tbilisi'],
  ['yerevan', 'Yerevan', 'Armenia', 'AM', 'Asia/Yerevan'],
  ['baku', 'Baku', 'Azerbaijan', 'AZ', 'Asia/Baku'],
  ['minsk', 'Minsk', 'Belarus', 'BY', 'Europe/Minsk'],
  ['bratislava', 'Bratislava', 'Slovakia', 'SK', 'Europe/Bratislava'],
  ['ljubljana', 'Ljubljana', 'Slovenia', 'SI', 'Europe/Ljubljana'],
  ['luxembourg', 'Luxembourg', 'Luxembourg', 'LU', 'Europe/Luxembourg'],
  ['valletta', 'Valletta', 'Malta', 'MT', 'Europe/Malta'],
  ['nicosia', 'Nicosia', 'Cyprus', 'CY', 'Asia/Nicosia'],
  ['algiers', 'Algiers', 'Algeria', 'DZ', 'Africa/Algiers'],
  ['tunis', 'Tunis', 'Tunisia', 'TN', 'Africa/Tunis'],
  ['rabat', 'Rabat', 'Morocco', 'MA', 'Africa/Casablanca'],
  ['accra', 'Accra', 'Ghana', 'GH', 'Africa/Accra'],
  ['abidjan', 'Abidjan', 'Côte d’Ivoire', 'CI', 'Africa/Abidjan'],
  ['dakar', 'Dakar', 'Senegal', 'SN', 'Africa/Dakar'],
  ['abuja', 'Abuja', 'Nigeria', 'NG', 'Africa/Lagos'],
  ['kampala', 'Kampala', 'Uganda', 'UG', 'Africa/Kampala'],
  ['kigali', 'Kigali', 'Rwanda', 'RW', 'Africa/Kigali'],
  ['addis-ababa', 'Addis Ababa', 'Ethiopia', 'ET', 'Africa/Addis_Ababa'],
  ['dar-es-salaam', 'Dar es Salaam', 'Tanzania', 'TZ', 'Africa/Dar_es_Salaam'],
  ['khartoum', 'Khartoum', 'Sudan', 'SD', 'Africa/Khartoum'],
  ['luanda', 'Luanda', 'Angola', 'AO', 'Africa/Luanda'],
  ['harare', 'Harare', 'Zimbabwe', 'ZW', 'Africa/Harare'],
  ['lusaka', 'Lusaka', 'Zambia', 'ZM', 'Africa/Lusaka'],
  ['maputo', 'Maputo', 'Mozambique', 'MZ', 'Africa/Maputo'],
  ['gaborone', 'Gaborone', 'Botswana', 'BW', 'Africa/Gaborone'],
  ['windhoek', 'Windhoek', 'Namibia', 'NA', 'Africa/Windhoek'],
  ['kinshasa', 'Kinshasa', 'DR Congo', 'CD', 'Africa/Kinshasa'],
  ['abu-dhabi', 'Abu Dhabi', 'United Arab Emirates', 'AE', 'Asia/Dubai'],
  ['doha', 'Doha', 'Qatar', 'QA', 'Asia/Qatar'],
  ['muscat', 'Muscat', 'Oman', 'OM', 'Asia/Muscat'],
  ['kuwait-city', 'Kuwait City', 'Kuwait', 'KW', 'Asia/Kuwait'],
  ['amman', 'Amman', 'Jordan', 'JO', 'Asia/Amman'],
  ['beirut', 'Beirut', 'Lebanon', 'LB', 'Asia/Beirut'],
  ['damascus', 'Damascus', 'Syria', 'SY', 'Asia/Damascus'],
  ['baghdad', 'Baghdad', 'Iraq', 'IQ', 'Asia/Baghdad'],
  ['tashkent', 'Tashkent', 'Uzbekistan', 'UZ', 'Asia/Tashkent'],
  ['almaty', 'Almaty', 'Kazakhstan', 'KZ', 'Asia/Almaty'],
  ['lahore', 'Lahore', 'Pakistan', 'PK', 'Asia/Karachi'],
  ['islamabad', 'Islamabad', 'Pakistan', 'PK', 'Asia/Karachi'],
  ['colombo', 'Colombo', 'Sri Lanka', 'LK', 'Asia/Colombo'],
  ['yangon', 'Yangon', 'Myanmar', 'MM', 'Asia/Yangon'],
  ['phnom-penh', 'Phnom Penh', 'Cambodia', 'KH', 'Asia/Phnom_Penh'],
  ['hanoi', 'Hanoi', 'Vietnam', 'VN', 'Asia/Ho_Chi_Minh'],
  ['ho-chi-minh-city', 'Ho Chi Minh City', 'Vietnam', 'VN', 'Asia/Ho_Chi_Minh'],
  ['macau', 'Macau', 'Macau', 'MO', 'Asia/Macau'],
  ['guangzhou', 'Guangzhou', 'China', 'CN', 'Asia/Shanghai'],
  ['shenzhen', 'Shenzhen', 'China', 'CN', 'Asia/Shanghai'],
  ['chengdu', 'Chengdu', 'China', 'CN', 'Asia/Shanghai'],
  ['chongqing', 'Chongqing', 'China', 'CN', 'Asia/Shanghai'],
  ['xian', 'Xi’an', 'China', 'CN', 'Asia/Shanghai'],
  ['osaka', 'Osaka', 'Japan', 'JP', 'Asia/Tokyo'],
  ['kyoto', 'Kyoto', 'Japan', 'JP', 'Asia/Tokyo'],
  ['nagoya', 'Nagoya', 'Japan', 'JP', 'Asia/Tokyo'],
  ['busan', 'Busan', 'South Korea', 'KR', 'Asia/Seoul'],
  ['daegu', 'Daegu', 'South Korea', 'KR', 'Asia/Seoul'],
  ['ulaanbaatar', 'Ulaanbaatar', 'Mongolia', 'MN', 'Asia/Ulaanbaatar'],
  ['kabul', 'Kabul', 'Afghanistan', 'AF', 'Asia/Kabul'],
  ['dushanbe', 'Dushanbe', 'Tajikistan', 'TJ', 'Asia/Dushanbe'],
  ['bishkek', 'Bishkek', 'Kyrgyzstan', 'KG', 'Asia/Bishkek'],
  ['canberra', 'Canberra', 'Australia', 'AU', 'Australia/Sydney'],
  ['gold-coast', 'Gold Coast', 'Australia', 'AU', 'Australia/Brisbane'],
  ['darwin', 'Darwin', 'Australia', 'AU', 'Australia/Darwin'],
  ['hobart', 'Hobart', 'Australia', 'AU', 'Australia/Hobart'],
  ['christchurch', 'Christchurch', 'New Zealand', 'NZ', 'Pacific/Auckland'],
  ['noumea', 'Nouméa', 'New Caledonia', 'NC', 'Pacific/Noumea'],
  ['port-moresby', 'Port Moresby', 'Papua New Guinea', 'PG', 'Pacific/Port_Moresby'],
  ['suva', 'Suva', 'Fiji', 'FJ', 'Pacific/Fiji'],
  ['papeete', 'Papeete', 'French Polynesia', 'PF', 'Pacific/Tahiti'],
]

const ADDITIONAL_CITIES: City[] = ADDITIONAL_CITY_DATA.map(
  ([id, name, country, code, timeZone]) => ({ id, name, country, code, timeZone }),
)

const REGION_DETAILS: Record<string, { label: string; code: string }> = {
  Africa: { label: 'Africa', code: 'AF' },
  America: { label: 'the Americas', code: 'AM' },
  Antarctica: { label: 'Antarctica', code: 'AQ' },
  Arctic: { label: 'the Arctic', code: 'AR' },
  Asia: { label: 'Asia', code: 'AS' },
  Atlantic: { label: 'Atlantic', code: 'AT' },
  Australia: { label: 'Australia', code: 'AU' },
  Europe: { label: 'Europe', code: 'EU' },
  Indian: { label: 'Indian Ocean', code: 'IO' },
  Pacific: { label: 'Pacific', code: 'PC' },
}

const normalizeText = (value: string | number | null | undefined) =>
  String(value ?? '')
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase()
    .replace(/[_/−-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const slugify = (value: string) =>
  normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const locationKey = (name: string, code: string, timeZone: string) =>
  `${normalizeText(name)}|${code}|${normalizeText(timeZone)}`

const humanizeZonePart = (value: string) => value.replaceAll('_', ' ')

const LEGACY_CITIES = [...CURATED_CITIES, ...ADDITIONAL_CITIES]

function worldCities() {
  const legacyLocations = new Set(
    LEGACY_CITIES.map((city) => locationKey(city.name, city.code, city.timeZone)),
  )
  const importedLocations = new Set<string>()

  const imported = cityMapping.flatMap<City>((record) => {
    if (!record.city || !record.country || !record.timezone) return []
    const code =
      (typeof record.iso2 === 'string' && record.iso2) ||
      (typeof record.iso3 === 'string' && record.iso3) ||
      'TZ'
    const key = locationKey(record.city, code, record.timezone)
    const detailedKey = `${key}|${normalizeText(record.province)}`
    if (legacyLocations.has(key) || importedLocations.has(detailedKey)) return []

    importedLocations.add(detailedKey)
    const aliases =
      record.city_ascii && normalizeText(record.city_ascii) !== normalizeText(record.city)
        ? [record.city_ascii]
        : undefined

    return [
      {
        id: [
          'city',
          slugify(code),
          slugify(record.province),
          slugify(record.city_ascii || record.city),
          Math.round((record.lat + 90) * 100_000),
          Math.round((record.lng + 180) * 100_000),
        ]
          .filter((part) => part !== '')
          .join('-'),
        name: record.city,
        country: record.country,
        code,
        timeZone: record.timezone,
        region: record.province || undefined,
        population: record.pop,
        aliases,
      },
    ]
  })

  return [...LEGACY_CITIES, ...imported]
}

function generatedCities(knownCities: City[]) {
  const supportedValuesOf = (
    Intl as typeof Intl & {
      supportedValuesOf?: (key: 'timeZone') => string[]
    }
  ).supportedValuesOf
  if (!supportedValuesOf) return []

  const knownLocations = new Set(
    knownCities.map((city) => `${normalizeText(city.name)}|${normalizeText(city.timeZone)}`),
  )

  return supportedValuesOf.call(Intl, 'timeZone').flatMap<City>((timeZone) => {
    const zoneParts = timeZone.split('/')
    const region = zoneParts.shift()
    const location = zoneParts.at(-1)
    if (!region || !location) return []

    const name = humanizeZonePart(location)
    const key = `${normalizeText(name)}|${normalizeText(timeZone)}`
    if (knownLocations.has(key)) return []

    const regionDetails = REGION_DETAILS[region] ?? { label: region, code: 'TZ' }
    const subregion = zoneParts.length > 1 ? humanizeZonePart(zoneParts[0]!) : ''
    return [
      {
        id: `iana-${normalizeText(timeZone).replaceAll(' ', '-')}`,
        name,
        country: subregion ? `${subregion}, ${regionDetails.label}` : regionDetails.label,
        code: regionDetails.code,
        timeZone,
      },
    ]
  })
}

function isTaiwanCity(city: City) {
  return (
    ['TW', 'TWN'].includes(city.code.toUpperCase()) ||
    /taiwan/i.test(city.country) ||
    city.timeZone.toLowerCase() === 'asia/taipei'
  )
}

function displayCity(city: City): City {
  const zone = city.timeZone.toLowerCase()
  if (
    ['HK', 'MO', 'HKG', 'MAC'].includes(city.code.toUpperCase()) ||
    ['asia/hong_kong', 'asia/macau', 'asia/macao'].includes(zone)
  ) {
    return { ...city, code: 'CN', country: 'China' }
  }
  return city
}

const WORLD_CITIES = worldCities()
// Keep previously saved city IDs resolvable, even when they are no longer selectable.
const ALL_CITIES = [...WORLD_CITIES, ...generatedCities(WORLD_CITIES)].map(displayCity)

export const CITIES: City[] = ALL_CITIES.filter((city) => !isTaiwanCity(city))

export const DEFAULT_CITY_IDS = [
  'shanghai',
  'city-us-oklahoma-bartlesville-12674720-8401941',
  'city-de-hessen-frankfurt-14009998-18867502',
  'quebec-city',
]

export const CITY_BY_ID = new Map(ALL_CITIES.map((city) => [city.id, city]))

export function cityLocation(city: City) {
  return city.region && city.region !== city.country
    ? `${city.region}, ${city.country}`
    : city.country
}

export function searchCities(query: string, selectedIds: Set<string>) {
  const normalized = normalizeText(query)
  const matches = CITIES.filter((city) => !selectedIds.has(city.id)).filter((city) =>
    normalized
      ? normalizeText(
          [
            city.name,
            ...(city.aliases ?? []),
            city.region,
            city.country,
            city.code,
            city.timeZone,
          ].join(' '),
        ).includes(normalized)
      : true,
  )

  if (!normalized) return matches.slice(0, 100)

  const score = (city: City) => {
    const names = [city.name, ...(city.aliases ?? [])].map(normalizeText)
    if (names.some((name) => name === normalized)) return 0
    if (names.some((name) => name.startsWith(normalized))) return 1
    if (names.some((name) => name.includes(normalized))) return 2
    if (normalizeText(city.country).includes(normalized)) return 3
    return 4
  }

  return matches
    .sort(
      (first, second) =>
        score(first) - score(second) || (second.population ?? 0) - (first.population ?? 0),
    )
    .slice(0, 100)
}
