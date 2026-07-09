// EXAM JS

"use strict";

// CONSTANTS

const ENDPOINTS = {
  NAGER: "https://date.nager.at/api/v3",
  COUNTRIES: "https://countries.dev",
  WEATHER: "https://api.open-meteo.com/v1/forecast",
  FX: "https://open.er-api.com/v6/latest",
  SUN: "https://api.sunrise-sunset.org/json",
};

const STORAGE_KEY = "wanderlust_plans_v1";
const DAY_NAMES = [

  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// In-memory API cache (cleared on page refresh - lightweight)
const API_CACHE = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// CURRENCY META
// Curated list of common travel currencies: code -> { name, flag (ISO2 for flagcdn) }
const CURRENCY_META = {
  USD: { name: "US Dollar", flag: "us" },
  EUR: { name: "Euro", flag: "eu" },
  GBP: { name: "British Pound", flag: "gb" },
  JPY: { name: "Japanese Yen", flag: "jp" },
  CNY: { name: "Chinese Yuan", flag: "cn" },
  AUD: { name: "Australian Dollar", flag: "au" },
  CAD: { name: "Canadian Dollar", flag: "ca" },
  CHF: { name: "Swiss Franc", flag: "ch" },
  HKD: { name: "Hong Kong Dollar", flag: "hk" },
  SGD: { name: "Singapore Dollar", flag: "sg" },
  INR: { name: "Indian Rupee", flag: "in" },
  EGP: { name: "Egyptian Pound", flag: "eg" },
  AED: { name: "UAE Dirham", flag: "ae" },
  SAR: { name: "Saudi Riyal", flag: "sa" },
  QAR: { name: "Qatari Riyal", flag: "qa" },
  KWD: { name: "Kuwaiti Dinar", flag: "kw" },
  BHD: { name: "Bahraini Dinar", flag: "bh" },
  OMR: { name: "Omani Rial", flag: "om" },
  JOD: { name: "Jordanian Dinar", flag: "jo" },
  TRY: { name: "Turkish Lira", flag: "tr" },
  ILS: { name: "Israeli Shekel", flag: "il" },
  RUB: { name: "Russian Ruble", flag: "ru" },
  ZAR: { name: "South African Rand", flag: "za" },
  NGN: { name: "Nigerian Naira", flag: "ng" },
  KES: { name: "Kenyan Shilling", flag: "ke" },
  MAD: { name: "Moroccan Dirham", flag: "ma" },
  DZD: { name: "Algerian Dinar", flag: "dz" },
  TND: { name: "Tunisian Dinar", flag: "tn" },
  LYD: { name: "Libyan Dinar", flag: "ly" },
  BRL: { name: "Brazilian Real", flag: "br" },
  MXN: { name: "Mexican Peso", flag: "mx" },
  ARS: { name: "Argentine Peso", flag: "ar" },
  KRW: { name: "South Korean Won", flag: "kr" },
  THB: { name: "Thai Baht", flag: "th" },
  MYR: { name: "Malaysian Ringgit", flag: "my" },
  IDR: { name: "Indonesian Rupiah", flag: "id" },
  PHP: { name: "Philippine Peso", flag: "ph" },
  VND: { name: "Vietnamese Dong", flag: "vn" },
  PKR: { name: "Pakistani Rupee", flag: "pk" },
  BDT: { name: "Bangladeshi Taka", flag: "bd" },
  NZD: { name: "New Zealand Dollar", flag: "nz" },
  SEK: { name: "Swedish Krona", flag: "se" },
  NOK: { name: "Norwegian Krone", flag: "no" },
  DKK: { name: "Danish Krone", flag: "dk" },
  PLN: { name: "Polish Zloty", flag: "pl" },
  CZK: { name: "Czech Koruna", flag: "cz" },
  HUF: { name: "Hungarian Forint", flag: "hu" },
  RON: { name: "Romanian Leu", flag: "ro" },
  UAH: { name: "Ukrainian Hryvnia", flag: "ua" },
  GEL: { name: "Georgian Lari", flag: "ge" },
  LBP: { name: "Lebanese Pound", flag: "lb" },
  IQD: { name: "Iraqi Dinar", flag: "iq" },
  SDG: { name: "Sudanese Pound", flag: "sd" },
  ETB: { name: "Ethiopian Birr", flag: "et" },
  GHS: { name: "Ghanaian Cedi", flag: "gh" },
};
// Default "Quick Convert" currency codes shown on the Currency page
const POPULAR_CURRENCY_CODES = [
  "EUR",
  "GBP",
  "EGP",
  "AED",
  "SAR",
  "JPY",
  "CAD",
  "INR",
];

// WEEKEND MAP
// Countries whose official weekend is Friday-Saturday (JS getDay(): Fri=5, Sat=6)
const FRI_SAT_WEEKEND_COUNTRIES = new Set([
  "EG",
  "SA",
  "AE",
  "QA",
  "KW",
  "BH",
  "OM",
  "JO",
  "DZ",
  "LY",
  "SD",
  "YE",
  "IQ",
  "SY",
  "PS",
]);
// Special single-day-weekend / other-pattern countries
const SPECIAL_WEEKENDS = {
  IL: [5, 6], // Israel: Friday-Saturday
  IR: [5], // Iran: Friday only
  AF: [5], // Afghanistan: Friday only
  NP: [6], // Nepal: Saturday only
  BN: [5, 0], // Brunei: Friday & Sunday
};

function getWeekendDays(countryCode) {
  if (SPECIAL_WEEKENDS[countryCode]) return SPECIAL_WEEKENDS[countryCode];
  if (FRI_SAT_WEEKEND_COUNTRIES.has(countryCode)) return [5, 6];
  return [0, 6]; // Default: Sunday & Saturday
}

// WEATHER CODE MAP (WMO)
function mapWeatherCode(code) {
  const map = {
    0: { text: "Clear sky", icon: "fa-sun", theme: "sunny" },
    1: { text: "Mainly clear", icon: "fa-sun", theme: "sunny" },
    2: { text: "Partly cloudy", icon: "fa-cloud-sun", theme: "cloudy" },
    3: { text: "Overcast", icon: "fa-cloud", theme: "cloudy" },
    45: { text: "Fog", icon: "fa-smog", theme: "foggy" },
    48: { text: "Depositing rime fog", icon: "fa-smog", theme: "foggy" },
    51: { text: "Light drizzle", icon: "fa-cloud-rain", theme: "rainy" },
    53: { text: "Moderate drizzle", icon: "fa-cloud-rain", theme: "rainy" },
    55: { text: "Dense drizzle", icon: "fa-cloud-rain", theme: "rainy" },
    56: { text: "Freezing drizzle", icon: "fa-cloud-rain", theme: "rainy" },
    57: { text: "Freezing drizzle", icon: "fa-cloud-rain", theme: "rainy" },
    61: { text: "Slight rain", icon: "fa-cloud-rain", theme: "rainy" },
    63: {
      text: "Moderate rain",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    65: { text: "Heavy rain", icon: "fa-cloud-showers-heavy", theme: "rainy" },
    66: {
      text: "Freezing rain",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    67: {
      text: "Freezing rain",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    71: { text: "Slight snow", icon: "fa-snowflake", theme: "snowy" },
    73: { text: "Moderate snow", icon: "fa-snowflake", theme: "snowy" },
    75: { text: "Heavy snow", icon: "fa-snowflake", theme: "snowy" },
    77: { text: "Snow grains", icon: "fa-snowflake", theme: "snowy" },
    80: {
      text: "Slight rain showers",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    81: {
      text: "Moderate rain showers",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    82: {
      text: "Violent rain showers",
      icon: "fa-cloud-showers-heavy",
      theme: "rainy",
    },
    85: { text: "Slight snow showers", icon: "fa-snowflake", theme: "snowy" },
    86: { text: "Heavy snow showers", icon: "fa-snowflake", theme: "snowy" },
    95: { text: "Thunderstorm", icon: "fa-cloud-bolt", theme: "stormy" },
    96: {
      text: "Thunderstorm with hail",
      icon: "fa-cloud-bolt",
      theme: "stormy",
    },
    99: {
      text: "Thunderstorm with heavy hail",
      icon: "fa-cloud-bolt",
      theme: "stormy",
    },
  };
  return map[code] || { text: "Unknown", icon: "fa-cloud", theme: "default" };
}

// Turns a timezone string like "UTC+02:00" into a number of seconds.
// Example: "UTC+02:00" becomes 7200 (2 hours * 3600 seconds).
function parseUtcOffsetString(tzStr) {
  if (!tzStr) return 0;

  // Split the string into its +/-, hours and minutes parts.
  const match = /^UTC([+-])(\d{2}):(\d{2})$/.exec(String(tzStr).trim());
  if (!match) return 0;

  const isNegative = match[1] === "-";
  const hours = parseInt(match[2], 10);
  const minutes = parseInt(match[3], 10);
  const totalSeconds = hours * 3600 + minutes * 60;

  return isNegative ? -totalSeconds : totalSeconds;
}

// Given a UTC offset in seconds, returns today's calendar date (YYYY-MM-DD) at that location
function destLocalDateStr(offsetSeconds) {
  const d = new Date(Date.now() + (offsetSeconds || 0) * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function uvLevel(uv) {
  if (uv >= 11) return { label: "Extreme", cls: "extreme" };
  if (uv >= 8) return { label: "Very High", cls: "very-high" };
  if (uv >= 6) return { label: "High", cls: "high" };
  if (uv >= 3) return { label: "Moderate", cls: "moderate" };
  return { label: "Low", cls: "low" };
}

// MOCK EVENTS
// This creates a "random" number generator that always gives the same
// sequence of numbers for the same input text (the "seed").
// That's why the same country + city always shows the same fake events.
// (The math inside just scrambles the seed text into numbers - the exact
// formula isn't important, only that it's always the same for the same seed.)
function seededRng(seedStr) {
  let seed = 1779033703 ^ seedStr.length;
  for (let i = 0; i < seedStr.length; i++) {
    seed = Math.imul(seed ^ seedStr.charCodeAt(i), 3432918353);
    seed = (seed << 13) | (seed >>> 19);
  }

  // This is the function you actually call to get the next "random" number.
  return function nextRandomNumber() {
    seed = Math.imul(seed ^ (seed >>> 16), 2246822507);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
    seed = (seed ^= seed >>> 16) >>> 0;
    return seed / 4294967296; // turn it into a number between 0 and 1
  };
}

const EVENT_CATEGORIES = [
  {
    name: "Music",
    icon: "fa-music",
    image:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop",
    titles: [
      "{city} Jazz Night",
      "Live Concert in {city}",
      "{city} Music Festival",
    ],
    venues: ["{city} Opera House", "{city} Concert Hall", "{city} Arena"],
  },
  {
    name: "Sports",
    icon: "fa-futbol",
    image:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&h=200&fit=crop",
    titles: [
      "Football Match in {city}",
      "{city} Marathon",
      "Basketball Championship",
    ],
    venues: [
      "{city} National Stadium",
      "{city} Sports Complex",
      "{city} Arena",
    ],
  },
  {
    name: "Arts",
    icon: "fa-masks-theater",
    image:
      "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=400&h=200&fit=crop",
    titles: [
      "Theatre Play in {city}",
      "Art Exhibition in {city}",
      "{city} Film Festival",
    ],
    venues: ["{city} Cultural Center", "{city} Theatre", "{city} Gallery"],
  },
  {
    name: "Food & Drink",
    icon: "fa-utensils",
    image:
      "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=400&h=200&fit=crop",
    titles: [
      "{city} Food Festival",
      "Street Food Market",
      "Wine & Dine Evening",
    ],
    venues: [
      "{city} Waterfront",
      "{city} Market Square",
      "{city} Convention Center",
    ],
  },
];

// HELPER FUNCTIONS
// Small helpers used all over the app.

// Shortcuts for document.querySelector / querySelectorAll.
function find(selector, context = document) {
  return context ? context.querySelector(selector) : null;
}

function findAll(selector, context = document) {
  return context ? Array.from(context.querySelectorAll(selector)) : [];
}

// Turns text into "safe" HTML so nothing typed by a user can break the page
// (this is done by letting the browser escape it for us).
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

// Splits a date string ("2026-07-07") into separate day/month/weekday/year parts.
function formatDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return {
    day: date.getDate(),
    month: MONTH_SHORT[date.getMonth()],
    weekday: DAY_NAMES[date.getDay()],
    year: date.getFullYear(),
  };
}

// Adds a number of days to a date string and returns the new date string.
function addDays(dateStr, daysToAdd) {
  const date = new Date(dateStr + "T00:00:00");
  date.setDate(date.getDate() + daysToAdd);
  return date.toISOString().slice(0, 10);
}

// Turns "2026-07-07" into something readable like "Tuesday, July 7, 2026".
function niceLongDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Waits until the user stops typing/clicking for a bit before running fn.
// Used so we don't send an API request on every single keystroke.
function debounce(fn, delay = 300) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// TOAST

class ToastManager {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
  }

  show(message, type = "info", duration = 3200) {
    if (!this.container) return;
    const icons = {
      success: "fa-circle-check",
      error: "fa-circle-exclamation",
      info: "fa-circle-info",
    };
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info}"></i>
      <span>${escapeHtml(message)}</span>
      <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
    `;
    this.container.appendChild(toast);
    const remove = () => toast.remove();
    toast.querySelector(".toast-close").addEventListener("click", remove);
    setTimeout(remove, duration);
  }
}

// PLANS STORE

class PlansStore {
  constructor(key) {
    this.key = key;
  }

  getAll() {
    try {
      const raw = localStorage.getItem(this.key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  save(list) {
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  has(id) {
    return this.getAll().some((p) => p.id === id);
  }

  toggle(item) {
    const list = this.getAll();
    const idx = list.findIndex((p) => p.id === item.id);
    if (idx > -1) {
      list.splice(idx, 1);
      this.save(list);
      return false;
    }
    list.unshift({ ...item, savedAt: Date.now() });
    this.save(list);
    return true;
  }

  remove(id) {
    this.save(this.getAll().filter((p) => p.id !== id));
  }

  clear() {
    this.save([]);
  }
}

// API SERVICE
// Handles every network request the app makes (countries, holidays, weather, etc).

class ApiService {
  // Tries to fetch a URL. If it fails, it waits a bit and tries again
  // (up to maxRetries times), waiting a little longer each time.
  async fetchWithRetry(url, options = {}, maxRetries = 2) {
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // Give up automatically if the request takes longer than 6 seconds.
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const response = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response;
      } catch (err) {
        lastError = err;
        if (attempt < maxRetries) {
          // Wait longer after each failed attempt (500ms, then 1000ms).
          const waitTime = Math.pow(2, attempt) * 500;
          await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
      }
    }

    throw lastError;
  }

  // Fetches JSON from a URL, but reuses a recent result instead of
  // asking the network again if we already have one saved (the cache).
  async json(url, useCache = true) {
    const cacheKey = url;

    if (useCache && API_CACHE.has(cacheKey)) {
      const cached = API_CACHE.get(cacheKey);
      const isStillFresh = Date.now() - cached.time < CACHE_TTL;
      if (isStillFresh) return cached.data;
      API_CACHE.delete(cacheKey);
    }

    const res = await this.fetchWithRetry(url);
    const data = await res.json();

    // Store in cache
    if (useCache) {
      API_CACHE.set(cacheKey, { data, time: Date.now() });
    }

    return data;
  }

  getAvailableCountries() {
    return this.json(`${ENDPOINTS.NAGER}/AvailableCountries`);
  }

  getCountryDetails(code) {
    return this.json(`${ENDPOINTS.COUNTRIES}/alpha/${code}`).then((raw) =>
      this.normalizeCountry(raw),
    );
  }

  normalizeCountry(raw) {
    const currencies = {};
    (raw.currencies || []).forEach((c) => {
      if (c && c.code) currencies[c.code] = { name: c.name, symbol: c.symbol };
    });
    const languages = {};
    (raw.languages || []).forEach((l) => {
      const key = l.iso639_1 || l.iso639_2 || l.name;
      if (key) languages[key] = l.name;
    });
    return {
      name: { common: raw.name, official: raw.name },
      capital: raw.capital ? [raw.capital] : [],
      capitalInfo: { latlng: raw.latlng || [] },
      flags: {
        png: raw.flags && raw.flags.png,
        svg: raw.flags && raw.flags.svg,
      },
      region: raw.region,
      subregion: raw.subregion,
      population: raw.population,
      area: raw.area,
      timezones: raw.timezones || [],
      borders: raw.borders || [],
      currencies,
      languages,
      idd:
        raw.callingCodes && raw.callingCodes.length
          ? { root: `+${raw.callingCodes[0]}`, suffixes: [""] }
          : null,
      continents: raw.region ? [raw.region] : [],
      cca2: raw.alpha2Code,
      cca3: raw.alpha3Code,
    };
  }

  getPublicHolidays(year, code) {
    return this.json(`${ENDPOINTS.NAGER}/PublicHolidays/${year}/${code}`);
  }

  getLongWeekends(year, code) {
    return this.json(`${ENDPOINTS.NAGER}/LongWeekend/${year}/${code}`);
  }

  getWeather(lat, lon) {
    const params = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
      hourly: "temperature_2m,weather_code,precipitation_probability",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
      timezone: "auto",
      forecast_days: "7",
    });
    return this.json(`${ENDPOINTS.WEATHER}?${params.toString()}`);
  }

  getSunTimes(lat, lon, dateStr) {
    const params = new URLSearchParams({
      lat,
      lng: lon,
      date: dateStr,
      formatted: "0",
    });
    return this.json(`${ENDPOINTS.SUN}?${params.toString()}`);
  }

  getExchangeRates(base) {
    return this.json(`${ENDPOINTS.FX}/${base}`);
  }
}

// MAIN APP

class WanderlustApp {
  constructor() {
    this.api = new ApiService();
    this.toast = new ToastManager("toast-container");
    this.plans = new PlansStore(STORAGE_KEY);

    this.state = {
      countries: [],
      countryCode: "",
      countryName: "",
      countryData: null,
      city: "",
      year: String(new Date().getFullYear()),
      lat: null,
      lon: null,
      todayStr: new Date().toISOString().slice(0, 10),
      holidays: [],
      longWeekends: [],
      weather: null,
      sunTimes: null,
      events: [],
      holidaysLoading: false,
      weatherLoading: false,
      sunTimesLoading: false,
      plansFilter: "all",
      isLoading: false,
    };

    this.cacheDom();
    this.bindEvents();
    this.startClock();
    this.init();
  }

  /* ---------- DOM caching ---------- */
  cacheDom() {
    this.dom = {
      sidebar: find("#sidebar"),
      sidebarOverlay: find("#sidebar-overlay"),
      mobileMenuBtn: find("#mobile-menu-btn"),
      navItems: findAll(".nav-item[data-view]"),
      views: findAll(".view"),
      mainContent: find("#main-content"),
      pageTitle: find("#page-title"),
      pageSubtitle: find("#page-subtitle"),
      currentDatetime: find("#current-datetime"),

      statCountries: find("#stat-countries"),
      statHolidays: find("#stat-holidays"),
      statEvents: find("#stat-events"),
      statSaved: find("#stat-saved"),
      plansCountBadge: find("#plans-count"),
      globalCountry: find("#global-country"),
      globalCity: find("#global-city"),
      globalYear: find("#global-year"),
      globalSearchBtn: find("#global-search-btn"),
      countrySelect: find("#country-select"),
      countrySelectTrigger: find("#country-select-trigger"),
      countrySelectFlag: find("#country-select-flag"),
      countrySelectLabel: find("#country-select-label"),
      countrySelectPanel: find("#country-select-panel"),
      countrySelectSearch: find("#country-select-search"),
      countrySelectList: find("#country-select-list"),
      yearSelect: find("#year-select"),
      yearSelectTrigger: find("#year-select-trigger"),
      yearSelectLabel: find("#year-select-label"),
      yearSelectPanel: find("#year-select-panel"),
      yearSelectList: find("#year-select-list"),
      // City select
      citySelect: find("#city-select"),
      citySelectTrigger: find("#city-select-trigger"),
      citySelectIcon: find("#city-select-icon"),
      citySelectLabel: find("#city-select-label"),
      citySelectPanel: find("#city-select-panel"),
      citySelectList: find("#city-select-list"),
      selectedDestination: find("#selected-destination"),
      selectedFlag: find("#selected-country-flag"),
      selectedCountryName: find("#selected-country-name"),
      selectedCityName: find("#selected-city-name"),
      selectedCountryCode: find("#selected-country-code"),
      clearSelectionBtn: find("#clear-selection-btn"),
      dashboardCountryInfo: find("#dashboard-country-info"),
      loadingOverlay: find("#loading-overlay"),

      // Holidays
      holidaysContent: find("#holidays-content"),
      holidaysSelection: find("#holidays-selection"),

      // Events
      eventsContent: find("#events-content"),
      eventsSelection: find("#events-selection"),
      eventsSubtitle: find("#events-subtitle"),

      // Weather
      weatherContent: find("#weather-content"),
      weatherSelection: find("#weather-selection"),
      weatherSubtitle: find("#weather-subtitle"),

      // Long weekends
      lwContent: find("#lw-content"),
      lwSelection: find("#lw-selection"),

      // Sun times
      sunTimesContent: find("#sun-times-content"),
      sunTimesSelection: find("#sun-times-selection"),
      sunTimesSubtitle: find("#sun-times-subtitle"),

      // Currency
      currencyAmount: find("#currency-amount"),
      currencyFrom: find("#currency-from"),
      currencyTo: find("#currency-to"),
      swapCurrenciesBtn: find("#swap-currencies-btn"),
      convertBtn: find("#convert-btn"),
      currencyResult: find("#currency-result"),
      popularCurrencies: find("#popular-currencies"),

      // Currency custom dropdowns ("From")
      currencyFromDropdown: find("#currency-from-dropdown"),
      currencyFromTrigger: find("#currency-from-trigger"),
      currencyFromFlag: find("#currency-from-flag"),
      currencyFromLabel: find("#currency-from-label"),
      currencyFromPanel: find("#currency-from-panel"),
      currencyFromSearch: find("#currency-from-search"),
      currencyFromList: find("#currency-from-list"),
      // Currency custom dropdowns ("To")
      currencyToDropdown: find("#currency-to-dropdown"),
      currencyToTrigger: find("#currency-to-trigger"),
      currencyToFlag: find("#currency-to-flag"),
      currencyToLabel: find("#currency-to-label"),
      currencyToPanel: find("#currency-to-panel"),
      currencyToSearch: find("#currency-to-search"),
      currencyToList: find("#currency-to-list"),

      // My Plans
      plansContent: find("#plans-content"),
      planFilterBtns: findAll(".plan-filter"),
      filterAllCount: find("#filter-all-count"),
      filterHolidayCount: find("#filter-holiday-count"),
      filterEventCount: find("#filter-event-count"),
      filterLwCount: find("#filter-lw-count"),
      clearAllPlansBtn: find("#clear-all-plans-btn"),
      startExploringBtn: find("#start-exploring-btn"),
      plansCountBadgeEl: find("#plans-count"),
    };
  }

  /* ---------- Event binding ---------- */
  bindEvents() {
    // Sidebar navigation
    this.dom.navItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        this.switchView(item.dataset.view);
        // On phones/tablets the sidebar overlays the page, so close it
        // automatically once the user picks a section.
        this.closeMobileSidebar();
      });
    });

    // Mobile hamburger menu (opens/closes the sidebar on small screens)
    this.bindMobileMenu();

    // Global search form
    this.bindCountrySelectUi();
    this.bindCitySelectUi();
    this.bindYearSelectUi();
    this.bindCurrencyDropdownsUi();
    if (this.dom.globalSearchBtn) {
      this.dom.globalSearchBtn.addEventListener("click", () => this.explore());
    }
    if (this.dom.clearSelectionBtn) {
      this.dom.clearSelectionBtn.addEventListener("click", () =>
        this.clearSelection(),
      );
    }
    // Fix: previously dispatched but never listened to
    if (this.dom.globalCountry) {
      this.dom.globalCountry.addEventListener("change", () =>
        this.onCountrySelectChange(),
      );
    }

    /* ---------- Currency converter ---------- */
    if (this.dom.convertBtn) {
      this.dom.convertBtn.addEventListener("click", () =>
        this.convertCurrency(),
      );
    }
    if (this.dom.currencyAmount) {
      this.dom.currencyAmount.addEventListener(
        "input",
        debounce(() => this.convertCurrency(), 400),
      );
    }
    if (this.dom.currencyFrom) {
      this.dom.currencyFrom.addEventListener("change", () => {
        this.convertCurrency();
        this.renderPopularCurrencies();
      });
    }
    if (this.dom.currencyTo) {
      this.dom.currencyTo.addEventListener("change", () =>
        this.convertCurrency(),
      );
    }
    if (this.dom.swapCurrenciesBtn) {
      this.dom.swapCurrenciesBtn.addEventListener("click", () => {
        const a = this.dom.currencyFrom.value;
        this.dom.currencyFrom.value = this.dom.currencyTo.value;
        this.dom.currencyTo.value = a;
        this.updateCurrencyDropdownDisplay("From", this.dom.currencyFrom.value);
        this.updateCurrencyDropdownDisplay("To", this.dom.currencyTo.value);
        this.convertCurrency();
        this.renderPopularCurrencies();
      });
    }

    /* ---------- My Plans ---------- */
    this.dom.planFilterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        this.state.plansFilter = btn.dataset.filter;
        this.dom.planFilterBtns.forEach((b) =>
          b.classList.toggle("active", b === btn),
        );
        this.renderPlans();
      });
    });
    if (this.dom.clearAllPlansBtn) {
      this.dom.clearAllPlansBtn.addEventListener("click", () => {
        if (!this.plans.getAll().length) return;
        if (confirm("Remove all saved plans? This cannot be undone.")) {
          this.plans.clear();
          this.renderPlans();
          this.updateSavedCount();
          this.toast.show("All saved plans cleared", "info");
        }
      });
    }
    if (this.dom.startExploringBtn) {
      this.dom.startExploringBtn.addEventListener("click", () =>
        this.switchView("dashboard"),
      );
    }

    /* ---------- Delegated: "Go to Dashboard" buttons inside empty states ---------- */
    if (this.dom.mainContent) {
      this.dom.mainContent.addEventListener("click", (e) => {
        const gotoBtn = e.target.closest("[data-goto-dashboard]");
        if (gotoBtn) {
          this.switchView("dashboard");
          return;
        }
        const saveBtn = e.target.closest("[data-save-item]");
        if (saveBtn) {
          this.toggleSavePlan(saveBtn);
          return;
        }
        const removeBtn = e.target.closest("[data-remove-plan]");
        if (removeBtn) {
          this.plans.remove(removeBtn.dataset.removePlan);
          this.renderPlans();
          this.updateSavedCount();
        }
      });
    }
  }

  /* ---------- Mobile sidebar menu ---------- */
  // On phones/tablets the sidebar is hidden off-screen (see the CSS media
  // query). This wires up the hamburger button so it actually opens it.
  bindMobileMenu() {
    const { mobileMenuBtn, sidebarOverlay } = this.dom;

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener("click", () => {
        const isOpen = this.dom.sidebar && this.dom.sidebar.classList.contains("open");
        if (isOpen) {
          this.closeMobileSidebar();
        } else {
          this.openMobileSidebar();
        }
      });
    }

    // Tapping the dark overlay behind the sidebar closes it again.
    if (sidebarOverlay) {
      sidebarOverlay.addEventListener("click", () => this.closeMobileSidebar());
    }

    // Pressing Escape closes it too.
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeMobileSidebar();
    });
  }

  openMobileSidebar() {
    if (this.dom.sidebar) this.dom.sidebar.classList.add("open");
    if (this.dom.sidebarOverlay) {
      this.dom.sidebarOverlay.classList.remove("hidden");
      this.dom.sidebarOverlay.classList.add("active");
    }
    // Stop the page behind the sidebar from scrolling while it's open.
    document.body.style.overflow = "hidden";
  }

  closeMobileSidebar() {
    if (this.dom.sidebar) this.dom.sidebar.classList.remove("open");
    if (this.dom.sidebarOverlay) this.dom.sidebarOverlay.classList.remove("active");
    document.body.style.overflow = "";
  }

  /* ---------- Init ---------- */
  async init() {
    // Show loading only for initial countries list (this is fast)
    this.showInlineLoading("Loading countries...");

    try {
      await this.loadCountriesDropdown();
      this.hideInlineLoading();
    } catch (err) {
      console.error("[Wanderlust] Failed to load countries list:", err);
      this.hideInlineLoading();
      this.toast.show(
        "Could not load countries list. Check your connection.",
        "error",
      );
    }

    // Independent widgets that don't require a country selection
    this.populateCurrencySelects();
    this.convertCurrency();
    this.renderPopularCurrencies();
    this.updateSavedCount();
    this.renderPlans();

    // Render empty states for country-dependent views up front
    this.renderHolidays();
    this.renderEvents();
    this.renderWeather();
    this.renderLongWeekends();
    this.renderSunTimes();
  }

  /* ---------- Inline Loading (non-blocking) ---------- */
  showInlineLoading(text) {
    // Show a small spinner in the button instead of full-screen overlay
    if (this.dom.globalSearchBtn) {
      this.dom.globalSearchBtn.dataset.originalText =
        this.dom.globalSearchBtn.innerHTML;
      this.dom.globalSearchBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> ${escapeHtml(text)}`;
      this.dom.globalSearchBtn.disabled = true;
    }
  }

  hideInlineLoading() {
    if (
      this.dom.globalSearchBtn &&
      this.dom.globalSearchBtn.dataset.originalText
    ) {
      this.dom.globalSearchBtn.innerHTML =
        this.dom.globalSearchBtn.dataset.originalText;
      this.dom.globalSearchBtn.disabled = false;
    }
  }

  /* ---------- Clock ---------- */
  startClock() {
    const update = () => {
      const now = new Date();
      if (this.dom.currentDatetime) {
        this.dom.currentDatetime.textContent = now.toLocaleString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    };
    update();
    this._clockInterval = setInterval(update, 1000);
  }

  /* ---------- View switching ---------- */
  switchView(viewName) {
    this.dom.navItems.forEach((item) =>
      item.classList.toggle("active", item.dataset.view === viewName),
    );
    this.dom.views.forEach((view) =>
      view.classList.toggle("active", view.id === `${viewName}-view`),
    );

    const hasCountry = !!this.state.countryCode;
    const titles = {
      dashboard: [
        "Dashboard",
        "Welcome back! Ready to plan your next adventure?",
      ],
      holidays: [
        "Public Holidays Explorer",
        hasCountry
          ? `Browse public holidays for ${this.state.countryName}`
          : "Select a country to browse its public holidays",
      ],
      events: [
        "Events Explorer",
        hasCountry
          ? `Discover events in ${this.state.city}`
          : "Select a destination to discover local events",
      ],
      weather: [
        "Weather Forecast",
        hasCountry
          ? `Check weather for ${this.state.city}`
          : "Select a destination to see weather",
      ],
      "long-weekends": ["Long Weekend Finder", "Find holidays near weekends"],
      currency: ["Currency Converter", "Convert between currencies"],
      "sun-times": ["Sunrise & Sunset Times", "Plan around golden hour"],
      "my-plans": [
        "My Saved Plans",
        "Your saved holidays, events, and trip ideas",
      ],
    };
    const [title, subtitle] = titles[viewName] || titles.dashboard;
    if (this.dom.pageTitle) this.dom.pageTitle.textContent = title;
    if (this.dom.pageSubtitle) this.dom.pageSubtitle.textContent = subtitle;

    // Refresh the view's own content so it always reflects the latest state
    switch (viewName) {
      case "holidays":
        this.renderHolidays();
        break;
      case "events":
        this.renderEvents();
        break;
      case "weather":
        this.renderWeather();
        break;
      case "long-weekends":
        this.renderLongWeekends();
        break;
      case "sun-times":
        this.renderSunTimes();
        break;
      case "currency":
        this.renderPopularCurrencies();
        break;
      case "my-plans":
        this.renderPlans();
        break;
      default:
        break;
    }
  }

  /* ---------- Country dropdown ---------- */
  async loadCountriesDropdown() {
    const countries = await this.api.getAvailableCountries();
    this.state.countries = countries.sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    const optionsHtml = this.state.countries
      .map(
        (c) =>
          `<option value="${c.countryCode}">${escapeHtml(c.name)}</option>`,
      )
      .join("");
    this.dom.globalCountry.innerHTML = `<option value="">🌐 Select Country</option>${optionsHtml}`;
    this.dom.globalCountry.value = this.state.countryCode;

    this.buildCountrySelectList(this.state.countries);

    if (this.dom.statCountries)
      this.dom.statCountries.textContent = `90+`;
  }

  buildCountrySelectList(countries) {
    if (!this.dom.countrySelectList) return;
    if (!countries.length) {
      this.dom.countrySelectList.innerHTML =
        '<li class="country-select-empty">No countries match your search</li>';
      return;
    }
    this.dom.countrySelectList.innerHTML = countries
      .map(
        (c) => `
          <li class="country-select-item${c.countryCode === this.state.countryCode ? " active" : ""}" data-code="${c.countryCode}">
            <img class="flag" src="https://flagcdn.com/w40/${c.countryCode.toLowerCase()}.png" alt="${c.countryCode}" loading="lazy">
            <span class="name">${escapeHtml(c.name)}</span>
            <span class="code">${c.countryCode}</span>
          </li>`,
      )
      .join("");
  }

  bindCountrySelectUi() {
    const {
      countrySelect,
      countrySelectTrigger,
      countrySelectPanel,
      countrySelectSearch,
      countrySelectList,
    } = this.dom;
    if (!countrySelect || !countrySelectTrigger || !countrySelectPanel) return;

    const open = () => {
      countrySelect.classList.add("open");
      countrySelectPanel.classList.remove("hidden");
      countrySelectTrigger.setAttribute("aria-expanded", "true");
      if (countrySelectSearch) {
        countrySelectSearch.value = "";
        this.buildCountrySelectList(this.state.countries);
        countrySelectSearch.focus();
      }
    };
    const close = () => {
      countrySelect.classList.remove("open");
      countrySelectPanel.classList.add("hidden");
      countrySelectTrigger.setAttribute("aria-expanded", "false");
    };

    countrySelectTrigger.addEventListener("click", () => {
      const isOpen = countrySelect.classList.contains("open");
      if (isOpen) close();
      else open();
    });

    if (countrySelectSearch) {
      countrySelectSearch.addEventListener("input", () => {
        const q = countrySelectSearch.value.trim().toLowerCase();
        const filtered = q
          ? this.state.countries.filter(
              (c) =>
                c.name.toLowerCase().includes(q) ||
                c.countryCode.toLowerCase() === q,
            )
          : this.state.countries;
        this.buildCountrySelectList(filtered);
      });
    }

    if (countrySelectList) {
      countrySelectList.addEventListener("click", (e) => {
        const item = e.target.closest(".country-select-item[data-code]");
        if (!item) return;
        this.selectCountryOption(item.dataset.code);
        close();
      });
    }

    document.addEventListener("click", (e) => {
      if (!countrySelect.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  /* ---------- Custom City Select (mirrors Country select UI/behavior) ---------- */
  bindCitySelectUi() {
    const { citySelect, citySelectTrigger, citySelectPanel, citySelectList } =
      this.dom;
    if (!citySelect || !citySelectTrigger || !citySelectPanel) return;

    const buildCityList = () => {
      if (!citySelectList) return;
      const cities = Array.from(this.dom.globalCity.options).filter(o => o.value);
      if (!cities.length) {
        const message = this.state.countryCode
          ? "No city data available"
          : "Select a country first";
        citySelectList.innerHTML = `<li class="city-select-empty">${message}</li>`;
        return;
      }
      citySelectList.innerHTML = cities
        .map(
          (o) =>
            `<li class="city-select-item${o.value === this.dom.globalCity.value ? " active" : ""}" data-city="${escapeHtml(o.value)}">${escapeHtml(o.textContent)}</li>`,
        )
        .join("");
    };

    const open = () => {
      citySelect.classList.add("open");
      citySelectPanel.classList.remove("hidden");
      citySelectTrigger.setAttribute("aria-expanded", "true");
      buildCityList();
    };
    const close = () => {
      citySelect.classList.remove("open");
      citySelectPanel.classList.add("hidden");
      citySelectTrigger.setAttribute("aria-expanded", "false");
    };

    citySelectTrigger.addEventListener("click", () => {
      const isOpen = citySelect.classList.contains("open");
      if (isOpen) close();
      else open();
    });

    if (citySelectList) {
      citySelectList.addEventListener("click", (e) => {
        const item = e.target.closest(".city-select-item[data-city]");
        if (!item) return;
        this.selectCityOption(item.dataset.city);
        close();
      });
    }

    document.addEventListener("click", (e) => {
      if (!citySelect.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  selectCityOption(city) {
    if (!this.dom.globalCity) return;
    this.dom.globalCity.value = city;
    this.dom.globalCity.dispatchEvent(new Event("change"));
    if (this.dom.citySelectLabel) {
      this.dom.citySelectLabel.textContent = city || "Select City";
      this.dom.citySelectLabel.classList.toggle("placeholder", !city);
    }
  }

  /* ---------- Custom Year Select (mirrors Country select UI/behavior) ---------- */
  bindYearSelectUi() {
    const { yearSelect, yearSelectTrigger, yearSelectPanel, yearSelectList } =
      this.dom;
    const hiddenYearSelect = this.dom.globalYear;
    if (!yearSelect || !yearSelectTrigger || !yearSelectPanel || !hiddenYearSelect)
      return;

    const years = Array.from(hiddenYearSelect.options).map((o) => o.value);

    const renderYearList = () => {
      if (!yearSelectList) return;
      yearSelectList.innerHTML = years
        .map(
          (y) =>
            `<li class="year-select-item${y === hiddenYearSelect.value ? " active" : ""}" data-year="${y}">${y}</li>`,
        )
        .join("");
    };

    const open = () => {
      yearSelect.classList.add("open");
      yearSelectPanel.classList.remove("hidden");
      yearSelectTrigger.setAttribute("aria-expanded", "true");
      renderYearList();
    };
    const close = () => {
      yearSelect.classList.remove("open");
      yearSelectPanel.classList.add("hidden");
      yearSelectTrigger.setAttribute("aria-expanded", "false");
    };

    yearSelectTrigger.addEventListener("click", () => {
      const isOpen = yearSelect.classList.contains("open");
      if (isOpen) close();
      else open();
    });

    if (yearSelectList) {
      yearSelectList.addEventListener("click", (e) => {
        const item = e.target.closest(".year-select-item[data-year]");
        if (!item) return;
        this.selectYearOption(item.dataset.year);
        close();
      });
    }

    document.addEventListener("click", (e) => {
      if (!yearSelect.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });

    renderYearList();
  }

  selectYearOption(year) {
    if (!this.dom.globalYear) return;
    this.dom.globalYear.value = year;
    this.dom.globalYear.dispatchEvent(new Event("change"));
    if (this.dom.yearSelectLabel) this.dom.yearSelectLabel.textContent = year;
  }

  selectCountryOption(code) {
    if (!this.dom.globalCountry) return;
    this.dom.globalCountry.value = code;
    this.dom.globalCountry.dispatchEvent(new Event("change"));
  }

  updateCountrySelectTrigger() {
    if (!this.dom.countrySelectLabel) return;
    if (this.state.countryCode && this.state.countryName) {
      this.dom.countrySelectFlag.innerHTML = `<img src="https://flagcdn.com/w40/${this.state.countryCode.toLowerCase()}.png" alt="${this.state.countryCode}">`;
      this.dom.countrySelectLabel.textContent = this.state.countryName;
      this.dom.countrySelectLabel.classList.remove("placeholder");
    } else {
      this.dom.countrySelectFlag.innerHTML =
        '<i class="fa-solid fa-earth-americas" style="color: var(--slate-400);"></i>';
      this.dom.countrySelectLabel.textContent = "Select Country";
      this.dom.countrySelectLabel.classList.add("placeholder");
    }
  }

  onCountrySelectChange() {
    const opt = this.dom.globalCountry.selectedOptions[0];
    this.state.countryCode = this.dom.globalCountry.value;
    this.state.countryName = opt
      ? opt.textContent.replace(/^\S+\s/, "")
      : this.state.countryCode;
    this.updateCountrySelectTrigger();
  }

  /* ---------- Explore (OPTIMIZED - non-blocking) ---------- */
  async explore() {
    this.onCountrySelectChange();
    this.state.year = this.dom.globalYear.value || this.state.year;

    if (!this.state.countryCode) {
      this.toast.show("Please select a country first.", "info");
      return;
    }

    // Show inline loading on button only (NO full-screen overlay)
    this.showInlineLoading("Loading...");

    try {
      // STEP 1: Load country details FIRST (fastest, most important)
      let countryData;
      try {
        countryData = await this.api.getCountryDetails(this.state.countryCode);
      } catch (countryErr) {
        console.warn(
          "[Wanderlust] Country details failed, using fallback:",
          countryErr,
        );
        countryData = {
          name: {
            common: this.state.countryName,
            official: this.state.countryName,
          },
          capital: [this.state.countryName],
          capitalInfo: { latlng: [0, 0] },
          flags: {
            png: `https://flagcdn.com/w160/${this.state.countryCode.toLowerCase()}.png`,
            svg: "",
          },
          region: "Unknown",
          subregion: "Unknown",
          population: 0,
          area: 0,
          timezones: ["UTC+00:00"],
          borders: [],
          currencies: {},
          languages: {},
          cca2: this.state.countryCode,
          cca3: this.state.countryCode,
        };
      }

      this.state.countryData = countryData;
      this.state.city =
        (countryData.capital && countryData.capital[0]) ||
        this.state.countryName;
      const [lat, lon] =
        countryData.capitalInfo && countryData.capitalInfo.latlng
          ? countryData.capitalInfo.latlng
          : [0, 0];
      this.state.lat = lat || 0;
      this.state.lon = lon || 0;

      // Update UI IMMEDIATELY (don't wait for other APIs)
      this.populateCityOptions();
      this.renderSelectedDestination();
      this.renderCountryInfo(countryData);
      this.updateSelectionBadges();
      this.hideInlineLoading();
      this.toast.show(`Exploring ${this.state.countryName}...`, "success");

      // Link the Currency tool's "To" field to this country's local currency
      this.linkCurrencyToCountry(countryData);

      // Generate mock events immediately (no network needed)
      this.loadEventsData();

      // STEP 2: Load holidays, long weekends, weather, sun times in background (non-blocking)
      this.loadHolidayData();
      this.loadWeatherData();
      this.loadSunTimesData();
    } catch (err) {
      console.error("[Wanderlust] Explore error:", err);
      this.hideInlineLoading();
      this.toast.show(
        "Could not load destination data. Please try again.",
        "error",
      );
    }
  }

  // Background loading of holidays (non-blocking)
  async loadHolidayData() {
    this.state.holidaysLoading = true;
    this.renderHolidays();
    this.renderLongWeekends();
    try {
      const [holidays, longWeekends] = await Promise.allSettled([
        this.api.getPublicHolidays(this.state.year, this.state.countryCode),
        this.api.getLongWeekends(this.state.year, this.state.countryCode),
      ]);

      this.state.holidays =
        holidays.status === "fulfilled" ? holidays.value : [];
      this.state.longWeekends =
        longWeekends.status === "fulfilled" ? longWeekends.value : [];

      if (this.dom.statHolidays) {
        this.dom.statHolidays.textContent = this.state.holidays.length;
      }

      // Update holiday count toast
      if (this.state.holidays.length > 0) {
        this.toast.show(
          `Found ${this.state.holidays.length} holidays in ${this.state.countryName}`,
          "info",
          2000,
        );
      }
    } catch (err) {
      console.warn("[Wanderlust] Holiday data failed:", err);
      this.state.holidays = [];
      this.state.longWeekends = [];
    } finally {
      this.state.holidaysLoading = false;
      this.renderHolidays();
      this.renderLongWeekends();
    }
  }

  // Background loading of weather (non-blocking)
  async loadWeatherData() {
    this.state.weatherLoading = true;
    this.renderWeather();
    try {
      const data = await this.api.getWeather(this.state.lat, this.state.lon);
      this.state.weather = data;
    } catch (err) {
      console.warn("[Wanderlust] Weather data failed:", err);
      this.state.weather = null;
    } finally {
      this.state.weatherLoading = false;
      this.renderWeather();
    }
  }

  // Background loading of sunrise/sunset times (non-blocking)
  async loadSunTimesData() {
    this.state.sunTimesLoading = true;
    this.renderSunTimes();
    try {
      const data = await this.api.getSunTimes(
        this.state.lat,
        this.state.lon,
        this.state.todayStr,
      );
      this.state.sunTimes = data && data.results ? data.results : null;
    } catch (err) {
      console.warn("[Wanderlust] Sun times data failed:", err);
      this.state.sunTimes = null;
    } finally {
      this.state.sunTimesLoading = false;
      this.renderSunTimes();
    }
  }

  // Generate deterministic mock events for the selected city/country (no API key needed)
  loadEventsData() {
    const city = this.state.city || this.state.countryName;
    const rng = seededRng(`${this.state.countryCode}-${city}`);
    const today = new Date();
    const events = [];
    let dayOffset = 6;

    EVENT_CATEGORIES.forEach((cat) => {
      const count = 1 + Math.floor(rng() * 2); // 1-2 events per category
      for (let i = 0; i < count; i++) {
        dayOffset += 4 + Math.floor(rng() * 26); // spread events out
        const date = new Date(today);
        date.setDate(date.getDate() + dayOffset);
        const hour = 17 + Math.floor(rng() * 5); // evening events 17:00-21:00
        const title = EVENT_CATEGORIES.find((c) => c === cat).titles[
          Math.floor(rng() * cat.titles.length)
        ].replace(/\{city\}/g, city);
        const venue = cat.venues[Math.floor(rng() * cat.venues.length)].replace(
          /\{city\}/g,
          city,
        );
        events.push({
          id: `event-${this.state.countryCode}-${city}-${cat.name}-${i}-${date.toISOString().slice(0, 10)}`,
          category: cat.name,
          icon: cat.icon,
          image: cat.image,
          title,
          venue,
          city,
          date: date.toISOString().slice(0, 10),
          hour,
        });
      }
    });

    events.sort((a, b) => a.date.localeCompare(b.date));
    this.state.events = events;
    if (this.dom.statEvents) {
      this.dom.statEvents.textContent = "500+"; // global stat stays as a general figure
    }
    this.renderEvents();
  }

  populateCityOptions() {
    if (!this.dom.globalCity) return;
    const capitals = (this.state.countryData.capital || []).filter(Boolean);
    if (!capitals.length) {
      this.dom.globalCity.innerHTML = '<option value="">No city data available</option>';
      // Keep the custom dropdown clickable; it will show "No city data available" inside the panel
      if (this.dom.citySelectLabel) {
        this.dom.citySelectLabel.textContent = "Select City";
        this.dom.citySelectLabel.classList.add("placeholder");
      }
      return;
    }
    this.dom.globalCity.innerHTML =
      '<option value="">Select City</option>' +
      capitals
        .map(
          (c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`,
        )
        .join("");
    this.dom.globalCity.value = this.state.city;
    if (this.dom.citySelectLabel) {
      if (this.state.city) {
        this.dom.citySelectLabel.textContent = this.state.city;
        this.dom.citySelectLabel.classList.remove("placeholder");
      } else {
        this.dom.citySelectLabel.textContent = "Select City";
        this.dom.citySelectLabel.classList.add("placeholder");
      }
    }
  }

  clearSelection() {
    this.state.countryCode = "";
    this.state.countryName = "";
    this.state.countryData = null;
    this.state.city = "";
    this.state.lat = null;
    this.state.lon = null;
    this.state.holidays = [];
    this.state.longWeekends = [];
    this.state.weather = null;
    this.state.sunTimes = null;
    this.state.events = [];

    if (this.dom.globalCountry) this.dom.globalCountry.value = "";
    this.updateCountrySelectTrigger();
    if (this.dom.globalCity)
      this.dom.globalCity.innerHTML = '<option value="">Select City</option>';
    // Reset city custom dropdown label (trigger stays clickable even without a country)
    if (this.dom.citySelectLabel) {
      this.dom.citySelectLabel.textContent = "Select City";
      this.dom.citySelectLabel.classList.add("placeholder");
    }

    this.dom.selectedDestination.classList.add("hidden");
    this.dom.dashboardCountryInfo.innerHTML = `
      <div class="country-info-placeholder">
        <div class="placeholder-icon"><i class="fa-solid fa-earth-americas"></i></div>
        <p>Select a country above and click <strong>Explore</strong> to see detailed country information</p>
      </div>
    `;
    if (this.dom.statHolidays) this.dom.statHolidays.textContent = "17";

    this.updateSelectionBadges();
    this.renderHolidays();
    this.renderEvents();
    this.renderWeather();
    this.renderLongWeekends();
    this.renderSunTimes();

    this.toast.show("Destination cleared", "info");
  }

  renderSelectedDestination() {
    if (!this.dom.selectedDestination) return;
    this.dom.selectedDestination.classList.remove("hidden");
    this.dom.selectedFlag.src =
      this.state.countryData.flags?.png ||
      `https://flagcdn.com/w80/${this.state.countryCode.toLowerCase()}.png`;
    this.dom.selectedFlag.alt = this.state.countryName;
    this.dom.selectedCountryName.textContent = this.state.countryName;
    this.dom.selectedCityName.textContent = `• ${this.state.city}`;
    if (this.dom.selectedCountryCode)
      this.dom.selectedCountryCode.textContent = this.state.countryCode;
  }

  /* ---------- Country info card (dashboard) ---------- */
  renderCountryInfo(data) {
    const el = this.dom.dashboardCountryInfo;
    if (!el) return;

    const flagUrl =
      data.flags?.png ||
      `https://flagcdn.com/w160/${this.state.countryCode.toLowerCase()}.png`;
    const currencies = data.currencies
      ? Object.entries(data.currencies).map(
          ([code, c]) => `${c.name} (${code} ${c.symbol || ""})`,
        )
      : ["—"];
    const languages = data.languages ? Object.values(data.languages) : ["—"];
    const borders = data.borders || [];
    const callingCode =
      data.idd && data.idd.root
        ? `${data.idd.root}${(data.idd.suffixes && data.idd.suffixes[0]) || ""}`
        : "—";

    el.innerHTML = `
      <div class="dashboard-country-header">
        <img src="${flagUrl}" alt="${escapeHtml(data.name.common)}" class="dashboard-country-flag">
        <div class="dashboard-country-title">
          <h3>${escapeHtml(data.name.common)}</h3>
          <p class="official-name">${escapeHtml(data.name.official)}</p>
          <span class="region"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(data.region || "—")} • ${escapeHtml(data.subregion || "—")}</span>
        </div>
      </div>

      <div class="dashboard-country-grid">
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-building-columns"></i>
          <span class="label">Capital</span>
          <span class="value">${escapeHtml((data.capital && data.capital[0]) || "—")}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-users"></i>
          <span class="label">Population</span>
          <span class="value">${(data.population || 0).toLocaleString("en-US")}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-ruler-combined"></i>
          <span class="label">Area</span>
          <span class="value">${(data.area || 0).toLocaleString("en-US")} km²</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-globe"></i>
          <span class="label">Continent</span>
          <span class="value">${escapeHtml((data.continents && data.continents[0]) || "—")}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-phone"></i>
          <span class="label">Calling Code</span>
          <span class="value">${escapeHtml(callingCode)}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-car"></i>
          <span class="label">Driving Side</span>
          <span class="value">${data.car && data.car.side ? escapeHtml(data.car.side[0].toUpperCase() + data.car.side.slice(1)) : "—"}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-calendar-week"></i>
          <span class="label">Week Starts</span>
          <span class="value">${data.startOfWeek ? escapeHtml(data.startOfWeek[0].toUpperCase() + data.startOfWeek.slice(1)) : "Monday"}</span>
        </div>
      </div>

      <div class="dashboard-country-extras">
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-coins"></i> Currency</h4>
          <div class="extra-tags">${currencies.map((c) => `<span class="extra-tag">${escapeHtml(c)}</span>`).join("")}</div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-language"></i> Languages</h4>
          <div class="extra-tags">${languages.map((l) => `<span class="extra-tag">${escapeHtml(l)}</span>`).join("")}</div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
          <div class="extra-tags">${
            borders.length
              ? borders
                  .map(
                    (b) =>
                      `<span class="extra-tag border-tag" data-border="${b}">${b}</span>`,
                  )
                  .join("")
              : '<span class="extra-tag">No land borders</span>'
          }</div>
        </div>
      </div>

      <div class="dashboard-country-actions">
        <a href="https://www.google.com/maps/place/${encodeURIComponent(data.name.common)}" target="_blank" rel="noopener" class="btn-map-link">
          <i class="fa-solid fa-map"></i> View on Google Maps
        </a>
      </div>
    `;
  }

  // SHARED HELPERS

  emptyStateHtml({ icon, title, text, buttonLabel = "Go to Dashboard" }) {
    return `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid ${icon}"></i></div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text)}</p>
        <button class="btn-primary" data-goto-dashboard>
          <i class="fa-solid fa-globe"></i> ${escapeHtml(buttonLabel)}
        </button>
      </div>
    `;
  }

  loadingStateHtml(text = "Loading...") {
    return `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
        <h3>${escapeHtml(text)}</h3>
        <p>Please wait a moment while we fetch the latest data.</p>
      </div>
    `;
  }

  flagUrl(code, w = 40) {
    return `https://flagcdn.com/w${w}/${(code || "").toLowerCase()}.png`;
  }

  /* Updates the small flag/country/year (or /city) badges in each view header */
  updateSelectionBadges() {
    const hasCountry = !!this.state.countryCode;
    const flag = this.flagUrl(this.state.countryCode);
    const name = escapeHtml(this.state.countryName);
    const city = escapeHtml(this.state.city || "");
    const year = escapeHtml(this.state.year);

    const yearBadge = hasCountry
      ? `<div class="current-selection-badge">
           <img src="${flag}" alt="${name}" class="selection-flag">
           <span>${name}</span>
           <span class="selection-year">${year}</span>
         </div>`
      : "";
    const cityBadge = hasCountry
      ? `<div class="current-selection-badge">
           <img src="${flag}" alt="${name}" class="selection-flag">
           <span>${name}</span>
           ${city ? `<span class="selection-city">• ${city}</span>` : ""}
         </div>`
      : "";

    if (this.dom.holidaysSelection)
      this.dom.holidaysSelection.innerHTML = yearBadge;
    if (this.dom.lwSelection) this.dom.lwSelection.innerHTML = yearBadge;
    if (this.dom.eventsSelection)
      this.dom.eventsSelection.innerHTML = cityBadge;
    if (this.dom.weatherSelection)
      this.dom.weatherSelection.innerHTML = cityBadge;
    if (this.dom.sunTimesSelection)
      this.dom.sunTimesSelection.innerHTML = cityBadge;

    if (this.dom.eventsSubtitle) {
      this.dom.eventsSubtitle.textContent = hasCountry
        ? `Discover concerts, sports, theatre and more in ${this.state.city}`
        : "Discover concerts, sports, theatre and more in cities worldwide";
    }
    if (this.dom.weatherSubtitle) {
      this.dom.weatherSubtitle.textContent = hasCountry
        ? `Check 7-day weather forecasts for ${this.state.city}`
        : "Check 7-day weather forecasts for your destination";
    }
    if (this.dom.sunTimesSubtitle) {
      this.dom.sunTimesSubtitle.textContent = hasCountry
        ? `Sun times for ${this.state.city}, ${this.state.countryName}`
        : "Plan your activities around golden hour - perfect for photographers";
    }
  }

  isPlanSaved(id) {
    return this.plans.has(id);
  }

  updateSavedCount() {
    const count = this.plans.getAll().length;
    if (this.dom.statSaved) this.dom.statSaved.textContent = count;
    if (this.dom.plansCountBadgeEl) {
      this.dom.plansCountBadgeEl.textContent = count;
      this.dom.plansCountBadgeEl.classList.toggle("hidden", count === 0);
    }
  }

  toggleSavePlan(btnEl) {
    let item;
    try {
      item = JSON.parse(decodeURIComponent(btnEl.dataset.saveItem));
    } catch {
      return;
    }
    const nowSaved = this.plans.toggle(item);
    // Update every button on the page referencing this same item
    findAll(`[data-save-item]`).forEach((el) => {
      try {
        const other = JSON.parse(decodeURIComponent(el.dataset.saveItem));
        if (other.id === item.id) {
          el.classList.toggle("saved", nowSaved);
          const icon = el.querySelector("i");
          if (icon)
            icon.className = nowSaved
              ? "fa-solid fa-heart"
              : "fa-regular fa-heart";
        }
      } catch {
        /* ignore */
      }
    });
    this.updateSavedCount();
    this.toast.show(
      nowSaved ? "Saved to My Plans" : "Removed from My Plans",
      nowSaved ? "success" : "info",
      1800,
    );
    if (
      this.dom.mainContent &&
      find("#my-plans-view.active", this.dom.mainContent.parentElement)
    ) {
      this.renderPlans();
    }
  }

  saveBtnAttr(item) {
    const saved = this.isPlanSaved(item.id);
    return `class="holiday-action-btn${saved ? " saved" : ""}" data-save-item="${encodeURIComponent(JSON.stringify(item))}"><i class="fa-${saved ? "solid" : "regular"} fa-heart"></i>`;
  }

  // HOLIDAYS

  renderHolidays() {
    const el = this.dom.holidaysContent;
    if (!el) return;

    if (!this.state.countryCode) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-calendar-days",
        title: "No Country Selected",
        text: "Select a country from the dashboard to explore public holidays",
      });
      return;
    }
    if (this.state.holidaysLoading) {
      el.innerHTML = this.loadingStateHtml("Loading holidays...");
      return;
    }
    if (!this.state.holidays.length) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-calendar-xmark",
        title: "No Holidays Found",
        text: `We couldn't find public holiday data for ${this.state.countryName} in ${this.state.year}.`,
      });
      return;
    }

    el.innerHTML = this.state.holidays
      .map((h) => {
        const d = new Date(h.date + "T00:00:00");
        const day = d.getDate();
        const month = MONTH_SHORT[d.getMonth()];
        const weekday = DAY_NAMES[d.getDay()];
        const type = (h.types && h.types[0]) || "Public";
        const item = {
          id: `holiday-${this.state.countryCode}-${h.date}-${h.name}`,
          type: "holiday",
          title: h.localName,
          subtitle: h.name,
          date: h.date,
          countryCode: this.state.countryCode,
          countryName: this.state.countryName,
        };
        return `
          <div class="holiday-card">
            <div class="holiday-card-header">
              <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${month}</span></div>
              <button ${this.saveBtnAttr(item)}</button>
            </div>
            <h3>${escapeHtml(h.localName)}</h3>
            <p class="holiday-name">${escapeHtml(h.name)}</p>
            <div class="holiday-card-footer">
              <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${weekday}</span>
              <span class="holiday-type-badge">${escapeHtml(type)}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // EVENTS (mock, deterministic per city)

  renderEvents() {
    const el = this.dom.eventsContent;
    if (!el) return;

    if (!this.state.countryCode) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-ticket",
        title: "No City Selected",
        text: "Select a country and city from the dashboard to discover events",
      });
      return;
    }
    if (!this.state.events.length) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-ticket",
        title: "No Events Found",
        text: `No upcoming events available for ${this.state.city} right now.`,
      });
      return;
    }

    el.innerHTML = this.state.events
      .map((ev) => {
        const d = new Date(ev.date + "T00:00:00");
        const dateLabel = d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        const timeLabel = `${String(ev.hour % 12 === 0 ? 12 : ev.hour % 12).padStart(2, "0")}:00 ${ev.hour >= 12 ? "PM" : "AM"}`;
        const item = {
          id: ev.id,
          type: "event",
          title: ev.title,
          subtitle: ev.category,
          date: ev.date,
          countryCode: this.state.countryCode,
          countryName: this.state.countryName,
        };
        const saved = this.isPlanSaved(item.id);
        return `
          <div class="event-card">
            <div class="event-card-image">
              <img src="${ev.image}" alt="${escapeHtml(ev.title)}" loading="lazy">
              <span class="event-card-category">${escapeHtml(ev.category)}</span>
              <button class="event-card-save${saved ? " saved" : ""}" data-save-item="${encodeURIComponent(JSON.stringify(item))}">
                <i class="fa-${saved ? "solid" : "regular"} fa-heart"></i>
              </button>
            </div>
            <div class="event-card-body">
              <h3>${escapeHtml(ev.title)}</h3>
              <div class="event-card-info">
                <div><i class="fa-regular fa-calendar"></i>${dateLabel} at ${timeLabel}</div>
                <div><i class="fa-solid fa-location-dot"></i>${escapeHtml(ev.venue)}</div>
              </div>
              <div class="event-card-footer">
                <button class="btn-event" data-save-item="${encodeURIComponent(JSON.stringify(item))}">
                  <i class="fa-${saved ? "solid" : "regular"} fa-heart"></i> Save
                </button>
                <a href="#" class="btn-buy-ticket" onclick="return false;"><i class="fa-solid fa-ticket"></i> Buy Tickets</a>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // WEATHER

  renderWeather() {
    const el = this.dom.weatherContent;
    if (!el) return;

    if (!this.state.countryCode) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-cloud-sun",
        title: "No Destination Selected",
        text: "Select a country and city from the dashboard to see the weather forecast.",
      });
      return;
    }
    if (this.state.weatherLoading) {
      el.innerHTML = this.loadingStateHtml("Loading weather...");
      return;
    }
    const w = this.state.weather;
    if (!w || !w.current) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-cloud-sun",
        title: "Weather Unavailable",
        text: `We couldn't load weather data for ${this.state.city}. Please try exploring again.`,
      });
      return;
    }

    const current = mapWeatherCode(w.current.weather_code);
    const now = new Date();
    const dateLabel = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    const todayMax = w.daily?.temperature_2m_max?.[0];
    const todayMin = w.daily?.temperature_2m_min?.[0];
    const uv = w.daily?.uv_index_max?.[0] ?? 0;
    const uvInfo = uvLevel(uv);
    const precipToday = w.daily?.precipitation_probability_max?.[0] ?? 0;
    const sunrise = w.daily?.sunrise?.[0];
    const sunset = w.daily?.sunset?.[0];

    // Sun progress (% of daylight elapsed right now) for the sunrise/sunset arc
    let sunProgress = 0;
    if (sunrise && sunset) {
      const sr = new Date(sunrise).getTime();
      const ss = new Date(sunset).getTime();
      const nowMs = Date.now();
      sunProgress = Math.min(
        100,
        Math.max(0, ((nowMs - sr) / (ss - sr)) * 100),
      );
    }

    // Hourly forecast: next 8 hours starting from current hour
    let hourlyHtml = "";
    if (w.hourly && w.hourly.time) {
      const nowHourIdx = w.hourly.time.findIndex((t) => {
        const dt = new Date(t);
        return dt.getTime() >= now.getTime() - 30 * 60 * 1000;
      });
      const startIdx = Math.max(0, nowHourIdx);
      const slice = w.hourly.time.slice(startIdx, startIdx + 8);
      hourlyHtml = slice
        .map((t, i) => {
          const idx = startIdx + i;
          const dt = new Date(t);
          const temp = Math.round(w.hourly.temperature_2m[idx]);
          const code = mapWeatherCode(w.hourly.weather_code[idx]);
          const label =
            i === 0
              ? "Now"
              : dt
                  .toLocaleTimeString("en-US", { hour: "numeric" })
                  .replace(" ", "");
          return `
            <div class="hourly-item${i === 0 ? " now" : ""}">
              <span class="hourly-time">${label}</span>
              <div class="hourly-icon"><i class="fa-solid ${code.icon}"></i></div>
              <span class="hourly-temp">${temp}°</span>
            </div>
          `;
        })
        .join("");
    }

    // 7-day forecast
    let forecastHtml = "";
    if (w.daily && w.daily.time) {
      forecastHtml = w.daily.time
        .map((t, i) => {
          const dt = new Date(t + "T00:00:00");
          const isToday = i === 0;
          const code = mapWeatherCode(w.daily.weather_code[i]);
          const max = Math.round(w.daily.temperature_2m_max[i]);
          const min = Math.round(w.daily.temperature_2m_min[i]);
          const precip = w.daily.precipitation_probability_max?.[i] ?? 0;
          return `
            <div class="forecast-day${isToday ? " today" : ""}">
              <div class="forecast-day-name">
                <span class="day-label">${isToday ? "Today" : DAY_NAMES[dt.getDay()].slice(0, 3)}</span>
                <span class="day-date">${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}</span>
              </div>
              <div class="forecast-icon"><i class="fa-solid ${code.icon}"></i></div>
              <div class="forecast-temps"><span class="temp-max">${max}°</span><span class="temp-min">${min}°</span></div>
              <div class="forecast-precip">${precip > 5 ? `<i class="fa-solid fa-droplet"></i><span>${precip}%</span>` : ""}</div>
            </div>
          `;
        })
        .join("");
    }

    el.innerHTML = `
      <div class="weather-hero-card weather-${current.theme}">
        <div class="weather-hero-bg"></div>
        <div class="weather-hero-content">
          <div class="weather-location">
            <i class="fa-solid fa-location-dot"></i>
            <span>${escapeHtml(this.state.city)}</span>
            <span class="weather-time">${dateLabel}</span>
          </div>
          <div class="weather-hero-main">
            <div class="weather-hero-left">
              <div class="weather-hero-icon"><i class="fa-solid ${current.icon}"></i></div>
              <div class="weather-hero-temp">
                <span class="temp-value">${Math.round(w.current.temperature_2m)}</span>
                <span class="temp-unit">°C</span>
              </div>
            </div>
            <div class="weather-hero-right">
              <div class="weather-condition">${current.text}</div>
              <div class="weather-feels">Feels like ${Math.round(w.current.apparent_temperature)}°C</div>
              <div class="weather-high-low">
                <span class="high"><i class="fa-solid fa-arrow-up"></i> ${todayMax != null ? Math.round(todayMax) : "--"}°</span>
                <span class="low"><i class="fa-solid fa-arrow-down"></i> ${todayMin != null ? Math.round(todayMin) : "--"}°</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="weather-details-grid">
        <div class="weather-detail-card">
          <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
          <div class="detail-info">
            <span class="detail-label">Humidity</span>
            <span class="detail-value">${Math.round(w.current.relative_humidity_2m)}%</span>
          </div>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
          <div class="detail-info">
            <span class="detail-label">Wind</span>
            <span class="detail-value">${Math.round(w.current.wind_speed_10m)} km/h</span>
          </div>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
          <div class="detail-info">
            <span class="detail-label">UV Index</span>
            <span class="detail-value">${Math.round(uv)}</span>
          </div>
          <span class="uv-level ${uvInfo.cls}">${uvInfo.label}</span>
        </div>
        <div class="weather-detail-card">
          <div class="detail-icon precip"><i class="fa-solid fa-cloud-rain"></i></div>
          <div class="detail-info">
            <span class="detail-label">Precipitation</span>
            <span class="detail-value">${Math.round(precipToday)}%</span>
          </div>
        </div>
        <div class="weather-detail-card sunrise-sunset">
          <div class="sun-times-visual" style="--sun-progress: ${sunProgress}%">
            <div class="sun-time sunrise">
              <i class="fa-solid fa-sun"></i>
              <span class="sun-label">Rise</span>
              <span class="sun-value">${sunrise ? new Date(sunrise).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "--"}</span>
            </div>
            <div class="sun-arc"><div class="sun-arc-path"></div><div class="sun-position"></div></div>
            <div class="sun-time sunset">
              <i class="fa-solid fa-sun"></i>
              <span class="sun-label">Set</span>
              <span class="sun-value">${sunset ? new Date(sunset).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "--"}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
        <div class="hourly-scroll">${hourlyHtml}</div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
        <div class="forecast-list">${forecastHtml}</div>
      </div>
    `;
  }

  // LONG WEEKENDS

  renderLongWeekends() {
    const el = this.dom.lwContent;
    if (!el) return;

    if (!this.state.countryCode) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-umbrella-beach",
        title: "No Country Selected",
        text: "Select a country from the dashboard to discover long weekend opportunities",
      });
      return;
    }
    if (this.state.holidaysLoading) {
      el.innerHTML = this.loadingStateHtml("Finding long weekends...");
      return;
    }
    if (!this.state.longWeekends.length) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-umbrella-beach",
        title: "No Long Weekends Found",
        text: `No long weekend opportunities found for ${this.state.countryName} in ${this.state.year}.`,
      });
      return;
    }

    const weekendDays = getWeekendDays(this.state.countryCode);
    const holidayDates = new Set(this.state.holidays.map((h) => h.date));

    el.innerHTML = this.state.longWeekends
      .map((lw, idx) => {
        const start = new Date(lw.startDate + "T00:00:00");
        const end = new Date(lw.endDate + "T00:00:00");
        const startLabel = `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`;
        const endLabel = `${MONTH_SHORT[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;

        const days = [];
        const cursor = new Date(start);
        while (cursor <= end) {
          const iso = cursor.toISOString().slice(0, 10);
          days.push({
            name: DAY_NAMES[cursor.getDay()].slice(0, 3),
            num: cursor.getDate(),
            isWeekend: weekendDays.includes(cursor.getDay()),
            isHoliday: holidayDates.has(iso),
          });
          cursor.setDate(cursor.getDate() + 1);
        }

        const item = {
          id: `lw-${this.state.countryCode}-${lw.startDate}-${lw.endDate}`,
          type: "longweekend",
          title: `Long Weekend #${idx + 1}`,
          subtitle: `${startLabel} - ${endLabel}`,
          date: lw.startDate,
          countryCode: this.state.countryCode,
          countryName: this.state.countryName,
        };

        return `
          <div class="lw-card">
            <div class="lw-card-header">
              <span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ${lw.dayCount} Days</span>
              <button ${this.saveBtnAttr(item)}</button>
            </div>
            <h3>Long Weekend #${idx + 1}</h3>
            <div class="lw-dates"><i class="fa-regular fa-calendar"></i> ${startLabel} - ${endLabel}</div>
            <div class="lw-info-box ${lw.needBridgeDay ? "warning" : "success"}">
              <i class="fa-solid ${lw.needBridgeDay ? "fa-info-circle" : "fa-check-circle"}"></i>
              ${lw.needBridgeDay ? "Requires taking a bridge day off" : "No extra days off needed!"}
            </div>
            <div class="lw-days-visual">
              ${days
                .map(
                  (d) => `
                <div class="lw-day${d.isHoliday ? " holiday" : d.isWeekend ? " weekend" : ""}">
                  <span class="name">${d.name}</span><span class="num">${d.num}</span>
                </div>`,
                )
                .join("")}
            </div>
          </div>
        `;
      })
      .join("");
  }

  // SUN TIMES

  renderSunTimes() {
    const el = this.dom.sunTimesContent;
    if (!el) return;

    if (!this.state.countryCode) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-sun",
        title: "No Country Selected",
        text: "Select a country from the dashboard to view sunrise and sunset times",
      });
      return;
    }
    if (this.state.sunTimesLoading) {
      el.innerHTML = this.loadingStateHtml("Calculating sun times...");
      return;
    }
    const s = this.state.sunTimes;
    if (!s) {
      el.innerHTML = this.emptyStateHtml({
        icon: "fa-sun",
        title: "Sun Times Unavailable",
        text: `We couldn't load sun time data for ${this.state.city}. Please try exploring again.`,
      });
      return;
    }

    const fmtTime = (iso) =>
      new Date(iso).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    const now = new Date();
    const dateLabel = now.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    const dayLabel = DAY_NAMES[now.getDay()];

    // day_length is in seconds
    const totalSeconds = s.day_length || 0;
    const dayHours = Math.floor(totalSeconds / 3600);
    const dayMinutes = Math.floor((totalSeconds % 3600) / 60);
    const dayLengthLabel = `${dayHours}h ${dayMinutes}m`;
    const pct = Math.min(100, Math.max(0, (totalSeconds / 86400) * 100));
    const nightSeconds = 86400 - totalSeconds;
    const nightHours = Math.floor(nightSeconds / 3600);
    const nightMinutes = Math.floor((nightSeconds % 3600) / 60);

    el.innerHTML = `
      <div class="sun-main-card">
        <div class="sun-main-header">
          <div class="sun-location">
            <h2><i class="fa-solid fa-location-dot"></i> ${escapeHtml(this.state.city)}</h2>
            <p>Sun times for your selected location</p>
          </div>
          <div class="sun-date-display">
            <div class="date">${dateLabel}</div>
            <div class="day">${dayLabel}</div>
          </div>
        </div>

        <div class="sun-times-grid">
          <div class="sun-time-card dawn">
            <div class="icon"><i class="fa-solid fa-moon"></i></div>
            <div class="label">Dawn</div>
            <div class="time">${fmtTime(s.civil_twilight_begin)}</div>
            <div class="sub-label">Civil Twilight</div>
          </div>
          <div class="sun-time-card sunrise">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunrise</div>
            <div class="time">${fmtTime(s.sunrise)}</div>
            <div class="sub-label">Golden Hour Start</div>
          </div>
          <div class="sun-time-card noon">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Solar Noon</div>
            <div class="time">${fmtTime(s.solar_noon)}</div>
            <div class="sub-label">Sun at Highest</div>
          </div>
          <div class="sun-time-card sunset">
            <div class="icon"><i class="fa-solid fa-sun"></i></div>
            <div class="label">Sunset</div>
            <div class="time">${fmtTime(s.sunset)}</div>
            <div class="sub-label">Golden Hour End</div>
          </div>
          <div class="sun-time-card dusk">
            <div class="icon"><i class="fa-solid fa-moon"></i></div>
            <div class="label">Dusk</div>
            <div class="time">${fmtTime(s.civil_twilight_end)}</div>
            <div class="sub-label">Civil Twilight</div>
          </div>
          <div class="sun-time-card daylight">
            <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
            <div class="label">Day Length</div>
            <div class="time">${dayLengthLabel}</div>
            <div class="sub-label">Total Daylight</div>
          </div>
        </div>
      </div>

      <div class="day-length-card">
        <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
        <div class="day-progress">
          <div class="day-progress-bar">
            <div class="day-progress-fill" style="width: ${pct.toFixed(1)}%"></div>
          </div>
        </div>
        <div class="day-length-stats">
          <div class="day-stat">
            <div class="value">${dayLengthLabel}</div>
            <div class="label">Daylight</div>
          </div>
          <div class="day-stat">
            <div class="value">${pct.toFixed(1)}%</div>
            <div class="label">of 24 Hours</div>
          </div>
          <div class="day-stat">
            <div class="value">${nightHours}h ${nightMinutes}m</div>
            <div class="label">Darkness</div>
          </div>
        </div>
      </div>
    `;
  }

  // CURRENCY CONVERTER (live rates via open.er-api.com)

  populateCurrencySelects() {
    const { currencyFrom, currencyTo } = this.dom;
    if (!currencyFrom || !currencyTo) return;

    const codes = Object.keys(CURRENCY_META).sort();
    const buildOptions = (selected) =>
      codes
        .map((code) => {
          const meta = CURRENCY_META[code];
          return `<option value="${code}"${code === selected ? " selected" : ""}>${code} - ${escapeHtml(meta.name)}</option>`;
        })
        .join("");

    const prevFrom = currencyFrom.value || "USD";
    const prevTo = currencyTo.value || "EGP";
    currencyFrom.innerHTML = buildOptions(prevFrom);
    currencyTo.innerHTML = buildOptions(prevTo);
    currencyFrom.value = prevFrom;
    currencyTo.value = prevTo;

    // Build + sync the custom searchable dropdowns
    this.buildCurrencyDropdownList("From", codes, prevFrom);
    this.buildCurrencyDropdownList("To", codes, prevTo);
    this.updateCurrencyDropdownDisplay("From", prevFrom);
    this.updateCurrencyDropdownDisplay("To", prevTo);
  }

  // Ensure a currency code exists in the selects even if it's not in our curated meta list
  ensureCurrencyOption(code, name) {
    if (!code) return;
    if (!CURRENCY_META[code]) {
      CURRENCY_META[code] = { name: name || code, flag: "" };
    }
    [this.dom.currencyFrom, this.dom.currencyTo].forEach((sel) => {
      if (sel && !find(`option[value="${code}"]`, sel)) {
        const opt = document.createElement("option");
        opt.value = code;
        opt.textContent = `${code} - ${CURRENCY_META[code].name}`;
        sel.appendChild(opt);
      }
    });
    // Refresh the custom dropdown lists so the new code shows up when searched
    const codes = Object.keys(CURRENCY_META).sort();
    this.buildCurrencyDropdownList("From", codes, this.dom.currencyFrom?.value);
    this.buildCurrencyDropdownList("To", codes, this.dom.currencyTo?.value);
  }

  // Link the "To" currency to the explored country's local currency, for convenience
  linkCurrencyToCountry(countryData) {
    const entries = Object.entries(countryData.currencies || {});
    if (!entries.length || !this.dom.currencyTo) return;
    const [code, info] = entries[0];
    this.ensureCurrencyOption(code, info.name);
    if (this.dom.currencyTo.value !== code) {
      this.dom.currencyTo.value = code;
      this.updateCurrencyDropdownDisplay("To", code);
      this.convertCurrency();
    }
    this.renderPopularCurrencies();
  }

  // CUSTOM CURRENCY DROPDOWNS (searchable, flag + name + code)

  // Render the <li> options for one dropdown ("From" or "To"), optionally filtered
  buildCurrencyDropdownList(prefix, codes, selectedCode, filterQuery) {
    const listEl = this.dom[`currency${prefix}List`];
    if (!listEl) return;

    const q = (filterQuery || "").trim().toLowerCase();
    const filtered = q
      ? codes.filter((code) => {
          const meta = CURRENCY_META[code] || { name: code };
          return (
            code.toLowerCase().includes(q) ||
            meta.name.toLowerCase().includes(q)
          );
        })
      : codes;

    if (!filtered.length) {
      listEl.innerHTML =
        '<li class="currency-dropdown-empty">No currencies match your search</li>';
      return;
    }

    listEl.innerHTML = filtered
      .map((code) => {
        const meta = CURRENCY_META[code] || { name: code, flag: "" };
        const flagImg = meta.flag
          ? `<img class="flag" src="https://flagcdn.com/w40/${meta.flag}.png" alt="${code}" loading="lazy">`
          : `<i class="fa-solid fa-coins flag" style="width:22px;height:16px;color:var(--slate-300);"></i>`;
        return `
          <li class="currency-dropdown-item${code === selectedCode ? " active" : ""}" data-code="${code}" role="option">
            ${flagImg}
            <span class="name">${escapeHtml(meta.name)}</span>
            <span class="code">${code}</span>
          </li>`;
      })
      .join("");
  }

  // Update the closed trigger's flag + label to reflect the selected currency
  updateCurrencyDropdownDisplay(prefix, code) {
    const flagEl = this.dom[`currency${prefix}Flag`];
    const labelEl = this.dom[`currency${prefix}Label`];
    if (!flagEl || !labelEl) return;

    const meta = CURRENCY_META[code];
    if (!code || !meta) {
      flagEl.innerHTML = `<i class="fa-solid fa-coins"></i>`;
      labelEl.textContent = "Select Currency";
      labelEl.classList.add("placeholder");
      return;
    }

    flagEl.innerHTML = meta.flag
      ? `<img src="https://flagcdn.com/w40/${meta.flag}.png" alt="${code}" loading="lazy">`
      : `<i class="fa-solid fa-coins"></i>`;
    labelEl.textContent = `${code} - ${meta.name}`;
    labelEl.classList.remove("placeholder");
  }

  // Select a currency from a dropdown: sync the hidden <select>, dispatch change, refresh UI
  selectCurrencyOption(prefix, code) {
    const hiddenSelect =
      prefix === "From" ? this.dom.currencyFrom : this.dom.currencyTo;
    if (!hiddenSelect) return;
    hiddenSelect.value = code;
    this.updateCurrencyDropdownDisplay(prefix, code);
    hiddenSelect.dispatchEvent(new Event("change", { bubbles: true }));
  }

  bindCurrencyDropdownsUi() {
    ["From", "To"].forEach((prefix) => {
      const dropdown = this.dom[`currency${prefix}Dropdown`];
      const trigger = this.dom[`currency${prefix}Trigger`];
      const panel = this.dom[`currency${prefix}Panel`];
      const search = this.dom[`currency${prefix}Search`];
      const list = this.dom[`currency${prefix}List`];
      if (!dropdown || !trigger || !panel) return;

      const closeAllOthers = () => {
        ["From", "To"].forEach((p) => {
          if (p === prefix) return;
          const other = this.dom[`currency${p}Dropdown`];
          const otherPanel = this.dom[`currency${p}Panel`];
          if (other) other.classList.remove("open");
          if (otherPanel) otherPanel.classList.add("hidden");
        });
      };

      const open = () => {
        closeAllOthers();
        dropdown.classList.add("open");
        panel.classList.remove("hidden");
        trigger.setAttribute("aria-expanded", "true");
        if (search) {
          search.value = "";
          const codes = Object.keys(CURRENCY_META).sort();
          const hiddenSelect =
            prefix === "From" ? this.dom.currencyFrom : this.dom.currencyTo;
          this.buildCurrencyDropdownList(prefix, codes, hiddenSelect?.value);
          search.focus();
        }
      };
      const close = () => {
        dropdown.classList.remove("open");
        panel.classList.add("hidden");
        trigger.setAttribute("aria-expanded", "false");
      };

      trigger.addEventListener("click", () => {
        const isOpen = dropdown.classList.contains("open");
        if (isOpen) close();
        else open();
      });

      if (search) {
        search.addEventListener("input", () => {
          const codes = Object.keys(CURRENCY_META).sort();
          const hiddenSelect =
            prefix === "From" ? this.dom.currencyFrom : this.dom.currencyTo;
          this.buildCurrencyDropdownList(
            prefix,
            codes,
            hiddenSelect?.value,
            search.value,
          );
        });
      }

      if (list) {
        list.addEventListener("click", (e) => {
          const item = e.target.closest(".currency-dropdown-item[data-code]");
          if (!item) return;
          this.selectCurrencyOption(prefix, item.dataset.code);
          close();
        });
      }

      document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) close();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") close();
      });
    });
  }

  // Small amounts need more decimal places to look right (e.g. 0.0034),
  // while big amounts only need 2 (e.g. 1,250.00).
  formatCurrencyNumber(value) {
    const absoluteValue = Math.abs(value);

    let decimals;
    if (absoluteValue !== 0 && absoluteValue < 1) {
      decimals = 4;
    } else if (absoluteValue < 10) {
      decimals = 3;
    } else {
      decimals = 2;
    }

    return value.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  async convertCurrency() {
    const { currencyAmount, currencyFrom, currencyTo, currencyResult } =
      this.dom;
    if (!currencyAmount || !currencyFrom || !currencyTo || !currencyResult)
      return;

    const amount = parseFloat(currencyAmount.value);
    const from = currencyFrom.value;
    const to = currencyTo.value;

    if (isNaN(amount) || amount < 0) {
      currencyResult.innerHTML = `
        <div class="exchange-rate-info">
          <p>Please enter a valid amount</p>
        </div>
      `;
      return;
    }

    currencyResult.style.opacity = "0.6";

    try {
      let rate = 1;
      let lastUpdated = null;

      if (from === to) {
        rate = 1;
      } else {
        const data = await this.api.getExchangeRates(from);
        if (!data || !data.rates || typeof data.rates[to] !== "number") {
          throw new Error("Rate unavailable");
        }
        rate = data.rates[to];
        lastUpdated = data.time_last_update_utc;
      }

      const result = amount * rate;
      const updatedLabel = lastUpdated
        ? new Date(lastUpdated).toLocaleString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          })
        : "just now";

      // Show more decimal places for small exchange rates so they don't round to 0.
      let rateDecimals;
      if (rate < 1) {
        rateDecimals = 6;
      } else if (rate < 10) {
        rateDecimals = 4;
      } else {
        rateDecimals = 2;
      }

      currencyResult.innerHTML = `
        <div class="conversion-display">
          <div class="conversion-from">
            <span class="amount">${this.formatCurrencyNumber(amount)}</span>
            <span class="currency-code">${from}</span>
          </div>
          <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
          <div class="conversion-to">
            <span class="amount">${this.formatCurrencyNumber(result)}</span>
            <span class="currency-code">${to}</span>
          </div>
        </div>
        <div class="exchange-rate-info">
          <p>1 ${from} = ${rate.toFixed(rateDecimals)} ${to}</p>
          <small>Last updated: ${updatedLabel}</small>
        </div>
      `;
    } catch (err) {
      console.warn("[Wanderlust] Currency conversion failed:", err);
      currencyResult.innerHTML = `
        <div class="exchange-rate-info">
          <p><i class="fa-solid fa-triangle-exclamation"></i> Could not fetch exchange rates. Please try again.</p>
        </div>
      `;
    } finally {
      currencyResult.style.opacity = "1";
    }
  }

  async renderPopularCurrencies() {
    const el = this.dom.popularCurrencies;
    if (!el || !this.dom.currencyFrom) return;
    const base = this.dom.currencyFrom.value || "USD";

    el.innerHTML = Array(POPULAR_CURRENCY_CODES.length)
      .fill(0)
      .map(
        () => `
        <div class="popular-currency-card skeleton">
          <div class="rate"><i class="fa-solid fa-circle-notch fa-spin"></i></div>
        </div>`,
      )
      .join("");

    try {
      const data = await this.api.getExchangeRates(base);
      const codes = POPULAR_CURRENCY_CODES.filter((c) => c !== base);
      el.innerHTML = codes
        .map((code) => {
          const meta = CURRENCY_META[code] || { name: code, flag: "" };
          const rate = data.rates && data.rates[code];
          const rateLabel =
            typeof rate === "number" ? rate.toFixed(rate < 1 ? 4 : 2) : "—";
          return `
            <div class="popular-currency-card">
              <img src="${this.flagUrl(meta.flag)}" alt="${code}" class="flag">
              <div class="info"><div class="code">${code}</div><div class="name">${escapeHtml(meta.name)}</div></div>
              <div class="rate">${rateLabel}</div>
            </div>
          `;
        })
        .join("");
    } catch (err) {
      console.warn("[Wanderlust] Popular currencies failed:", err);
      el.innerHTML = `<p class="detail-extra">Could not load live rates right now.</p>`;
    }
  }

  // MY PLANS

  renderPlans() {
    const el = this.dom.plansContent;
    if (!el) return;

    const all = this.plans.getAll();
    const counts = { all: all.length, holiday: 0, event: 0, longweekend: 0 };
    all.forEach((p) => {
      if (counts[p.type] !== undefined) counts[p.type]++;
    });
    if (this.dom.filterAllCount)
      this.dom.filterAllCount.textContent = counts.all;
    if (this.dom.filterHolidayCount)
      this.dom.filterHolidayCount.textContent = counts.holiday;
    if (this.dom.filterEventCount)
      this.dom.filterEventCount.textContent = counts.event;
    if (this.dom.filterLwCount)
      this.dom.filterLwCount.textContent = counts.longweekend;

    const filtered =
      this.state.plansFilter === "all"
        ? all
        : all.filter((p) => p.type === this.state.plansFilter);

    if (!filtered.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
          <h3>No Saved Plans Yet</h3>
          <p>Start exploring and save holidays, events, or long weekends you like!</p>
          <button class="btn-primary" id="start-exploring-btn" data-goto-dashboard>
            <i class="fa-solid fa-compass"></i> Start Exploring
          </button>
        </div>
      `;
      return;
    }

    const typeMeta = {
      holiday: { icon: "fa-calendar-check", label: "Holiday" },
      event: { icon: "fa-ticket", label: "Event" },
      longweekend: { icon: "fa-umbrella-beach", label: "Long Weekend" },
    };

    el.innerHTML = filtered
      .map((p) => {
        const meta = typeMeta[p.type] || { icon: "fa-heart", label: "Plan" };
        const dateLabel = p.date
          ? new Date(p.date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "";
        return `
          <div class="plan-card">
            <div class="plan-card-type ${p.type}"><i class="fa-solid ${meta.icon}"></i> ${meta.label}</div>
            <h3>${escapeHtml(p.title)}</h3>
            ${p.subtitle ? `<p class="plan-card-subtitle">${escapeHtml(p.subtitle)}</p>` : ""}
            <div class="plan-card-footer">
              <span><i class="fa-regular fa-calendar"></i> ${dateLabel}</span>
              ${p.countryName ? `<span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(p.countryName)}</span>` : ""}
            </div>
            <button class="holiday-action-btn saved" data-remove-plan="${p.id}" title="Remove">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        `;
      })
      .join("");
  }
}

// BOOTSTRAP

document.addEventListener("DOMContentLoaded", () => {
  try {
    window.wanderlustApp = new WanderlustApp();
  } catch (err) {
    console.error("[Wanderlust] Fatal error while starting the app:", err);
  }
});
