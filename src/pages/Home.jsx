import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { Backpack, Building2, Compass, Headset, MapPin, Menu, Mountain, Trees, UserRound } from "lucide-react";

import AdvancedSearchBar from "../components/AdvancedSearchBar";
import CategoriesBar from "../components/CategoriesBar";
import TripCard from "../components/TripCard";
import TripTabs from "../components/TripTabs";
import HeroSlider from "../components/HeroSlider";
import TestimonialsSlider from "../components/TestimonialsSlider";
import ExploreMoreButton from "../components/ExploreMoreButton";
import PopularDestinations from "../components/PopularDestinations";
import BlogSection from "../components/BlogSection";
import RotatingReviewBadge from "../components/ReviewBadge";
import RotatingBadge from "../components/RotatingBadge";
import FilterDrawer from "../components/FilterDrawer";
import ServicesHighlight from "../components/ServicesHighlight";
import PenguinLoader from "../components/PenguinLoader";

import { inferServiceType } from "../utils/serviceType";
import { useSeo } from "../utils/seo";
import { loadRecentlyViewed } from "../utils/recentlyViewed";

const API = import.meta.env.VITE_API_URL;
const CATEGORY_ORDER = [
  "backpacker",
  "forest",
  "glamping",
  "mountain",
  "bike pillion tour",
  "beach",
  "desert",
  "new year trip",
];

const MOBILE_QUICK_FILTERS = [
  { name: "Nearby", icon: MapPin, filter: { type: "openFilter" } },
  { name: "Forest", icon: Trees, filter: { type: "category", value: "forest" } },
  { name: "Glamping", icon: Compass, filter: { type: "category", value: "glamping" } },
  { name: "Mountain", icon: Mountain, filter: { type: "category", value: "mountain" } },
  { name: "Backpacking", icon: Backpack, filter: { type: "category", value: "backpacker" } },
  { name: "Bangalore", icon: Building2, filter: { type: "region", value: "Bangalore" } },
  { name: "Chennai", icon: Building2, filter: { type: "region", value: "Chennai" } },
];

const LOCATION_QUICK_LINKS = [
  { name: "Kodaikanal", icon: Mountain, to: "/kodaikanal" },
  { name: "Ooty", icon: Compass, to: "/ooty" },
  { name: "Munnar", icon: Trees, to: "/munnar" },
  { name: "Valparai", icon: MapPin, to: "/valparai" },
];
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "918248579662";

function sortTripsForHome(list = []) {
  return [...list].sort((a, b) => {
    const aCategory = String(a?.category || "").toLowerCase();
    const bCategory = String(b?.category || "").toLowerCase();

    const aIndex = CATEGORY_ORDER.indexOf(aCategory);
    const bIndex = CATEGORY_ORDER.indexOf(bCategory);

    const aRank = aIndex === -1 ? 999 : aIndex;
    const bRank = bIndex === -1 ? 999 : bIndex;
    if (aRank !== bRank) return aRank - bRank;

    const aDate = a?.startDate ? new Date(a.startDate).getTime() : 0;
    const bDate = b?.startDate ? new Date(b.startDate).getTime() : 0;
    return bDate - aDate;
  });
}

function normalizeRegion(value) {
  return String(value || "").trim().toLowerCase().replace(/[^a-z]/g, "");
}

function matchesRegion(trip, selectedRegion) {
  const target = normalizeRegion(selectedRegion);
  const aliases = {
    chennai: ["chennai"],
    bangalore: ["bangalore", "bengaluru"],
    bengaluru: ["bangalore", "bengaluru"],
  };
  const accepted = aliases[target] || [target];
  return [trip.city, trip.location]
    .some((value) => accepted.some((candidate) => normalizeRegion(value).includes(candidate)));
}

export default function Home() {
  useSeo({
    title: "Trippolama | Adventure Trips, Camping Stays & Travel Services",
    description:
      "Discover camping stays, backpacking trips, bike tours, guide services, and unique travel experiences with Trippolama.",
    canonical: "https://trippolama.com/",
    jsonLdId: "home-website",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Trippolama",
      url: "https://trippolama.com/",
      potentialAction: {
        "@type": "SearchAction",
        target: "https://trippolama.com/search?location={search_term_string}",
        "query-input": "required name=search_term_string",
      },
    },
  });

  const navigate = useNavigate();
  const [allTrips, setAllTrips] = useState([]);
  const [filteredTrips, setFilteredTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState("");
  const [showLeadCard, setShowLeadCard] = useState(false);
  const [recentViewed, setRecentViewed] = useState([]);
  const [referralSummary, setReferralSummary] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const pkg = await axios.get(`${API}/api/packages`);
        const host = await axios.get(`${API}/api/host/listings/all`);

        const merged = [...pkg.data, ...host.data];

        const ordered = sortTripsForHome(merged);
        setAllTrips(ordered);
        setFilteredTrips(ordered);
      } catch (e) {
        console.log("Error Loading Trips", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("wtc_token");
    if (!token) return;
    (async () => {
      try {
        const res = await axios.get(`${API}/api/auth/referral/summary`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReferralSummary(res.data);
      } catch {
        setReferralSummary(null);
      }
    })();
  }, []);

  useEffect(() => {
    const list = loadRecentlyViewed();
    setRecentViewed(list.slice(0, 4));
  }, []);

  useEffect(() => {
    const optedOut = localStorage.getItem("lead_card_dismissed") === "1";
    if (optedOut) return;
    const timer = setTimeout(() => setShowLeadCard(true), 7000);
    return () => clearTimeout(timer);
  }, []);

  const handleSearch = ({ location }) => {
    if (!location) return setFilteredTrips(allTrips);

    const q = location.toLowerCase();

    const result = allTrips.filter(
      (trip) =>
        inferServiceType(trip) === "general" &&
        (trip.location?.toLowerCase().includes(q) ||
          trip.stayType?.toLowerCase().includes(q))
    );

    setFilteredTrips(sortTripsForHome(result));

    if (!result.length) alert("No results found");
  };

  const handleCategoryFilter = (filter) => {
    let result = [...allTrips];

    if (filter.type === "stayMenu") {
      setIsFilterOpen(true);
      return;
    }

    if (filter.type === "category") {
      result = result.filter(
        (trip) => trip.category?.toLowerCase() === filter.value.toLowerCase()
      );
    }

    if (filter.type === "region") {
      result = result.filter((trip) => matchesRegion(trip, filter.value));
    }

    if (filter.type === "tags") {
      result = result.filter((trip) =>
        trip.tags?.some((tag) => tag.toLowerCase() === filter.value.toLowerCase())
      );
    }

    if (filter.type === "stayType") {
      result = result.filter(
        (trip) => trip.stayType?.toLowerCase() === filter.value.toLowerCase()
      );
    }

    setFilteredTrips(sortTripsForHome(result));

    if (!result.length) alert("No stays found for this category");
  };

  const handleTripTab = (type) => {
    if (type === "all") {
      setFilteredTrips(allTrips);
      return;
    }

    const toDateOnly = (value) => {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return null;
      return new Date(date.getFullYear(), date.getMonth(), date.getDate());
    };

    const today = toDateOnly(new Date());
    if (!today) return setFilteredTrips([]);

    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    const result = allTrips.filter((trip) => {
      const sourceDate =
        trip.startDate ||
        (Array.isArray(trip.availableDates) ? trip.availableDates[0] : null) ||
        trip.availableFrom ||
        null;

      const tripDate = toDateOnly(sourceDate);
      if (!tripDate) return false;

      if (type === "week") {
        return tripDate >= weekStart && tripDate <= weekEnd;
      }

      if (type === "month") {
        return tripDate >= monthStart && tripDate <= monthEnd;
      }

      return false;
    });

    setFilteredTrips(sortTripsForHome(result));

    if (!result.length) alert("No upcoming trips found");
  };

  const handleDrawerApply = (filters) => {
    let result = [...allTrips];

    if (filters.state) {
      result = result.filter(
        (trip) => trip.location?.toLowerCase() === filters.state.toLowerCase()
      );
    }

    if (filters.stayType) {
      result = result.filter(
        (trip) => trip.stayType?.toLowerCase() === filters.stayType.toLowerCase()
      );
    }

    if (filters.theme) {
      result = result.filter(
        (trip) => trip.category?.toLowerCase() === filters.theme.toLowerCase()
      );
    }

    if (filters.activity) {
      result = result.filter((trip) =>
        trip.tags?.some(
          (tag) => tag.toLowerCase() === filters.activity.toLowerCase()
        )
      );
    }

    if (filters.date) {
      result = result.filter(
        (trip) => new Date(trip.startDate) >= new Date(filters.date)
      );
    }

    if (filters.instant) {
      result = result.filter((trip) => trip.instantBooking);
    }

    setFilteredTrips(sortTripsForHome(result));
    setIsFilterOpen(false);

    if (!result.length) alert("No matching stays found");
  };

  const handleMobileSearch = (e) => {
    e.preventDefault();
    handleSearch({ location: mobileSearch });
  };

  const handleMobileQuickFilter = (filter) => {
    if (filter.type === "openFilter") {
      setIsFilterOpen(true);
      return;
    }

    handleCategoryFilter(filter);
  };

  const featuredTrips = useMemo(() => {
    const maxItems = 6;
    const preview = filteredTrips.slice(0, maxItems);
    const requiredTypes = ["guide", "bike"];

    const requiredTrips = requiredTypes
      .map((type) => filteredTrips.find((trip) => inferServiceType(trip) === type))
      .filter(Boolean);

    const uniqueIds = new Set();
    const selected = [];

    requiredTrips.forEach((trip) => {
      if (!uniqueIds.has(trip._id)) {
        uniqueIds.add(trip._id);
        selected.push(trip);
      }
    });

    preview.forEach((trip) => {
      if (selected.length >= maxItems) return;
      if (!uniqueIds.has(trip._id)) {
        uniqueIds.add(trip._id);
        selected.push(trip);
      }
    });

    // Fallback: if required types were not found in the first 6, still keep the order
    if (selected.length < maxItems) {
      filteredTrips.forEach((trip) => {
        if (selected.length >= maxItems) return;
        if (!uniqueIds.has(trip._id)) {
          uniqueIds.add(trip._id);
          selected.push(trip);
        }
      });
    }

    return selected.slice(0, maxItems);
  }, [filteredTrips]);

  const trustStats = useMemo(() => {
    const destinations = new Set(
      allTrips
        .map((trip) => String(trip.location || "").trim().toLowerCase())
        .filter(Boolean)
    );
    return {
      trips: allTrips.length,
      destinations: destinations.size,
      rating: "4.8/5",
    };
  }, [allTrips]);

  const openWhatsappLead = () => {
    const msg =
      "Hi Trippolama, share your best upcoming weekend packages and offers.";
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  return (
    <div className="w-full overflow-x-hidden pb-20 md:pb-0">
      <section className="md:hidden px-3 pt-3">
        <div className="rounded-[26px] border border-slate-200 bg-white px-3 py-3 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
          <form onSubmit={handleMobileSearch} className="flex items-center rounded-full border border-slate-300 bg-slate-50 px-3 py-2.5">
            <MapPin size={17} className="shrink-0 text-slate-500" />
            <input
              type="text"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="Search your destination"
              className="ml-2 w-full bg-transparent text-sm font-medium text-slate-700 outline-none placeholder:text-slate-500"
            />
          </form>

          <div className="mt-4 flex gap-3 overflow-x-auto pb-1 scrollbar-hide">
            {MOBILE_QUICK_FILTERS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => handleMobileQuickFilter(item.filter)}
                  className="min-w-[84px] rounded-2xl border border-slate-200 bg-white px-2 py-2 text-center shadow-sm"
                >
                  <Icon size={18} className="mx-auto text-slate-700" />
                  <p className="mt-1 text-xs font-semibold text-slate-700">{item.name}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between px-1">
          <h2 className="text-3xl font-semibold text-slate-900">Trending Community Trips</h2>
          <Link to="/trips" className="text-sm font-semibold text-orange-500">
            View All
          </Link>
        </div>
      </section>

      <section className="relative h-[68vh] w-full overflow-hidden md:h-[85vh]">
        <HeroSlider />

        <div className="absolute inset-0 bg-black/30" />

        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-white">
          <h1 className="text-3xl font-bold drop-shadow-md md:text-6xl">
            Camping in India
          </h1>

          <h2 className="mt-2 text-xl font-semibold drop-shadow-md md:text-4xl">
            Made Easy & Safe
          </h2>

          <div className="mt-5 md:block">
            <RotatingBadge />
          </div>

          <div className="absolute right-10 top-10 hidden md:block">
            <RotatingReviewBadge />
          </div>
        </div>

        <div className="absolute bottom-5 hidden w-full px-4 md:bottom-14 md:block md:px-6">
          <div className="mx-auto mt-8 max-w-4xl">
            <AdvancedSearchBar trips={allTrips} onSearch={handleSearch} />
          </div>
        </div>
      </section>

      <div className="hidden md:block">
        <CategoriesBar
          onCategorySelect={handleCategoryFilter}
          onOpenFilter={() => setIsFilterOpen(true)}
        />
      </div>

      <div className="hidden md:block">
        <TripTabs onTabSelect={handleTripTab} />
      </div>

      <section className="mx-auto max-w-7xl px-3 py-6 md:px-5">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Browse by location</h2>
            <p className="text-sm text-slate-500">
              Quick access to Kodaikanal, Ooty, Munnar and Valparai packages.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/packages")}
            className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            View All Packages
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LOCATION_QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => navigate(item.to)}
                className="group rounded-3xl border border-slate-200 bg-white px-4 py-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-orange-500">
                  <Icon size={22} />
                </div>
                <p className="mt-4 text-lg font-semibold text-slate-900">{item.name}</p>
                <p className="mt-1 text-sm text-slate-500">Location wise packages</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-3 py-6 md:px-5 md:py-12">
        <h2 className="mb-6 hidden text-2xl font-semibold md:block">Featured Trips</h2>

        {loading ? (
          <PenguinLoader message="Loading trips..." />
        ) : (
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:gap-8 md:overflow-visible md:pb-0 md:snap-none md:grid-cols-2 lg:grid-cols-3">
            {featuredTrips.length ? (
              featuredTrips.map((trip) => (
                <div key={trip._id} className="min-w-[82%] snap-start md:min-w-0">
                  <TripCard trip={trip} />
                </div>
              ))
            ) : (
              <p>No results found</p>
            )}
          </div>
        )}

        <ExploreMoreButton />
      </section>

      {recentViewed.length ? (
        <section className="mx-auto max-w-7xl px-3 pb-6 md:px-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Recently Viewed Trips</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentViewed.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => navigate(`/packages/${item._id}`)}
                className="overflow-hidden rounded-2xl border bg-white text-left shadow-sm hover:shadow-md"
              >
                {item.image ? (
                  <img src={item.image} alt={item.title} className="h-28 w-full object-cover" />
                ) : null}
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{item.location || "Destination"}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-3 pb-6 md:px-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Happy Travelers</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{trustStats.trips}+</p>
            <p className="mt-1 text-sm text-slate-600">Trips and stays curated with verified partners.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Top Destinations</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{trustStats.destinations}+</p>
            <p className="mt-1 text-sm text-slate-600">Popular locations for weekends and short breaks.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Average Rating</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{trustStats.rating}</p>
            <p className="mt-1 text-sm text-slate-600">Rated highly by returning community travelers.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-3 pb-8 md:px-5">
        <div className="rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-6 md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">Refer a Friend, Both Save More</h3>
              <p className="mt-2 text-sm text-slate-600">
                Invite your travel buddy and both of you can unlock special weekend trip offers.
              </p>
              {referralSummary?.referralCode ? (
                <p className="mt-2 text-xs font-semibold text-emerald-800">
                  Your code: {referralSummary.referralCode} | Friends joined: {referralSummary.referralJoinedCount}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={openWhatsappLead}
                className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Get Referral Offer on WhatsApp
              </button>
              {referralSummary?.referralCode ? (
                <button
                  type="button"
                  onClick={() => {
                    const link = `${window.location.origin}/login?mode=signup&ref=${referralSummary.referralCode}`;
                    navigator.clipboard.writeText(link);
                    alert("Referral link copied");
                  }}
                  className="inline-flex items-center justify-center rounded-full border border-emerald-300 bg-white px-6 py-3 text-sm font-semibold text-emerald-700"
                >
                  Copy My Invite Link
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <ServicesHighlight />
      <PopularDestinations />
      <BlogSection />
      <TestimonialsSlider />

      <FilterDrawer
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        allTrips={allTrips}
        onApply={handleDrawerApply}
      />

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur md:hidden">
        <div className="grid grid-cols-4 gap-1">
          <button onClick={() => navigate("/")} className="flex flex-col items-center gap-1 text-orange-500">
            <Compass size={18} />
            <span className="text-xs font-semibold">Explore</span>
          </button>
          <button onClick={() => navigate("/safety")} className="flex flex-col items-center gap-1 text-slate-700">
            <Headset size={18} />
            <span className="text-xs font-medium">Support</span>
          </button>
          <button onClick={() => navigate("/profile")} className="flex flex-col items-center gap-1 text-slate-700">
            <UserRound size={18} />
            <span className="text-xs font-medium">Profile</span>
          </button>
          <button onClick={() => navigate("/trips")} className="flex flex-col items-center gap-1 text-slate-700">
            <Menu size={18} />
            <span className="text-xs font-medium">Other</span>
          </button>
        </div>
      </nav>

      {showLeadCard ? (
        <div className="fixed bottom-20 right-3 z-50 w-[92%] max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-xl md:bottom-5 md:right-5">
          <button
            type="button"
            onClick={() => {
              setShowLeadCard(false);
              localStorage.setItem("lead_card_dismissed", "1");
            }}
            className="absolute right-3 top-2 text-slate-400 hover:text-slate-600"
          >
            x
          </button>
          <p className="text-sm font-semibold text-slate-900">Want best deals this week?</p>
          <p className="mt-1 text-xs text-slate-600">
            Get curated trip offers directly on WhatsApp.
          </p>
          <button
            type="button"
            onClick={openWhatsappLead}
            className="mt-3 w-full rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Send Me Weekly Deals
          </button>
        </div>
      ) : null}
    </div>
  );
}
