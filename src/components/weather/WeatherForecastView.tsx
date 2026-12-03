import React, { useState, useEffect } from 'react';
import {
  Sun,
  Cloud,
  CloudSun,
  CloudRain,
  Wind,
  Droplets,
  Sunrise,
  Sunset,
  Sparkles,
  MapPin,
  Calendar,
  RefreshCw,
  Moon,
  Locate,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Shoot, AppSettings, TempUnit, WeatherConditionCode } from '../../types';
import { getPhotographyWeather, PhotographyWeatherResult } from '../../services/weatherService';

interface WeatherForecastViewProps {
  shoots: Shoot[];
  settings?: AppSettings;
  onUpdateSettings?: (settings: Partial<AppSettings>) => void;
}

export const WeatherForecastView: React.FC<WeatherForecastViewProps> = ({
  shoots,
  settings,
  onUpdateSettings,
}) => {
  const is24h = settings?.timeFormat !== '12h';
  const defaultUnit: TempUnit = settings?.tempUnit || 'C';

  // Persistent location: restore from stored settings, then nearest shoot, then fallback (Requirement 2)
  const initialLocation =
    settings?.selectedCity ||
    shoots[0]?.location ||
    'San Francisco, CA';

  const [selectedLocation, setSelectedLocation] = useState(initialLocation);
  const [selectedShootDate, setSelectedShootDate] = useState<string | undefined>(
    shoots[0]?.dateTime
  );
  const [weatherData, setWeatherData] = useState<PhotographyWeatherResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [unit, setUnit] = useState<TempUnit>(defaultUnit);

  // Geolocation states (Requirement 2)
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

  useEffect(() => {
    if (settings?.tempUnit) {
      setUnit(settings.tempUnit);
    }
  }, [settings?.tempUnit]);

  // Keep selectedLocation in sync if settings.selectedCity changes from another tab/device
  useEffect(() => {
    if (settings?.selectedCity && settings.selectedCity !== selectedLocation) {
      setSelectedLocation(settings.selectedCity);
    }
  }, [settings?.selectedCity]);

  const updateLocationAndPersist = (newLoc: string, dateStr?: string) => {
    setSelectedLocation(newLoc);
    setSelectedShootDate(dateStr);
    onUpdateSettings?.({ selectedCity: newLoc });
  };

  const fetchWeather = async (loc: string, dateStr?: string) => {
    setLoading(true);
    try {
      const data = await getPhotographyWeather(loc, dateStr, is24h);
      setWeatherData(data);
    } catch (e) {
      console.warn('Weather fetch notice:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(selectedLocation, selectedShootDate);
  }, [selectedLocation, selectedShootDate, is24h]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      updateLocationAndPersist(searchQuery.trim(), undefined);
      setSearchQuery('');
    }
  };

  // "Use my location" button logic (Requirement 2)
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoNotice({ message: 'Geolocation is not supported by your browser.', type: 'error' });
      return;
    }

    setIsGeolocating(true);
    setGeoNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          // Free client reverse geocode via BigDataCloud client API (no API key needed)
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
          );
          if (!res.ok) throw new Error('Reverse geocode failed');
          const data = await res.json();
          const city = data.city || data.locality || data.principalSubdivision || 'Current Location';
          const region = data.principalSubdivision || data.countryCode || '';
          const resolvedLocation = region && region !== city ? `${city}, ${region}` : city;

          updateLocationAndPersist(resolvedLocation, undefined);
          setGeoNotice({ message: `Forecast loaded for ${resolvedLocation}`, type: 'success' });
          setTimeout(() => setGeoNotice(null), 3500);
        } catch {
          const coordsFallback = `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`;
          updateLocationAndPersist(coordsFallback, undefined);
          setGeoNotice({ message: `Forecast loaded for (${coordsFallback})`, type: 'success' });
          setTimeout(() => setGeoNotice(null), 3500);
        } finally {
          setIsGeolocating(false);
        }
      },
      (err) => {
        setIsGeolocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoNotice({
            message: 'Location access was denied. You can search by city name or enable location permissions.',
            type: 'error',
          });
        } else {
          setGeoNotice({
            message: 'Could not determine location. Please search for your city directly.',
            type: 'error',
          });
        }
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  const getWeatherIcon = (code: WeatherConditionCode) => {
    switch (code) {
      case 'sunny':
        return <Sun className="w-8 h-8 text-amber-500" />;
      case 'partly-cloudy':
        return <CloudSun className="w-8 h-8 text-amber-500" />;
      case 'cloudy':
        return <Cloud className="w-8 h-8 text-[#5E5E63] dark:text-[#8E8E93]" />;
      case 'rain':
        return <CloudRain className="w-8 h-8 text-sky-500" />;
      case 'windy':
        return <Wind className="w-8 h-8 text-teal-600" />;
      case 'fog':
        return <Cloud className="w-8 h-8 text-[#5E5E63] dark:text-[#8E8E93]" />;
      default:
        return <Sun className="w-8 h-8 text-amber-500" />;
    }
  };

  // User's own photoshoot locations (no sample/demo data, Requirement 4)
  const userShootLocations = Array.from(
    new Set(shoots.map((s) => s.location).filter(Boolean))
  );

  return (
    <div id="weather-forecast-view" className="pb-28 pt-3 max-w-lg mx-auto">
      {/* Header */}
      <div className="px-5 py-2 flex items-center justify-between">
        <div>
          <span className="text-xs font-medium text-[#5E5E63] dark:text-[#8E8E93]">
            Solar &amp; ambient light
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-black dark:text-white mt-0.5 font-display">
            Light &amp; Weather
          </h1>
        </div>

        {/* Temperature Unit Segmented Control */}
        <div className="flex items-center bg-[#EBEBEB] dark:bg-[#1E1E1E] p-1 rounded-full border border-black/[0.08] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setUnit('C')}
            className={`min-h-[36px] min-w-[40px] px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
              unit === 'C'
                ? 'bg-white dark:bg-[#3A3A3C] text-black dark:text-white shadow-xs'
                : 'text-[#5E5E63] dark:text-[#8E8E93] hover:text-black dark:hover:text-white'
            }`}
          >
            °C
          </button>
          <button
            type="button"
            onClick={() => setUnit('F')}
            className={`min-h-[36px] min-w-[40px] px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
              unit === 'F'
                ? 'bg-white dark:bg-[#3A3A3C] text-black dark:text-white shadow-xs'
                : 'text-[#5E5E63] dark:text-[#8E8E93] hover:text-black dark:hover:text-white'
            }`}
          >
            °F
          </button>
        </div>
      </div>

      {/* Location Search Bar + Use My Location Button (Requirement 2) */}
      <div className="px-4 mt-2">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1">
            <MapPin className="w-4 h-4 text-[#5E5E63] dark:text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="weather-search-input"
              type="text"
              placeholder="Search city, studio, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] rounded-2xl pl-10 pr-20 py-2.5 text-xs text-black dark:text-white placeholder:text-[#5E5E63] dark:placeholder:text-[#8E8E93] focus:outline-none focus:border-[#FF2D20] shadow-xs"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 min-h-[32px] rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-semibold active:scale-[0.97] transition-all cursor-pointer"
            >
              Search
            </button>
          </div>

          {/* Use My Location button (Requirement 2) */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isGeolocating}
            title="Use my current GPS location"
            aria-label="Use my location"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-center text-black dark:text-white hover:text-[#FF2D20] hover:border-black/20 dark:hover:border-white/20 shadow-xs active:scale-[0.97] transition-all shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isGeolocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF2D20]" />
            ) : (
              <Locate className="w-4 h-4" />
            )}
          </button>
        </form>

        {/* Geolocation feedback banner */}
        {geoNotice && (
          <div
            className={`mt-2 p-2.5 rounded-xl text-xs flex items-center gap-2 animate-in fade-in duration-150 ${
              geoNotice.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {geoNotice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span className="flex-1">{geoNotice.message}</span>
          </div>
        )}
      </div>

      {/* Shoot Location Pills (if any booked shoots exist) */}
      {userShootLocations.length > 0 && (
        <div className="px-4 mt-2.5 relative">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {userShootLocations.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => updateLocationAndPersist(loc, undefined)}
                className={`shrink-0 px-3.5 py-1.5 min-h-[36px] rounded-full text-xs font-medium transition-all cursor-pointer active:scale-[0.97] ${
                  selectedLocation === loc && !selectedShootDate
                    ? 'bg-black dark:bg-white text-white dark:text-black shadow-xs'
                    : 'bg-[#EBEBEB] dark:bg-[#1E1E1E] text-[#5E5E63] dark:text-[#8E8E93] hover:text-black dark:hover:text-white'
                }`}
              >
                {loc.split(',')[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Shoots Link Dropdown if user has booked shoots */}
      {shoots.length > 0 && (
        <div className="px-4 mt-3">
          <div className="p-3 bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] rounded-[20px] shadow-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#EBEBEB] dark:bg-[#1E1E1E] text-black dark:text-white flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="truncate">
                <p className="text-xs font-semibold text-black dark:text-white truncate">
                  Target Shoot
                </p>
                <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93] truncate">
                  Compute sun &amp; forecast for booked shoots
                </p>
              </div>
            </div>
            <select
              value={selectedLocation}
              onChange={(e) => {
                const targetShoot = shoots.find((s) => s.location === e.target.value);
                updateLocationAndPersist(e.target.value, targetShoot?.dateTime);
              }}
              className="bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08] rounded-xl px-2.5 py-1.5 text-xs text-black dark:text-white font-medium focus:outline-none max-w-[170px] truncate cursor-pointer"
            >
              {shoots.map((s) => (
                <option key={s.id} value={s.location} className="bg-white dark:bg-[#121212] text-black dark:text-white">
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !weatherData && (
        <div className="p-8 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#FF2D20] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93]">Loading forecast &amp; sun times...</p>
        </div>
      )}

      {weatherData && (
        <div className="px-4 mt-4 space-y-3">
          {/* Main Weather Card */}
          <div className="p-5 rounded-[28px] bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] shadow-xs relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-[#5E5E63] dark:text-[#8E8E93] text-xs">
                  <MapPin className="w-3.5 h-3.5 text-[#FF2D20]" />
                  <span className="font-semibold text-black dark:text-white truncate max-w-[200px]">
                    {weatherData.locationName}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight text-black dark:text-white font-mono">
                    {unit === 'F' ? weatherData.temperatureF : weatherData.temperatureC}°
                  </span>
                  <span className="text-xs font-semibold text-[#5E5E63] dark:text-[#8E8E93]">
                    {weatherData.conditionText}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08]">
                {getWeatherIcon(weatherData.conditionCode)}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-black/[0.08] dark:border-white/[0.08] text-xs">
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-[#5E5E63] dark:text-[#8E8E93]" />
                <div>
                  <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] block">Wind</span>
                  <span className="font-mono font-semibold text-black dark:text-white">
                    {weatherData.windSpeedMph} mph
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#5E5E63] dark:text-[#8E8E93]" />
                <div>
                  <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] block">Humidity</span>
                  <span className="font-mono font-semibold text-black dark:text-white">
                    {weatherData.humidity}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[#5E5E63] dark:text-[#8E8E93]" />
                <div>
                  <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] block">Clouds</span>
                  <span className="font-mono font-semibold text-black dark:text-white">
                    {weatherData.cloudCover}%
                  </span>
                </div>
              </div>
            </div>

            {weatherData.notice && (
              <div className="mt-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs leading-snug">
                {weatherData.notice}
              </div>
            )}
          </div>

          {/* Golden Hour & Blue Hour Hero (Requirement 17) */}
          <div className="grid grid-cols-2 gap-3">
            {/* Evening Golden Hour */}
            <div className="p-4 rounded-[28px] bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 relative overflow-hidden">
              <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 mb-1">
                <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  Golden Hour
                </span>
              </div>
              <p className="text-lg font-bold text-amber-950 dark:text-amber-200 font-mono mt-1">
                {weatherData.goldenHourEvening}
              </p>
              <div className="flex items-center gap-1 text-xs text-amber-900 dark:text-amber-300 mt-1">
                <Sunset className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>Sunset: {weatherData.sunsetTime}</span>
              </div>
            </div>

            {/* Blue Hour */}
            <div className="p-4 rounded-[28px] bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60 relative overflow-hidden">
              <div className="flex items-center gap-1.5 text-sky-800 dark:text-sky-400 mb-1">
                <Moon className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                <span className="text-xs font-bold uppercase tracking-wider font-mono">
                  Blue Hour
                </span>
              </div>
              <p className="text-lg font-bold text-sky-950 dark:text-sky-200 font-mono mt-1">
                {weatherData.blueHourEvening}
              </p>
              <div className="flex items-center gap-1 text-xs text-sky-900 dark:text-sky-300 mt-1">
                <Sunrise className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                <span>Sunrise: {weatherData.sunriseTime}</span>
              </div>
            </div>
          </div>

          {/* Morning Solar Window */}
          <div className="p-4 rounded-[28px] bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-[#5E5E63] dark:text-[#8E8E93] block mb-2">
              Morning Solar Schedule
            </span>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-2xl bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08]">
                <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] block">Dawn / First Light</span>
                <span className="font-mono font-bold text-black dark:text-white">
                  {weatherData.dawnTime}
                </span>
              </div>
              <div className="p-2.5 rounded-2xl bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08]">
                <span className="text-xs text-[#5E5E63] dark:text-[#8E8E93] block">Morning Golden Hour</span>
                <span className="font-mono font-bold text-black dark:text-white">
                  {weatherData.goldenHourMorning}
                </span>
              </div>
            </div>
          </div>

          {/* Photography Light Quality Score */}
          <div className="p-4 rounded-[28px] bg-white dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-black dark:text-white">
                Lighting Condition: {weatherData.lightQualityScore}
              </p>
              <p className="text-xs text-[#5E5E63] dark:text-[#8E8E93] mt-0.5">
                Calculated from cloud opacity and direct sun angle.
              </p>
            </div>
            <button
              type="button"
              onClick={() => fetchWeather(selectedLocation, selectedShootDate)}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.08] dark:border-white/[0.08] text-[#5E5E63] dark:text-[#8E8E93] hover:text-black dark:hover:text-white flex items-center justify-center active:scale-95 transition-all shadow-xs cursor-pointer shrink-0"
              title="Refresh forecast"
              aria-label="Refresh forecast"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
