"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, Navigation, Loader2, PenLine } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedTooltip from "@/components/ui/animated-tooltip";

const GOOGLE_PLACES_API_KEY =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

type AddressProvider = "google" | "nominatim";

interface AddressSuggestion {
  provider: AddressProvider;
  display: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  neighbourhood: string;
  lat: number | null;
  lng: number | null;
  placeId?: string;
  placeResourceName?: string;
  secondaryText?: string;
}

interface ParsedAddress {
  full: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  neighbourhood: string;
  lat: number | null;
  lng: number | null;
}

interface AddressInputProps {
  name: string;
  neighbourhoodName?: string;
  latName?: string;
  lngName?: string;
  required?: boolean;
  defaultValue?: string;
  defaultNeighbourhood?: string;
  defaultLat?: number | null;
  defaultLng?: number | null;
  onAddressChange?: (parsed: ParsedAddress | null) => void;
}

function createParsedAddress(address: Partial<ParsedAddress>): ParsedAddress {
  return {
    full: address.full ?? "",
    street: address.street ?? "",
    city: address.city ?? "",
    state: address.state ?? "",
    zip: address.zip ?? "",
    neighbourhood: address.neighbourhood ?? "",
    lat: address.lat ?? null,
    lng: address.lng ?? null,
  };
}

function readGoogleComponent(
  components: Array<{
    longText?: string;
    shortText?: string;
    long_name?: string;
    short_name?: string;
    types?: string[];
  }>,
  types: string[],
  variant: "long" | "short" = "long"
) {
  const component = components.find((item) =>
    types.some((type) => item.types?.includes(type))
  );

  if (!component) return "";
  if (variant === "short") {
    return component.shortText ?? component.short_name ?? component.longText ?? component.long_name ?? "";
  }

  return component.longText ?? component.long_name ?? component.shortText ?? component.short_name ?? "";
}

async function searchWithGoogle(
  value: string,
  sessionToken: string,
  signal?: AbortSignal
) {
  const response = await fetch(
    "https://places.googleapis.com/v1/places:autocomplete",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask":
          "suggestions.placePrediction.place,suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.text.text",
      },
      body: JSON.stringify({
        input: value,
        languageCode: "en",
        regionCode: "US",
        includedRegionCodes: ["us"],
        sessionToken,
      }),
      signal,
    }
  );

  if (!response.ok) {
    throw new Error("google_autocomplete_failed");
  }

  const data = (await response.json()) as {
    suggestions?: Array<{
      placePrediction?: {
        place?: string;
        placeId?: string;
        text?: { text?: string };
        structuredFormat?: {
          mainText?: { text?: string };
          secondaryText?: { text?: string };
        };
      };
    }>;
  };

  return (data.suggestions ?? [])
    .map((suggestion) => {
      const prediction = suggestion.placePrediction;
      if (!prediction) return null;

      const main =
        prediction.structuredFormat?.mainText?.text ??
        prediction.text?.text ??
        "";
      const secondary =
        prediction.structuredFormat?.secondaryText?.text ?? "";

      return {
        provider: "google" as const,
        display: [main, secondary].filter(Boolean).join(", "),
        street: main,
        city: "",
        state: "",
        zip: "",
        neighbourhood: "",
        lat: null,
        lng: null,
        placeId: prediction.placeId,
        placeResourceName:
          prediction.place ??
          (prediction.placeId ? `places/${prediction.placeId}` : undefined),
        secondaryText: secondary,
      };
    })
    .filter(Boolean) as AddressSuggestion[];
}

async function fetchGooglePlaceDetails(
  suggestion: AddressSuggestion,
  sessionToken: string
) {
  const resource =
    suggestion.placeResourceName ??
    (suggestion.placeId ? `places/${suggestion.placeId}` : null);

  if (!resource) {
    return suggestion;
  }

  const response = await fetch(
    `https://places.googleapis.com/v1/${resource}?languageCode=en&regionCode=US&sessionToken=${encodeURIComponent(
      sessionToken
    )}`,
    {
      headers: {
        "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask":
          "formattedAddress,addressComponents,location,shortFormattedAddress",
      },
    }
  );

  if (!response.ok) {
    throw new Error("google_place_details_failed");
  }

  const data = (await response.json()) as {
    formattedAddress?: string;
    shortFormattedAddress?: string;
    location?: { latitude?: number; longitude?: number };
    addressComponents?: Array<{
      longText?: string;
      shortText?: string;
      long_name?: string;
      short_name?: string;
      types?: string[];
    }>;
  };

  const components = data.addressComponents ?? [];
  const streetNumber = readGoogleComponent(components, ["street_number"]);
  const route = readGoogleComponent(components, ["route"]);
  const city = readGoogleComponent(components, [
    "locality",
    "postal_town",
    "sublocality_level_1",
    "administrative_area_level_2",
  ]);
  const state = readGoogleComponent(
    components,
    ["administrative_area_level_1"],
    "short"
  );
  const zip = readGoogleComponent(components, ["postal_code"]);
  const neighbourhood =
    readGoogleComponent(components, [
      "neighborhood",
      "sublocality_level_1",
      "sublocality",
    ]) || city;
  const street = [streetNumber, route].filter(Boolean).join(" ");

  return {
    ...suggestion,
    display:
      data.shortFormattedAddress ??
      data.formattedAddress ??
      suggestion.display,
    street,
    city,
    state,
    zip,
    neighbourhood,
    lat: data.location?.latitude ?? null,
    lng: data.location?.longitude ?? null,
  };
}

async function searchWithNominatim(value: string, signal?: AbortSignal) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&countrycodes=us&limit=6&addressdetails=1&dedupe=1&q=${encodeURIComponent(
      value
    )}`,
    {
      headers: { "Accept-Language": "en" },
      signal,
    }
  );

  if (!response.ok) {
    throw new Error("nominatim_search_failed");
  }

  const data = (await response.json()) as Array<Record<string, unknown>>;

  return data
    .map((item) => {
      const addr = (item.address ?? {}) as Record<string, string>;
      const road = addr.road ?? addr.pedestrian ?? addr.cycleway ?? "";
      const houseNumber = addr.house_number ?? "";
      const city = addr.city ?? addr.town ?? addr.village ?? addr.county ?? "";
      const state = addr.state ?? "";
      const zip = addr.postcode ?? "";
      const neighbourhood =
        addr.suburb ?? addr.neighbourhood ?? addr.quarter ?? city;
      const street = [houseNumber, road].filter(Boolean).join(" ");

      return {
        provider: "nominatim" as const,
        display: [street, city, state, zip].filter(Boolean).join(", "),
        street,
        city,
        state,
        zip,
        neighbourhood,
        lat: item.lat != null ? Number(item.lat) : null,
        lng: item.lon != null ? Number(item.lon) : null,
      };
    })
    .sort((left, right) => {
      const leftScore =
        (left.street ? 2 : 0) + (left.zip ? 1 : 0) + (left.city ? 1 : 0);
      const rightScore =
        (right.street ? 2 : 0) + (right.zip ? 1 : 0) + (right.city ? 1 : 0);
      return rightScore - leftScore;
    });
}

export default function AddressInput({
  name,
  neighbourhoodName = "salon_neighbourhood",
  latName,
  lngName,
  required,
  defaultValue,
  defaultNeighbourhood,
  defaultLat,
  defaultLng,
  onAddressChange,
}: AddressInputProps) {
  const initialSelectedAddress = defaultValue
    ? createParsedAddress({
        full: defaultValue,
        neighbourhood: defaultNeighbourhood ?? "",
        lat: defaultLat ?? null,
        lng: defaultLng ?? null,
      })
    : null;

  const [mode, setMode] = useState<"search" | "manual">("search");
  const [query, setQuery] = useState(defaultValue ?? "");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<ParsedAddress | null>(
    initialSelectedAddress
  );
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [neighbourhood, setNeighbourhood] = useState(
    defaultNeighbourhood ?? ""
  );
  const [lat, setLat] = useState<number | null>(defaultLat ?? null);
  const [lng, setLng] = useState<number | null>(defaultLng ?? null);
  const [detecting, setDetecting] = useState(false);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  const providerLabel = GOOGLE_PLACES_API_KEY
    ? "Google-powered suggestions"
    : "Address suggestions";
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const googleSessionTokenRef = useRef(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Date.now())
  );

  const fullAddress =
    mode === "search"
      ? selectedAddress?.full ?? ""
      : [street, city, state, zip].filter(Boolean).join(", ");

  const isValid =
    mode === "search"
      ? selectedAddress !== null && selectedAddress.full.trim().length > 5
      : street.trim().length > 3 && city.trim().length > 1 && state.trim().length > 0;

  const notifyParent = useCallback(
    (valid: boolean) => {
      if (!valid) {
        onAddressChange?.(null);
        return;
      }

      if (mode === "search" && selectedAddress) {
        onAddressChange?.(
          createParsedAddress({
            ...selectedAddress,
            neighbourhood: neighbourhood || selectedAddress.neighbourhood,
            lat,
            lng,
          })
        );
        return;
      }

      onAddressChange?.(
        createParsedAddress({
          full: [street, city, state, zip].filter(Boolean).join(", "),
          street,
          city,
          state,
          zip,
          neighbourhood,
          lat,
          lng,
        })
      );
    },
    [city, lat, lng, mode, neighbourhood, onAddressChange, selectedAddress, state, street, zip]
  );

  useEffect(() => {
    notifyParent(isValid && neighbourhood.trim().length > 0);
  }, [isValid, neighbourhood, notifyParent]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  async function performSearch(value: string) {
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }

    const controller = new AbortController();
    searchAbortRef.current = controller;

    try {
      const results = GOOGLE_PLACES_API_KEY
        ? await searchWithGoogle(
            value,
            googleSessionTokenRef.current,
            controller.signal
          )
        : await searchWithNominatim(value, controller.signal);

      setSuggestions(results);
      setShowSuggestions(results.length > 0);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setSearching(false);
    }
  }

  function handleSearchInput(value: string) {
    setQuery(value);
    setSelectedAddress(null);
    setLat(null);
    setLng(null);

    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (value.trim().length < 3) {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      setSearching(false);
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setSearching(true);
    searchTimer.current = setTimeout(() => {
      void performSearch(value);
    }, GOOGLE_PLACES_API_KEY ? 220 : 360);
  }

  async function selectSuggestion(suggestion: AddressSuggestion) {
    try {
      const resolvedSuggestion =
        suggestion.provider === "google"
          ? await fetchGooglePlaceDetails(
              suggestion,
              googleSessionTokenRef.current
            )
          : suggestion;

      const full =
        resolvedSuggestion.display ||
        [
          resolvedSuggestion.street,
          resolvedSuggestion.city,
          resolvedSuggestion.state,
          resolvedSuggestion.zip,
        ]
          .filter(Boolean)
          .join(", ");

      const parsedAddress = createParsedAddress({
        full,
        street: resolvedSuggestion.street,
        city: resolvedSuggestion.city,
        state: resolvedSuggestion.state,
        zip: resolvedSuggestion.zip,
        neighbourhood:
          resolvedSuggestion.neighbourhood || resolvedSuggestion.city,
        lat: resolvedSuggestion.lat,
        lng: resolvedSuggestion.lng,
      });

      setQuery(full);
      setSelectedAddress(parsedAddress);
      setNeighbourhood(parsedAddress.neighbourhood);
      setLat(parsedAddress.lat);
      setLng(parsedAddress.lng);
      setShowSuggestions(false);

      googleSessionTokenRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now());
    } catch {
      setDetectionError(
        "We could not confirm that address. Try another suggestion or enter it manually."
      );
    }
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      setDetectionError("Geolocation is not supported by your browser.");
      return;
    }

    setDetecting(true);
    setDetectionError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            { headers: { "Accept-Language": "en" } }
          );

          if (!response.ok) {
            throw new Error("reverse_geocode_failed");
          }

          const data = (await response.json()) as {
            address?: Record<string, string>;
          };
          const addr = data.address ?? {};
          const road = addr.road ?? addr.pedestrian ?? "";
          const houseNumber = addr.house_number ?? "";
          const nextCity =
            addr.city ?? addr.town ?? addr.village ?? addr.county ?? "";
          const nextState = addr.state ?? "";
          const nextZip = addr.postcode ?? "";
          const nextNeighbourhood =
            addr.suburb ?? addr.neighbourhood ?? addr.quarter ?? nextCity;
          const nextStreet = [houseNumber, road].filter(Boolean).join(" ");
          const full = [
            nextStreet,
            nextCity,
            nextState,
            nextZip,
          ]
            .filter(Boolean)
            .join(", ");

          if (mode === "search") {
            setQuery(full);
            setSelectedAddress(
              createParsedAddress({
                full,
                street: nextStreet,
                city: nextCity,
                state: nextState,
                zip: nextZip,
                neighbourhood: nextNeighbourhood,
                lat: latitude,
                lng: longitude,
              })
            );
          } else {
            setStreet(nextStreet);
            setCity(nextCity);
            setState(nextState);
            setZip(nextZip);
          }

          setNeighbourhood(nextNeighbourhood);
          setLat(latitude);
          setLng(longitude);
        } catch {
          setDetectionError(
            "We could not detect your address. Please enter it manually."
          );
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetecting(false);
        setDetectionError(
          "Location access was denied. Please enter your address manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  function switchToManual() {
    setMode("manual");

    if (selectedAddress) {
      setStreet(selectedAddress.street);
      setCity(selectedAddress.city);
      setState(selectedAddress.state);
      setZip(selectedAddress.zip);
    }
  }

  function switchToSearch() {
    setMode("search");

    if (street || city) {
      const nextFull = [street, city, state, zip].filter(Boolean).join(", ");
      setQuery(nextFull);
      setSelectedAddress(
        createParsedAddress({
          full: nextFull,
          street,
          city,
          state,
          zip,
          neighbourhood,
          lat,
          lng,
        })
      );
    }
  }

  const fieldClass =
    "h-10 w-full rounded-xl border border-[#DCE8F1] bg-slate-50 px-4 text-[13px] text-[#1a2332] placeholder:text-[#92A0AD] transition-colors duration-200 focus:border-[#1a2332]/16 focus:bg-white focus:outline-none";

  return (
    <div className="space-y-4">
      <input type="hidden" name={name} value={fullAddress} />
      <input type="hidden" name={neighbourhoodName} value={neighbourhood} />
      {latName && <input type="hidden" name={latName} value={lat ?? ""} />}
      {lngName && <input type="hidden" name={lngName} value={lng ?? ""} />}

      {mode === "search" && (
        <div ref={containerRef}>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px] text-[#6B7786]">
            <label className="font-medium text-[#1a2332]">
              Business address
            </label>
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#1a2332]/35">
              {providerLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0AF]" />
              <input
                type="text"
                value={query}
                onChange={(event) => handleSearchInput(event.target.value)}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                required={required}
                placeholder="Search for your business address"
                className={`h-11 w-full rounded-xl border bg-slate-50 pl-11 pr-4 text-[13px] text-[#1a2332] placeholder:text-[#92A0AD] transition-colors duration-200 focus:bg-white focus:outline-none ${
                  query.length > 2 && !selectedAddress
                    ? "border-[#D8E2EA]"
                    : "border-[#DCE8F1] focus:border-[#1a2332]/16"
                }`}
              />
              {searching && (
                <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#8EA0AF]" />
              )}
            </div>
            <AnimatedTooltip content="Detect my location">
              <button
                type="button"
                onClick={detectLocation}
                disabled={detecting}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F1] bg-white text-[#8EA0AF] transition-colors hover:bg-[#F6F9FC] hover:text-[#1a2332] disabled:opacity-50"
              >
                {detecting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="h-4 w-4" />
                )}
              </button>
            </AnimatedTooltip>
            <AnimatedTooltip content="Enter manually">
              <button
                type="button"
                onClick={switchToManual}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F1] bg-white text-[#8EA0AF] transition-colors hover:bg-[#F6F9FC] hover:text-[#1a2332]"
              >
                <PenLine className="h-4 w-4" />
              </button>
            </AnimatedTooltip>
          </div>

          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="mt-2 max-h-[260px] overflow-y-auto rounded-xl border border-[#DCE8F1] bg-white p-2 shadow-[0_12px_24px_rgba(26,35,50,0.07)]"
              >
                {suggestions.map((suggestion, index) => (
                  <button
                    key={`${suggestion.display}-${index}`}
                    type="button"
                    onClick={() => void selectSuggestion(suggestion)}
                    className="flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-[#F6F9FC]"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F6F9FC]">
                      <MapPin className="h-4 w-4 text-[#7C8B99]" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#1a2332]">
                        {suggestion.street || suggestion.display}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#7C8B99]">
                        {suggestion.secondaryText ||
                          [suggestion.city, suggestion.state, suggestion.zip]
                            .filter(Boolean)
                            .join(", ")}
                      </p>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {query.length > 2 &&
            !selectedAddress &&
            !searching &&
            suggestions.length === 0 && (
              <p className="mt-2 text-[12px] text-[#B76100]">
                No address matches yet. Try a more specific search or switch to manual entry.
              </p>
            )}

          <p className="mt-2 text-[11px] text-[#7C8B99]">
            Stored securely. Only your neighbourhood appears publicly.
          </p>
        </div>
      )}

      {mode === "manual" && (
        <div className="space-y-3">
          <label className="block text-[13px] font-medium text-[#1a2332]">
            Business address
          </label>
          <input
            type="text"
            value={street}
            onChange={(event) => setStreet(event.target.value)}
            required={required}
            placeholder="Street address"
            className={fieldClass}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2">
              <input
                type="text"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                required={required}
                placeholder="City"
                className={fieldClass}
              />
            </div>
            <input
              type="text"
              value={state}
              onChange={(event) => setState(event.target.value)}
              required={required}
              placeholder="State"
              className={fieldClass}
            />
            <input
              type="text"
              value={zip}
              onChange={(event) => setZip(event.target.value)}
              placeholder="ZIP code"
              className={fieldClass}
            />
          </div>
          <p className="text-[11px] text-[#7C8B99]">
            Stored securely. Only your neighbourhood appears publicly.
          </p>
        </div>
      )}

      {mode === "manual" && (
        <button
          type="button"
          onClick={switchToSearch}
          className="flex items-center gap-1.5 text-[12px] font-medium text-[#6B7786] transition-colors hover:text-[#1a2332]"
        >
          <MapPin className="h-3.5 w-3.5" />
          Search for address instead
        </button>
      )}

      {detectionError && (
        <p className="text-[12px] text-[#B76100]">{detectionError}</p>
      )}

      <div>
        <label className="mb-1.5 block text-[13px] font-medium text-[#1a2332]">
          Neighbourhood
        </label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8EA0AF]" />
          <input
            type="text"
            value={neighbourhood}
            onChange={(event) => setNeighbourhood(event.target.value)}
            required={required}
            placeholder="e.g. Old Town, Midtown, Downtown Fort Collins"
            className="h-11 w-full rounded-xl border border-[#DCE8F1] bg-slate-50 pl-11 pr-4 text-[13px] text-[#1a2332] placeholder:text-[#92A0AD] transition-colors duration-200 focus:border-[#1a2332]/16 focus:bg-white focus:outline-none"
          />
        </div>
        <p className="mt-2 text-[11px] leading-[1.7] text-[#7C8B99]">
          This is the area name customers see on your profile instead of your full
          address.
        </p>
      </div>
    </div>
  );
}
