"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string | number;
  name: string;
  price: number;
  category: string;
  seller_id: string;
  seller_name: string;
  seller_whatsapp: string | null;
  university: string;
  condition: string | null;
  emoji: string | null;
  image_url: string | null;
  created_at: string;
};

type Theme = "light" | "dark" | "system";

const categories = [
  "All",
  "Electronics",
  "Fashion",
  "Books",
  "Food",
  "Hostel",
  "Accessories",
  "Other",
];

export default function MarketplacePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");

  const [favorites, setFavorites] = useState<string[]>([]);
  const [theme, setTheme] = useState<Theme>("system");
  const [darkMode, setDarkMode] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // LOAD SAVED PREFERENCES
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("campuslink-theme");
      const savedFavorites = localStorage.getItem("campuslink-favorites");

      if (
        savedTheme === "light" ||
        savedTheme === "dark" ||
        savedTheme === "system"
      ) {
        setTheme(savedTheme);
      }

      if (savedFavorites) {
        const parsed: unknown = JSON.parse(savedFavorites);

        if (Array.isArray(parsed)) {
          setFavorites(parsed.map(String));
        }
      }
    } catch (err) {
      console.error("Preference loading error:", err);
    }

    setPreferencesLoaded(true);
  }, []);

  // APPLY THEME
  useEffect(() => {
    if (!preferencesLoaded) return;

    function applyTheme() {
      const systemDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;

      setDarkMode(theme === "dark" || (theme === "system" && systemDark));
    }

    applyTheme();

    const media = window.matchMedia("(prefers-color-scheme: dark)");

    if (theme === "system") {
      media.addEventListener("change", applyTheme);
    }

    localStorage.setItem("campuslink-theme", theme);

    return () => {
      media.removeEventListener("change", applyTheme);
    };
  }, [theme, preferencesLoaded]);

  // SAVE FAVOURITES
  useEffect(() => {
    if (!preferencesLoaded) return;

    localStorage.setItem(
      "campuslink-favorites",
      JSON.stringify(favorites)
    );
  }, [favorites, preferencesLoaded]);

  // LOAD PRODUCTS
  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setError("");

      const { data, error: fetchError } = await supabase
        .from("products")
        .select(
          "id, name, price, category, seller_id, seller_name, seller_whatsapp, university, condition, emoji, image_url, created_at"
        )
        .order("created_at", { ascending: false });

      if (!active) return;

      if (fetchError) {
        console.error("Marketplace error:", fetchError.message);
        setError(fetchError.message);
        setProducts([]);
      } else {
        setProducts((data || []) as Product[]);
      }

      setLoading(false);
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, []);

  // FILTER AND SORT
  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const matchesCategory =
          category === "All" ||
          product.category?.toLowerCase() === category.toLowerCase();

        const searchText = search.toLowerCase().trim();

        const matchesSearch =
          !searchText ||
          product.name?.toLowerCase().includes(searchText) ||
          product.category?.toLowerCase().includes(searchText) ||
          product.seller_name?.toLowerCase().includes(searchText) ||
          product.university?.toLowerCase().includes(searchText);

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sort === "low") {
          return Number(a.price) - Number(b.price);
        }

        if (sort === "high") {
          return Number(b.price) - Number(a.price);
        }

        return (
        Date.parse(b.created_at) - Date.parse(a.created_at)
        );
      });
  }, [products, category, search, sort]);

  // FAVOURITES
  function toggleFavorite(id: string | number) {
    const productId = String(id);

    setFavorites((previous) =>
      previous.includes(productId)
        ? previous.filter((item) => item !== productId)
        : [...previous, productId]
    );
  }

  // WHATSAPP NUMBER
  function getWhatsAppNumber(number: string | null) {
    if (!number) return "";

    let cleaned = number.replace(/\D/g, "");

    if (cleaned.startsWith("0")) {
      cleaned = "234" + cleaned.substring(1);
    } else if (!cleaned.startsWith("234") && cleaned.length === 10) {
      cleaned = "234" + cleaned;
    }

    return cleaned;
  }

  function whatsappLink(product: Product) {
    const number = getWhatsAppNumber(product.seller_whatsapp);

    if (!number || number.length < 12) return "";

    const message = encodeURIComponent(
      `Hello, I saw your ${product.name} on CampusLink. Is it still available?`
    );

    return `https://wa.me/${number}?text=${message}`;
  }

  // STYLES
  const pageStyle = darkMode
    ? "min-h-screen bg-[#101710] text-[#F4F5EF]"
    : "min-h-screen bg-[#F5F6F1] text-[#243528]";

  const cardStyle = darkMode
    ? "border border-white/10 bg-[#19251B]"
    : "border border-[#E3E8DE] bg-white";

  const secondaryText = darkMode
    ? "text-[#A6B4A5]"
    : "text-[#758374]";

  const inputStyle = darkMode
    ? "border-white/10 bg-[#243126] text-white placeholder:text-gray-500"
    : "border-[#DCE4D8] bg-[#FAFCF8] text-[#26352A] placeholder:text-gray-400";

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setSort("newest");
  }

  return (
    <main className={pageStyle}>
      {/* NAVIGATION */}
      <nav
        className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
          darkMode
            ? "border-white/10 bg-[#101710]/95"
            : "border-[#E4E8DD] bg-[#F5F6F1]/95"
        }`}
      >
        <div className="mx-auto flex h-19 max-w-372 items-center justify-between px-4 sm:px-8">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#315D3B] text-xl font-black text-white">
              C
            </span>

            <span className="text-xl font-black tracking-tight">
              Campus<span className="text-[#47764D]">Link</span>.
            </span>
          </Link>

          <div className="hidden items-center gap-7 lg:flex">
            <Link href="/dashboard" className={`text-sm font-semibold ${secondaryText}`}>
              Dashboard
            </Link>

            <Link href="/socialfeed" className={`text-sm font-semibold ${secondaryText}`}>
              Social Feed
            </Link>

            <Link href="/marketplace" className="text-sm font-bold text-[#62845F]">
              Marketplace
            </Link>

            <Link href="/communities" className={`text-sm font-semibold ${secondaryText}`}>
              Communities
            </Link>

            <Link href="/messages" className={`text-sm font-semibold ${secondaryText}`}>
              Messages
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/sell"
              className="hidden rounded-xl bg-[#315D3B] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#24472D] sm:block"
            >
              + Sell Product
            </Link>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl ${
                darkMode
                  ? "border-white/10 bg-[#19251B]"
                  : "border-[#DCE3D7] bg-white"
              }`}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              ☰
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className={`absolute right-4 top-17 z-50 w-64 rounded-2xl border p-3 shadow-2xl sm:right-8 ${
              darkMode
                ? "border-white/10 bg-[#19251B]"
                : "border-[#E3E8DE] bg-white"
            }`}
          >
            {[
              ["Dashboard", "/dashboard"],
              ["My Social Feed", "/socialfeed"],
              ["Marketplace", "/marketplace"],
              ["Communities", "/communities"],
              ["Messages", "/messages"],
              ["Opportunities", "/opportunities"],
              ["My Profile", "/profile"],
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-xl px-4 py-3 text-sm font-semibold transition hover:bg-[#62845F]/10 ${
                  href === "/marketplace"
                    ? "text-[#62845F]"
                    : ""
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        )}
      </nav>

      <div className="mx-auto max-w-350 px-4 py-7 sm:px-8 sm:py-10">
        {/* HERO */}
        <section className="relative mb-10 overflow-hidden rounded-[28px] bg-linear-to-br from-[#1C3E27] via-[#285438] to-[#172F20] px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border-45 border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-40 h-72 w-72 rounded-full bg-[#A6B58A]/10 blur-3xl" />

          <div className="relative z-10 max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-[#B7D39C]" />

              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#D7E6CB]">
                CampusLink Marketplace
              </span>
            </div>

            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              Find what you need.
              <br />
              Support student businesses.
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#D2E0D0] sm:text-base">
              Discover products, explore campus businesses and connect
              directly with sellers across Nigerian institutions.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/sell"
                className="rounded-xl bg-[#E9D6A4] px-6 py-3.5 text-sm font-black text-[#263C2B] transition hover:bg-white"
              >
                + Sell a Product
              </Link>

              <a
                href="#products"
                className="rounded-xl border border-white/30 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Explore Marketplace ↓
              </a>
            </div>
          </div>
        </section>

        {/* MARKETPLACE STATISTICS */}
        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className={`${cardStyle} rounded-2xl p-5`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${secondaryText}`}>
              Available listings
            </p>

            <p className="mt-2 text-3xl font-black">
              {products.length.toLocaleString("en-NG")}
            </p>
          </div>

          <div className={`${cardStyle} rounded-2xl p-5`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${secondaryText}`}>
              Categories
            </p>

            <p className="mt-2 text-3xl font-black">
              {categories.length - 1}
            </p>
          </div>

          <div className={`${cardStyle} col-span-2 rounded-2xl p-5 sm:col-span-1`}>
            <p className={`text-xs font-semibold uppercase tracking-wider ${secondaryText}`}>
              Your favourites
            </p>

            <p className="mt-2 text-3xl font-black">
              {favorites.length}
            </p>
          </div>
        </section>

        {/* SEARCH */}
        <section className={`${cardStyle} mb-8 rounded-2xl p-5 sm:p-7`}>
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#62845F]">
              FIND SOMETHING
            </p>

            <h2 className="mt-2 text-xl font-black">
              Search the marketplace
            </h2>

            <p className={`mt-1 text-sm ${secondaryText}`}>
              Search products, sellers or institutions.
            </p>
          </div>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-[#82947F]">
              ⌕
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="What are you looking for?"
              className={`w-full rounded-xl border py-4 pl-12 pr-4 text-sm outline-none transition focus:border-[#62845F] ${inputStyle}`}
            />
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className={`text-xs font-bold uppercase tracking-wider ${secondaryText}`}>
                SORT BY
              </p>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className={`mt-2 w-full rounded-xl border px-4 py-3 text-sm outline-none sm:w-auto ${inputStyle}`}
              >
                <option value="newest">Newest listings</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <p className={`text-xs font-bold uppercase tracking-wider ${secondaryText}`}>
                  THEME
                </p>

                <select
                  value={theme}
                  onChange={(event) => setTheme(event.target.value as Theme)}
                  className={`mt-2 rounded-xl border px-4 py-3 text-sm outline-none ${inputStyle}`}
                >
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>

              <button
                onClick={resetFilters}
                className="mt-5 text-sm font-bold text-[#62845F] transition hover:text-[#315D3B]"
              >
                Reset filters ↺
              </button>
            </div>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="mb-10">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#62845F]">
              BROWSE BY CATEGORY
            </p>

            <h2 className="mt-2 text-xl font-black">
              Explore categories
            </h2>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-3">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-5 py-3 text-sm font-bold transition ${
                  category === item
                    ? "bg-[#315D3B] text-white shadow-md"
                    : darkMode
                      ? "border border-white/10 bg-[#19251B] text-gray-300 hover:bg-[#243126]"
                      : "border border-[#E0E5DB] bg-white text-[#647362] hover:bg-[#EAF0E5]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCTS */}
        <section id="products">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#62845F]">
                CAMPUS FINDS
              </p>

              <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                Explore Products
              </h2>

              <p className={`mt-2 text-sm ${secondaryText}`}>
                Showing {filteredProducts.length} of {products.length} listings.
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className={`rounded-xl border px-5 py-3 text-sm font-bold transition ${
                darkMode
                  ? "border-white/10 hover:bg-white/5"
                  : "border-[#DCE3D7] bg-white hover:bg-[#EDF1E9]"
              }`}
            >
              ↻ Refresh
            </button>
          </div>

          {/* LOADING */}
          {loading && (
            <div className={`${cardStyle} rounded-2xl p-16 text-center`}>
              <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-[#62845F] border-t-transparent" />

              <p className={`text-sm ${secondaryText}`}>
                Loading marketplace...
              </p>
            </div>
          )}

          {/* ERROR */}
          {!loading && error && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-7 text-center text-red-700">
              <div className="text-4xl">!</div>

              <h3 className="mt-3 font-bold">
                Unable to load products
              </h3>

              <p className="mt-2 text-sm">{error}</p>

              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white"
              >
                Try again
              </button>
            </div>
          )}

          {/* EMPTY */}
          {!loading && !error && filteredProducts.length === 0 && (
            <div className={`${cardStyle} rounded-2xl px-5 py-20 text-center`}>
              <div className="mb-5 text-6xl">🛍️</div>

              <h3 className="text-xl font-black">
                {products.length === 0
                  ? "No products listed yet."
                  : "No matching products found."}
              </h3>

              <p className={`mt-3 text-sm ${secondaryText}`}>
                {products.length === 0
                  ? "Be among the first to list a product on CampusLink."
                  : "Try a different search or explore another category."}
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  onClick={resetFilters}
                  className="rounded-xl border border-[#62845F] px-6 py-3 font-bold text-[#62845F]"
                >
                  Reset filters
                </button>

                <Link
                  href="/sell"
                  className="rounded-xl bg-[#315D3B] px-6 py-3 font-bold text-white"
                >
                  + Sell a Product
                </Link>
              </div>
            </div>
          )}

          {/* PRODUCT GRID */}
          {!loading && !error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const isFavorite = favorites.includes(String(product.id));
                const contactLink = whatsappLink(product);

                return (
                  <article
                    key={product.id}
                    className={`${cardStyle} group overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:shadow-xl`}
                  >
                    {/* IMAGE */}
                    <div
                      className={`relative flex h-60 items-center justify-center overflow-hidden ${
                        darkMode ? "bg-[#243126]" : "bg-[#EEF1E9]"
                      }`}
                    >
                      <Link
                        href={`/store/${product.seller_id}`}
                        className="absolute inset-0 z-0"
                        aria-label={`View ${product.name} and seller store`}
                      >
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="text-7xl">
                              {product.emoji || "🛍️"}
                            </span>
                          </div>
                        )}
                      </Link>

                      <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-[#315D3B] px-3 py-1.5 text-xs font-bold text-white shadow">
                        {product.category}
                      </span>

                      <button
                        onClick={() => toggleFavorite(product.id)}
                        aria-label={
                          isFavorite
                            ? "Remove from favourites"
                            : "Add to favourites"
                        }
                        className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl shadow-md transition hover:scale-110"
                      >
                        {isFavorite ? "❤️" : "🤍"}
                      </button>
                    </div>

                    {/* DETAILS */}
                    <div className="p-5">
                      <Link href={`/store/${product.seller_id}`}>
                        <h3 className="line-clamp-2 min-h-14 text-lg font-black transition hover:text-[#62845F]">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mt-2 text-2xl font-black text-[#47764D]">
                        ₦{Number(product.price || 0).toLocaleString("en-NG")}
                      </p>

                      <div className={`my-4 space-y-3 border-t border-dashed pt-4 text-sm ${
                        darkMode ? "border-white/10" : "border-[#E1E6DC]"
                      } ${secondaryText}`}>
                        <p className="flex items-center gap-2">
                          <span>👤</span>
                          <span className="truncate">
                            {product.seller_name || "CampusLink Seller"}
                          </span>
                        </p>

                        <p className="flex items-center gap-2">
                          <span>🎓</span>
                          <span className="line-clamp-1">
                            {product.university || "Institution not specified"}
                          </span>
                        </p>

                        {product.condition && (
                          <p className="flex items-center gap-2">
                            <span>📦</span>
                            {product.condition}
                          </p>
                        )}
                      </div>

                      {/* ACTIONS */}
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/store/${product.seller_id}`}
                          className={`rounded-xl border py-3 text-center text-sm font-bold transition ${
                            darkMode
                              ? "border-white/10 hover:bg-white/5"
                              : "border-[#DCE3D7] hover:bg-[#EDF1E9]"
                          }`}
                        >
                          View Store
                        </Link>

                        {contactLink ? (
                          <a
                            href={contactLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl bg-[#24864A] py-3 text-center text-sm font-bold text-white transition hover:bg-[#176D39]"
                          >
                            WhatsApp
                          </a>
                        ) : (
                          <span className="rounded-xl bg-gray-400 py-3 text-center text-sm font-bold text-white">
                            No Contact
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* SELLER CTA */}
        <section className="relative mt-16 overflow-hidden rounded-3xl bg-[#E9E5D7] p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-35 border-[#315D3B]/5" />

          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#62845F]">
              FOR STUDENT ENTREPRENEURS
            </p>

            <h2 className="mt-4 text-2xl font-black leading-tight text-[#26352A] sm:text-4xl">
              Turn your products into opportunities.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#697568]">
              Showcase your products, connect with potential buyers and
              grow your business through the CampusLink community.
            </p>

            <Link
              href="/sell"
              className="mt-7 inline-block rounded-xl bg-[#315D3B] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#24472D]"
            >
              Start Selling →
            </Link>
          </div>
        </section>

        {/* FOOTER */}
        <footer
          className={`mt-12 border-t py-8 ${
            darkMode ? "border-white/10" : "border-[#E0E5DB]"
          }`}
        >
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-lg font-black">
              Campus<span className="text-[#62845F]">Link</span>.
            </p>

            <p className={`text-xs tracking-wide ${secondaryText}`}>
              CONNECT. DISCOVER. TRADE. BELONG.
            </p>

            <p className={`text-xs ${secondaryText}`}>
              © 2026 CampusLink
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}