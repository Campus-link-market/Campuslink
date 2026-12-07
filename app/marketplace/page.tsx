"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import SiteHeader from "@/components/site-header";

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
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);

  // LOAD SAVED FAVOURITES
  useEffect(() => {
    try {
      const saved = localStorage.getItem("campuslink-favorites");

      if (saved) {
        const parsed: unknown = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setFavorites(parsed.map(String));
        }
      }
    } catch (err) {
      console.error("Favourite loading error:", err);
    }

    setPreferencesLoaded(true);
  }, []);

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
        console.error("Marketplace error:", fetchError);
        setError("We couldn't load products. Please try again.");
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

  // FILTER AND SORT PRODUCTS
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const query = search.toLowerCase().trim();

      result = result.filter((product) => {
        return (
          product.name?.toLowerCase().includes(query) ||
          product.category?.toLowerCase().includes(query) ||
          product.seller_name?.toLowerCase().includes(query) ||
          product.university?.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query)
        );
      });
    }

    if (category !== "All") {
      result = result.filter(
        (product) =>
          product.category?.toLowerCase() === category.toLowerCase()
      );
    }

    if (showFavorites) {
      result = result.filter((product) =>
        favorites.includes(String(product.id))
      );
    }

    if (sort === "low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      result.sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );
    }

    return result;
  }, [products, search, category, sort, showFavorites, favorites]);

  // TOGGLE FAVOURITE
  function toggleFavorite(id: string | number) {
    const productId = String(id);

    setFavorites((previous) =>
      previous.includes(productId)
        ? previous.filter((item) => item !== productId)
        : [...previous, productId]
    );
  }

  // FORMAT PRICE
  function formatPrice(price: number) {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(Number(price) || 0);
  }

  // NORMALIZE NIGERIAN WHATSAPP NUMBERS
  function getWhatsAppLink(
    phone: string | null,
    productName: string
  ) {
    if (!phone) return null;

    let number = phone.replace(/\D/g, "");

    if (number.startsWith("0")) {
      number = "234" + number.slice(1);
    } else if (number.startsWith("234")) {
      // Already in international format.
    } else if (number.length === 10) {
      number = "234" + number;
    }

    const message = encodeURIComponent(
      `Hello, I saw your product "${productName}" on CampusLink. Is it still available?`
    );

    return `https://wa.me/${number}?text=${message}`;
  }

  return (
    <div className="min-h-screen bg-bg text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

        {/* PAGE INTRODUCTION */}
        <section className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-black uppercase tracking-[3px] text-amber-600">
              CampusLink Marketplace
            </p>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Discover what you need.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              Explore products from students and campus businesses
              across Nigeria.
            </p>
          </div>

          <Link
            href="/sell"
            className="inline-flex items-center justify-center rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-black text-black transition hover:bg-amber-300"
          >
            + Sell a Product
          </Link>
        </section>

        {/* SEARCH */}
        <section className="mb-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="flex-1">
              <label className="mb-2 block text-xs font-bold text-muted">
                SEARCH PRODUCTS
              </label>

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, vendors or universities..."
                className="w-full"
              />
            </div>

            <div className="w-full lg:w-56">
              <label className="mb-2 block text-xs font-bold text-muted">
                SORT PRODUCTS
              </label>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="low">Price: Low to high</option>
                <option value="high">Price: High to low</option>
              </select>
            </div>
          </div>
        </section>

        {/* CATEGORY FILTERS */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-black">Browse Categories</h2>

            <button
              onClick={() => setShowFavorites(!showFavorites)}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition ${
                showFavorites
                  ? "border-amber-400 bg-amber-400 text-black"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              ♥ Favourites ({favorites.length})
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-bold transition ${
                  category === item
                    ? "bg-primary text-white"
                    : "border border-line bg-surface text-muted hover:text-ink"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCT COUNT */}
        <section className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black">
              {showFavorites ? "Your Favourites" : "Explore Products"}
            </h2>

            <p className="mt-1 text-xs text-muted">
              {filteredProducts.length} product
              {filteredProducts.length === 1 ? "" : "s"} found
            </p>
          </div>

          {(search || category !== "All" || showFavorites) && (
            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
                setShowFavorites(false);
              }}
              className="text-xs font-bold text-amber-600 hover:underline"
            >
              Clear filters
            </button>
          )}
        </section>

        {/* LOADING */}
        {loading && (
          <div className="flex min-h-64 items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-line border-t-amber-500" />
              <p className="mt-4 text-sm text-muted">
                Loading marketplace...
              </p>
            </div>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
            <p className="font-bold text-red-500">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
            <div className="text-5xl">🛍️</div>

            <h3 className="mt-5 text-xl font-black">
              {showFavorites
                ? "No favourites yet"
                : "No products found"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
              {showFavorites
                ? "Save products you like by tapping the heart icon."
                : "Try another search or category. New products will appear here when students list them."}
            </p>

            <button
              onClick={() => {
                setSearch("");
                setCategory("All");
                setShowFavorites(false);
              }}
              className="mt-6 rounded-xl bg-amber-400 px-6 py-3 text-sm font-black text-black"
            >
              Explore All Products
            </button>
          </div>
        )}

        {/* PRODUCT GRID */}
        {!loading && !error && filteredProducts.length > 0 && (
          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const isFavorite = favorites.includes(
                String(product.id)
              );

              const whatsappLink = getWhatsAppLink(
                product.seller_whatsapp,
                product.name
              );

              return (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-1 hover:shadow-xl"
                >
                  {/* PRODUCT IMAGE */}
                  <div className="relative h-56 overflow-hidden bg-surface-2">
                    <Link href={`/store/${product.seller_id}`}>
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-6xl">
                          {product.emoji || "🛍️"}
                        </div>
                      )}
                    </Link>

                    <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1.5 text-[10px] font-black uppercase text-ink backdrop-blur">
                      {product.category}
                    </span>

                    <button
                      onClick={() => toggleFavorite(product.id)}
                      aria-label={
                        isFavorite
                          ? "Remove from favourites"
                          : "Add to favourites"
                      }
                      className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-xl shadow-lg transition ${
                        isFavorite
                          ? "bg-red-500 text-white"
                          : "bg-surface/90 text-muted hover:text-red-500"
                      }`}
                    >
                      {isFavorite ? "♥" : "♡"}
                    </button>

                    {product.condition && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-[10px] font-bold text-white">
                        {product.condition}
                      </span>
                    )}
                  </div>

                  {/* PRODUCT DETAILS */}
                  <div className="p-4">
                    <Link href={`/store/${product.seller_id}`}>
                      <h3 className="line-clamp-1 text-base font-black transition hover:text-amber-600">
                        {product.name}
                      </h3>
                    </Link>

                    <p className="mt-2 text-xl font-black text-amber-600">
                      {formatPrice(product.price)}
                    </p>

                    <div className="mt-4 border-t border-line pt-3">
                      <Link
                        href={`/store/${product.seller_id}`}
                        className="flex items-center gap-2"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-primary">
                          {(product.seller_name || "S")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink">
                            {product.seller_name || "Campus Vendor"}
                          </p>

                          <p className="truncate text-[10px] text-muted">
                            {product.university ||
                              "University not specified"}
                          </p>
                        </div>
                      </Link>
                    </div>

                    {/* ACTIONS */}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Link
                        href={`/store/${product.seller_id}`}
                        className="flex items-center justify-center rounded-xl border border-line px-3 py-3 text-xs font-bold text-ink transition hover:bg-surface-2"
                      >
                        View Store
                      </Link>

                      {whatsappLink ? (
                        <a
                          href={whatsappLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center rounded-xl bg-green-600 px-3 py-3 text-xs font-bold text-white transition hover:bg-green-700"
                        >
                          WhatsApp
                        </a>
                      ) : (
                        <button
                          disabled
                          className="rounded-xl bg-surface-2 px-3 py-3 text-xs font-bold text-muted"
                        >
                          No Contact
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-16 border-t border-line py-8 text-center">
          <p className="text-xs font-black tracking-[3px] text-muted">
            CAMPUSLINK
          </p>

          <p className="mt-2 text-xs text-muted">
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>
        </footer>
      </main>
    </div>
  );
}