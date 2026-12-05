"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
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
  const [darkMode, setDarkMode] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  // Load saved preferences
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedTheme = localStorage.getItem("campuslink-theme");
        const savedFavorites = localStorage.getItem(
          "campuslink-favorites"
        );

        if (savedTheme) {
          setDarkMode(savedTheme === "dark");
        }

        if (savedFavorites) {
          const parsed = JSON.parse(savedFavorites);

          if (Array.isArray(parsed)) {
            setFavorites(parsed.map(String));
          }
        }
      } catch (err) {
        console.error("Could not load saved preferences:", err);
      }

      setPreferencesLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save preferences
  useEffect(() => {
    if (!preferencesLoaded) return;

    localStorage.setItem(
      "campuslink-theme",
      darkMode ? "dark" : "light"
    );

    localStorage.setItem(
      "campuslink-favorites",
      JSON.stringify(favorites)
    );
  }, [darkMode, favorites, preferencesLoaded]);

  // Load marketplace products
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

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  // Filter products
  const filteredProducts = products
    .filter((product) => {
      const matchesCategory =
        category === "All" ||
        product.category?.toLowerCase() === category.toLowerCase();

      const searchText = search.toLowerCase();

      const matchesSearch =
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
        new Date(b.created_at).getTime() -
        new Date(a.created_at).getTime()
      );
    });

  // Toggle favourite
  function toggleFavorite(id: string | number) {
    const productId = String(id);

    setFavorites((previous) =>
      previous.includes(productId)
        ? previous.filter((item) => item !== productId)
        : [...previous, productId]
    );
  }

  // Format Nigerian WhatsApp number
  function getWhatsAppNumber(number: string | null) {
    if (!number) return "";

    let cleaned = number.replace(/\D/g, "");

    if (cleaned.startsWith("0")) {
      cleaned = "234" + cleaned.substring(1);
    } else if (cleaned.startsWith("234")) {
      // Already has Nigerian country code
    } else if (cleaned.length === 10) {
      cleaned = "234" + cleaned;
    }

    return cleaned;
  }

  function whatsappLink(product: Product) {
    const number = getWhatsAppNumber(product.seller_whatsapp);

    if (!number) return "#";

    const message = encodeURIComponent(
      `Hello, I saw your ${product.name} on CampusLink. Is it still available?`
    );

    return `https://wa.me/${number}?text=${message}`;
  }

  const pageStyle = darkMode
    ? "min-h-screen bg-gray-950 text-white"
    : "min-h-screen bg-gray-50 text-gray-900";

  const cardStyle = darkMode
    ? "border border-gray-800 bg-gray-900"
    : "border border-gray-200 bg-white";

  return (
    <main className={pageStyle}>
      {/* NAVIGATION */}
      <nav
        className={`sticky top-0 z-40 border-b ${
          darkMode
            ? "border-gray-800 bg-gray-950"
            : "border-gray-200 bg-white"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link href="/dashboard" className="text-xl font-black">
            Campus<span className="text-blue-600">Link</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/socialfeed"
              className="hidden text-sm font-semibold sm:block"
            >
              Social Feed
            </Link>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                darkMode
                  ? "bg-gray-800 text-white"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {darkMode ? "☀️ Light" : "🌙 Dark"}
            </button>

            <Link
              href="/dashboard"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* HERO */}
        <section className="mb-8 overflow-hidden rounded-3xl bg-linear-to-r from-blue-900 via-blue-700 to-indigo-700 p-7 text-white md:p-12">
          <div className="max-w-2xl">
            <p className="mb-3 text-sm font-bold uppercase tracking-widest text-blue-200">
              CampusLink Marketplace
            </p>

            <h1 className="mb-4 text-3xl font-black md:text-5xl">
              Discover. Buy. Sell. Connect.
            </h1>

            <p className="mb-7 max-w-xl text-sm leading-7 text-blue-100 md:text-base">
              Find products around your campus, discover student businesses
              and connect with trusted sellers across Nigeria.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/sell"
                className="rounded-xl bg-white px-6 py-3 font-bold text-blue-800 transition hover:bg-blue-50"
              >
                + Sell a Product
              </Link>

              <a
                href="#products"
                className="rounded-xl border border-white/40 px-6 py-3 font-bold text-white transition hover:bg-white/10"
              >
                Explore Products
              </a>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3">
          <div className={`${cardStyle} rounded-2xl p-5`}>
            <p className="text-sm text-gray-500">Products available</p>
            <h2 className="mt-2 text-3xl font-black">
              {products.length}
            </h2>
          </div>

          <div className={`${cardStyle} rounded-2xl p-5`}>
            <p className="text-sm text-gray-500">Your favourites</p>
            <h2 className="mt-2 text-3xl font-black">
              {favorites.length}
            </h2>
          </div>

          <div className={`${cardStyle} col-span-2 rounded-2xl p-5 md:col-span-1`}>
            <p className="text-sm text-gray-500">Marketplace</p>
            <h2 className="mt-2 text-xl font-black text-blue-600">
              Across Nigeria
            </h2>
          </div>
        </section>

        {/* SEARCH */}
        <section className={`${cardStyle} mb-6 rounded-2xl p-5`}>
          <label className="mb-3 block text-sm font-bold">
            Search the marketplace
          </label>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, sellers or institutions..."
            className={`w-full rounded-xl border px-4 py-4 outline-none transition focus:border-blue-500 ${
              darkMode
                ? "border-gray-700 bg-gray-800 text-white"
                : "border-gray-200 bg-gray-50 text-gray-900"
            }`}
          />

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Showing {filteredProducts.length} products
            </p>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={`rounded-xl border px-4 py-3 text-sm outline-none ${
                darkMode
                  ? "border-gray-700 bg-gray-800"
                  : "border-gray-200 bg-white"
              }`}
            >
              <option value="newest">Newest first</option>
              <option value="low">Price: Low to High</option>
              <option value="high">Price: High to Low</option>
            </select>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="mb-8">
          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  category === item
                    ? "bg-blue-600 text-white"
                    : darkMode
                      ? "bg-gray-800 text-gray-300 hover:bg-gray-700"
                      : "bg-white text-gray-700 hover:bg-blue-50"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCTS */}
        <section id="products">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black">Explore Products</h2>
              <p className="mt-1 text-sm text-gray-500">
                Find what you need around your campus.
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-bold transition hover:bg-gray-100 hover:text-gray-900"
            >
              ↻ Refresh
            </button>
          </div>

          {loading && (
            <div className="rounded-2xl border border-gray-200 p-12 text-center">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
              <p className="text-gray-500">Loading marketplace...</p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-center text-red-700">
              <h3 className="font-bold">Unable to load products</h3>
              <p className="mt-2 text-sm">{error}</p>
              <p className="mt-2 text-sm">
                Check your Supabase products table and permissions.
              </p>
            </div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <div
              className={`${cardStyle} rounded-2xl px-5 py-16 text-center`}
            >
              <div className="mb-4 text-5xl">🛍️</div>
              <h3 className="text-xl font-black">No products found</h3>
              <p className="mt-2 text-sm text-gray-500">
                Try another search or category.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-5 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
              >
                Clear filters
              </button>
            </div>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const isFavorite = favorites.includes(String(product.id));

                return (
                  <article
                    key={product.id}
                    className={`${cardStyle} group overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:shadow-xl`}
                  >
                    {/* PRODUCT IMAGE */}
                    <Link href={`/store/${product.seller_id}`}>
                      <div
                        className={`relative flex h-56 items-center justify-center overflow-hidden ${
                          darkMode ? "bg-gray-800" : "bg-gray-100"
                        }`}
                      >
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <span className="text-7xl">
                            {product.emoji || "🛍️"}
                          </span>
                        )}

                        <span className="absolute left-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                          {product.category}
                        </span>
                      </div>
                    </Link>

                    <div className="p-4">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <Link
                          href={`/store/${product.seller_id}`}
                          className="min-w-0 flex-1"
                        >
                          <h3 className="line-clamp-2 text-lg font-black transition hover:text-blue-600">
                            {product.name}
                          </h3>
                        </Link>

                        <button
                          onClick={() => toggleFavorite(product.id)}
                          aria-label={
                            isFavorite
                              ? "Remove from favourites"
                              : "Add to favourites"
                          }
                          className="shrink-0 text-2xl transition hover:scale-110"
                        >
                          {isFavorite ? "❤️" : "🤍"}
                        </button>
                      </div>

                      <p className="mb-3 text-xl font-black text-blue-600">
                        ₦{Number(product.price || 0).toLocaleString("en-NG")}
                      </p>

                      <div className="mb-4 space-y-2 text-sm text-gray-500">
                        <p>
                          <span className="mr-2">👤</span>
                          {product.seller_name || "CampusLink Seller"}
                        </p>

                        <p>
                          <span className="mr-2">🎓</span>
                          {product.university || "Institution not specified"}
                        </p>

                        {product.condition && (
                          <p>
                            <span className="mr-2">📦</span>
                            {product.condition}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={`/store/${product.seller_id}`}
                          className={`rounded-xl border py-3 text-center text-sm font-bold transition ${
                            darkMode
                              ? "border-gray-700 hover:bg-gray-800"
                              : "border-gray-200 hover:bg-gray-50"
                          }`}
                        >
                          View Store
                        </Link>

                        {product.seller_whatsapp ? (
                          <a
                            href={whatsappLink(product)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl bg-green-600 py-3 text-center text-sm font-bold text-white transition hover:bg-green-700"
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
        <section className="mt-12 rounded-3xl bg-gray-900 p-8 text-center text-white md:p-12">
          <h2 className="text-2xl font-black md:text-3xl">
            Have something to sell?
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-300">
            Reach students across Nigeria. Create your listing and let
            potential buyers discover your products on CampusLink.
          </p>

          <Link
            href="/sell"
            className="mt-6 inline-block rounded-xl bg-blue-600 px-8 py-4 font-bold text-white transition hover:bg-blue-700"
          >
            Start Selling
          </Link>
        </section>

        {/* FOOTER */}
        <footer className="mt-12 border-t border-gray-300 py-8 text-center">
          <p className="font-black">
            Campus<span className="text-blue-600">Link</span>
          </p>

          <p className="mt-2 text-xs text-gray-500">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

          <p className="mt-3 text-xs text-gray-500">
            © 2026 CampusLink. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}