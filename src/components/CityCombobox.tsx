import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe2, Loader2, MapPin, Search, X } from 'lucide-react';
import { CITY_ALIAS_MAP, INDIAN_CITY_DIRECTORY } from '../data/indianCities';
import { searchIndianCities, type IndianCitySearchResult } from '../lib/location';

export interface CitySelection {
  name: string;
  state?: string;
  lat?: number;
  lng?: number;
  source: 'preset' | 'manual' | 'all' | 'live';
}

interface CityComboboxProps {
  id?: string;
  value: string;
  onSelect: (selection: CitySelection) => void;
  onTypingChange?: (text: string) => void;
  allowAllOption?: boolean;
  allOptionLabel?: string;
  allowCustomEntry?: boolean;
  required?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
  extraCities?: string[];
}

interface PresetCityOption {
  name: string;
  state: string;
  lat?: number;
  lng?: number;
  aliases: string[];
}

const ALIASES_BY_CANONICAL = new Map<string, string[]>();
for (const [alias, canonical] of Object.entries(CITY_ALIAS_MAP)) {
  const key = canonical.toLowerCase();
  const list = ALIASES_BY_CANONICAL.get(key) ?? [];
  list.push(alias);
  ALIASES_BY_CANONICAL.set(key, list);
}

const SORTED_PRESET_CITIES = [...INDIAN_CITY_DIRECTORY].sort((a, b) =>
  a.name.localeCompare(b.name)
);

export function CityCombobox({
  id = 'city-input',
  value,
  onSelect,
  onTypingChange,
  allowAllOption = false,
  allOptionLabel = 'All Cities (India)',
  allowCustomEntry = true,
  required = false,
  placeholder = 'Search any city, town, or state in India...',
  ariaLabel,
  compact = false,
  extraCities = [],
}: CityComboboxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastTypedRef = useRef<string | null>(null);
  const preventMouseUpClearRef = useRef(false);

  const displayValue = allowAllOption && value === 'All' ? allOptionLabel : value;
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState(displayValue);
  const [isFiltering, setIsFiltering] = useState(false);
  const [liveResults, setLiveResults] = useState<IndianCitySearchResult[]>([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  // Sync external value changes (e.g. GPS detection or Reset), without clobbering active typing
  useEffect(() => {
    const nextDisplay = allowAllOption && value === 'All' ? allOptionLabel : value;
    if (lastTypedRef.current !== null && value === lastTypedRef.current) {
      return;
    }
    lastTypedRef.current = null;
    setQuery(nextDisplay);
    setIsFiltering(false);
  }, [value, allowAllOption, allOptionLabel]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        lastTypedRef.current = null;
        setMenuOpen(false);
        setIsFiltering(false);
        setQuery(allowAllOption && value === 'All' ? allOptionLabel : value);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [value, allowAllOption, allOptionLabel]);

  // Debounced live India-wide city/town search via Nominatim proxy
  useEffect(() => {
    const trimmed = query.trim();
    if (!menuOpen || !isFiltering || trimmed.length < 2) {
      setLiveResults([]);
      setIsSearchingLive(false);
      return;
    }

    const controller = new AbortController();
    setIsSearchingLive(true);
    const timer = window.setTimeout(() => {
      void searchIndianCities(trimmed, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setLiveResults(results);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearchingLive(false);
          }
        });
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, menuOpen, isFiltering]);

  const allPresetEntries = useMemo<PresetCityOption[]>(() => {
    const seen = new Set(SORTED_PRESET_CITIES.map((c) => c.name.toLowerCase()));
    const extras: PresetCityOption[] = extraCities
      .map((name) => name.trim())
      .filter((name) => name.length >= 2 && !seen.has(name.toLowerCase()))
      .map((name) => ({
        name,
        state: 'India',
        aliases: ALIASES_BY_CANONICAL.get(name.toLowerCase()) ?? [],
      }));

    return [
      ...extras,
      ...SORTED_PRESET_CITIES.map((c) => ({
        name: c.name,
        state: c.state,
        lat: c.lat,
        lng: c.lng,
        aliases: ALIASES_BY_CANONICAL.get(c.name.toLowerCase()) ?? [],
      })),
    ].sort((a, b) => a.name.localeCompare(b.name));
  }, [extraCities]);

  const presetMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!isFiltering || !q) {
      return allPresetEntries;
    }

    const scored: Array<{ entry: PresetCityOption; rank: number }> = [];

    for (const entry of allPresetEntries) {
      const nameLower = entry.name.toLowerCase();
      const stateLower = entry.state.toLowerCase();
      const aliasExact = entry.aliases.some((a) => a === q);
      const aliasStarts = entry.aliases.some((a) => a.startsWith(q));
      const aliasContains = entry.aliases.some((a) => a.includes(q));

      let rank = -1;
      if (nameLower === q || aliasExact) rank = 0;
      else if (nameLower.startsWith(q)) rank = 1;
      else if (aliasStarts) rank = 2;
      else if (nameLower.includes(q) || aliasContains) rank = 3;
      else if (stateLower.startsWith(q)) rank = 4;
      else if (stateLower.includes(q)) rank = 5;

      if (rank >= 0) {
        scored.push({ entry, rank });
      }
    }

    scored.sort((a, b) => a.rank - b.rank || a.entry.name.localeCompare(b.entry.name));
    return scored.map((item) => item.entry);
  }, [allPresetEntries, query, isFiltering]);

  const dedupedLiveResults = useMemo(() => {
    const presetKeys = new Set(
      presetMatches.map((item) => `${item.name.toLowerCase()}|${item.state.toLowerCase()}`)
    );
    const presetNames = new Set(presetMatches.map((item) => item.name.toLowerCase()));
    return liveResults.filter(
      (item) =>
        !presetKeys.has(`${item.name.toLowerCase()}|${item.state.toLowerCase()}`) &&
        !presetNames.has(item.name.toLowerCase())
    );
  }, [liveResults, presetMatches]);

  const trimmedQuery = query.trim();
  const hasExactPresetMatch = useMemo(() => {
    const lower = trimmedQuery.toLowerCase();
    return allPresetEntries.some(
      (entry) => entry.name.toLowerCase() === lower || entry.aliases.includes(lower)
    );
  }, [allPresetEntries, trimmedQuery]);

  const handleSelectItem = (selection: CitySelection) => {
    lastTypedRef.current = null;
    setMenuOpen(false);
    setIsFiltering(false);
    setQuery(selection.source === 'all' ? allOptionLabel : selection.name);
    onSelect(selection);
  };

  const handleClear = () => {
    lastTypedRef.current = '';
    setQuery('');
    setIsFiltering(true);
    setMenuOpen(true);
    setLiveResults([]);
    if (onTypingChange) {
      onTypingChange('');
    }
    inputRef.current?.focus();
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search
          className={`pointer-events-none absolute left-3 text-[#667080] ${
            compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          }`}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={menuOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          required={required}
          value={query}
          onFocus={(e) => {
            setMenuOpen(true);
            if (allowAllOption && value === 'All' && query === allOptionLabel) {
              setQuery('');
              setIsFiltering(false);
              return;
            }
            preventMouseUpClearRef.current = true;
            e.currentTarget.select();
          }}
          onMouseUp={(e) => {
            if (preventMouseUpClearRef.current) {
              e.preventDefault();
              preventMouseUpClearRef.current = false;
            }
          }}
          onBlur={() => {
            preventMouseUpClearRef.current = false;
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            lastTypedRef.current = nextVal;
            setQuery(nextVal);
            setIsFiltering(true);
            setMenuOpen(true);
            if (onTypingChange) {
              onTypingChange(nextVal);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              lastTypedRef.current = null;
              setMenuOpen(false);
              setIsFiltering(false);
              setQuery(displayValue);
            } else if (e.key === 'Enter' && menuOpen) {
              e.preventDefault();
              if (presetMatches.length > 0 && isFiltering) {
                const top = presetMatches[0];
                handleSelectItem({
                  name: top.name,
                  state: top.state,
                  lat: top.lat,
                  lng: top.lng,
                  source: 'preset',
                });
              } else if (dedupedLiveResults.length > 0) {
                const topLive = dedupedLiveResults[0];
                handleSelectItem({
                  name: topLive.name,
                  state: topLive.state,
                  lat: topLive.lat,
                  lng: topLive.lng,
                  source: 'live',
                });
              } else if (allowCustomEntry && trimmedQuery.length >= 2) {
                handleSelectItem({ name: trimmedQuery, source: 'manual' });
              }
            }
          }}
          placeholder={placeholder}
          className={`w-full bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl text-[#14181F] placeholder:text-[#667080] focus:outline-none focus:ring-2 focus:ring-[#D9481E] ${
            compact
              ? 'min-h-[42px] pl-8 pr-14 py-1.5 text-xs font-semibold'
              : 'min-h-[44px] pl-9 pr-16 py-2 text-sm'
          }`}
        />

        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {query && (
            <button
              type="button"
              aria-label="Clear city search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#667080] hover:text-[#14181F] hover:bg-[#EFECE4] transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label="Browse all Indian cities"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setMenuOpen((prev) => {
                const next = !prev;
                if (next) setIsFiltering(false);
                return next;
              });
            }}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#464E5B] hover:bg-[#EFECE4] transition-colors"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Indian cities and towns"
          className="absolute z-40 left-0 right-0 min-w-[260px] mt-1.5 max-h-80 overflow-y-auto bg-[#FFFFFF] border border-[#C9C2B4] rounded-xl shadow-xl divide-y divide-[#EFECE4]"
        >
          {/* Sticky Header showing total city coverage */}
          <div className="sticky top-0 z-10 px-3 py-2 bg-[#FCFBF8] border-b border-[#E2DDD3] flex items-center justify-between gap-2 text-[11px] text-[#464E5B]">
            <span className="font-semibold text-[#14181F] truncate">
              {isFiltering && trimmedQuery
                ? `Matches for "${trimmedQuery}"`
                : `All ${allPresetEntries.length}+ Indian Cities (A–Z)`}
            </span>
            <span className="font-mono text-[10px] text-[#667080] flex items-center gap-1 shrink-0">
              {isSearchingLive ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-[#D9481E]" aria-hidden="true" />
                  <span>Searching India...</span>
                </>
              ) : (
                <span>Type any town</span>
              )}
            </span>
          </div>

          {allowAllOption && (!isFiltering || !trimmedQuery) && (
            <button
              type="button"
              role="option"
              aria-selected={value === 'All'}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                handleSelectItem({
                  name: 'All',
                  source: 'all',
                })
              }
              className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between gap-2 transition-colors ${
                value === 'All'
                  ? 'bg-[#14181F] text-white font-semibold'
                  : 'bg-[#FCFBF8] text-[#14181F] hover:bg-[#EFECE4] font-semibold'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{allOptionLabel}</span>
              </span>
              <span className="text-[10px] font-mono uppercase opacity-80">Reset map</span>
            </button>
          )}

          {/* Directory Matches */}
          {presetMatches.map((entry) => {
            const isSelected = value.trim().toLowerCase() === entry.name.toLowerCase();
            return (
              <button
                key={`preset-${entry.name}-${entry.state}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  handleSelectItem({
                    name: entry.name,
                    state: entry.state,
                    lat: entry.lat,
                    lng: entry.lng,
                    source: 'preset',
                  })
                }
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[#FDF0EB] text-[#9E2F10] font-semibold'
                    : 'text-[#14181F] hover:bg-[#FCFBF8]'
                }`}
              >
                <span className="truncate">{entry.name}</span>
                <span className="text-[11px] text-[#667080] shrink-0">{entry.state}</span>
              </button>
            );
          })}

          {/* Live India-wide Places from OpenStreetMap Nominatim */}
          {dedupedLiveResults.length > 0 && (
            <>
              <div className="px-3 py-1.5 bg-[#FCFBF8] text-[10px] font-mono uppercase tracking-[0.06em] text-[#667080]">
                {presetMatches.length > 0
                  ? 'More Indian Towns & Cities Found'
                  : 'Indian Cities & Towns Found'}
              </div>
              {dedupedLiveResults.map((entry) => (
                <button
                  key={`live-${entry.name}-${entry.state}-${entry.lat}`}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    handleSelectItem({
                      name: entry.name,
                      state: entry.state,
                      lat: entry.lat,
                      lng: entry.lng,
                      source: 'live',
                    })
                  }
                  className="w-full text-left px-3 py-2 text-xs text-[#14181F] hover:bg-[#FCFBF8] flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <MapPin className="w-3 h-3 text-[#9E2F10] shrink-0" aria-hidden="true" />
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <span className="text-[11px] text-[#667080] shrink-0">{entry.state}</span>
                </button>
              ))}
            </>
          )}

          {allowCustomEntry && isFiltering && trimmedQuery.length >= 2 && !hasExactPresetMatch && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelectItem({ name: trimmedQuery, source: 'manual' })}
              className="w-full text-left px-3 py-2.5 text-xs font-semibold text-[#9E2F10] bg-[#FDF0EB] hover:bg-[#FCE2D8] flex items-center justify-between gap-2 transition-colors"
            >
              <span className="truncate">Use &ldquo;{trimmedQuery}&rdquo;</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] shrink-0">
                Custom City / Town
              </span>
            </button>
          )}

          {presetMatches.length === 0 && dedupedLiveResults.length === 0 && !isSearchingLive && (
            <div className="px-3 py-3 text-xs text-[#667080]">
              {allowCustomEntry && trimmedQuery.length >= 2
                ? `No preset match — tap "Use ${trimmedQuery}" above or press Enter.`
                : 'Type at least 2 characters to search any city or town across India.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
