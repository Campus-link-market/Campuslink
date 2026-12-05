"use client";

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

const CATEGORIES = [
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
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [darkMode, setDarkMode] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedTheme = localStorage.getItem("campuslink-theme");
    if (savedTheme) setDarkMode(savedTheme === "dark");

    const savedFavorites = localStorage.getItem("campuslink-favorites");
    if (savedFavorites) {
      try {
        setFavorites(JSON.parse(savedFavorites));
      } catch {
        setFavorites([]);
      }
    }

    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("products")
      .select(
        "id, name, price, category, seller_id, seller_name, seller_whatsapp, university, condition, emoji, image_url, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Marketplace error:", error.message);
      setError("Unable to load products. Please try again.");
      setProducts([]);
    } else {
      setProducts((data || []) as Product[]);
    }

    setLoading(false);
  }

  function toggleTheme() {
    const nextTheme = !darkMode;
    setDarkMode(nextTheme);
    localStorage.setItem(
      "campuslink-theme",
      nextTheme ? "dark" : "light"
    );
  }

  function toggleFavorite(id: string | number) {
    const productId = String(id);

    const updated = favorites.includes(productId)
      ? favorites.filter((item) => item !== productId)
      : [...favorites, productId];

    setFavorites(updated);
    localStorage.setItem(
      "campuslink-favorites",
      JSON.stringify(updated)
    );
  }

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (category !== "All") {
      result = result.filter(
        (product) =>
          product.category?.toLowerCase() === category.toLowerCase()
      );
    }

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter((product) =>
        [
          product.name,
          product.category,
          product.seller_name,
          product.university,
        ]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(term))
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
  }, [products, category, search, sort]);

  function contactSeller(product: Product) {
    if (!product.seller_whatsapp) {
      alert("This seller has not added a WhatsApp number yet.");
      return;
    }

    let phone = product.seller_whatsapp.replace(/\D/g, "");

    if (phone.startsWith("0")) {
      phone = "234" + phone.substring(1);
    } else if (phone.startsWith("234")) {
      // Already in Nigerian international format.
    } else {
      phone = "234" + phone;
    }

    const message = encodeURIComponent(
      `Hello ${product.seller_name}, I saw your product "${product.name}" on CampusLink. Is it still available?`
    );

    window.open(
      `https://wa.me/${phone}?text=${message}`,
      "_blank"
    );
  }

  const page = darkMode
    ? "min-h-screen bg-[#090d18] text-white"
    : "min-h-screen bg-gray-50 text-gray-900";

  const card = darkMode
    ? "bg-[#111827] border-gray-800"
    : "bg-white border-gray-200";

  const muted = darkMode ? "text-gray-400" : "text-gray-500";

  const input = darkMode
    ? "bg-[#111827] border-gray-700 text-white placeholder-gray-500"
    : "bg-white border-gray-200 text-gray-900 placeholder-gray-400";

  return (
    <main className={page}>
      {/* NAVIGATION */}
      <nav
        className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
          darkMode
            ? "bg-[#090d18]/90 border-gray-800"
            : "bg-white/90 border-gray-200"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-white text-xl">
              C
            </div>

            <div>
              <h1 className="font-black text-xl tracking-tight">
                Campus<span className="text-blue-500">Link</span>
              </h1>
              <p className={`text-[10px] tracking-widest ${muted}`}>
                MARKETPLACE
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className={`hidden sm:block px-4 py-2 rounded-xl text-sm font-medium ${
                darkMode
                  ? "hover:bg-gray-800"
                  : "hover:bg-gray-100"
              }`}
            >
              Dashboard
            </Link>

            <button
              onClick={toggleTheme}
              className={`w-10 h-10 rounded-xl border ${
                darkMode
                  ? "border-gray-700 hover:bg-gray-800"
                  : "border-gray-200 hover:bg-gray-100"
              }`}
              aria-label="Toggle theme"
            >
              {darkMode ? "☀️" : "🌙"}
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* HERO */}
        <section className="mb-8">
          <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-800 p-7 sm:p-10 relative overflow-hidden">
            <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />

            <div className="relative z-10 max-w-2xl">
              <span className="inline-block text-xs font-bold tracking-widest text-blue-100 bg-white/15 px-3 py-2 rounded-full mb-4">
                THE CAMPUS MARKETPLACE
              </span>

              <h2 className="text-3xl sm:text-5xl font-black leading-tight text-white">
                Discover. Buy.
                <br />
                Sell. Connect.
              </h2>

              <p className="text-blue-100 mt-4 max-w-lg text-sm sm:text-base">
                Find products from students and trusted campus vendors
                across Nigerian institutions.
              </p>

              <div className="flex flex-wrap gap-3 mt-7">
                <Link
                  href="/sell"
                  className="bg-white text-blue-700 font-bold px-6 py-3 rounded-xl hover:bg-blue-50 transition"
                >
                  + Sell a product
                </Link>

                <Link
                  href="/dashboard"
                  className="border border-white/40 text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition"
                >
                  Explore CampusLink
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
          <div className={`rounded-2xl border p-4 ${card}`}>
            <p className={`text-xs ${muted}`}>Products listed</p>
            <p className="text-2xl font-black mt-1">
              {products.length}
            </p>
          </div>

          <div className={`rounded-2xl border p-4 ${card}`}>
            <p className={`text-xs ${muted}`}>Categories</p>
            <p className="text-2xl font-black mt-1">
              {CATEGORIES.length - 1}
            </p>
          </div>

          <div className={`hidden sm:block rounded-2xl border p-4 ${card}`}>
            <p className={`text-xs ${muted}`}>Your favourites</p>
            <p className="text-2xl font-black mt-1">
              {favorites.length}
            </p>
          </div>
        </section>

        {/* SEARCH AND SORT */}
        <section className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2">
                🔍
              </span>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, sellers or institutions..."
                className={`w-full border rounded-2xl py-4 pl-12 pr-4 outline-none focus:border-blue-500 ${input}`}
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={`border rounded-2xl px-4 py-4 outline-none focus:border-blue-500 ${input}`}
            >
              <option value="newest">Newest first</option>
              <option value="low">Lowest price</option>
              <option value="high">Highest price</option>
            </select>

            <button
              onClick={loadProducts}
              className="px-5 py-3 rounded-2xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
            >
              ↻ Refresh
            </button>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="mb-8">
          <div className="flex gap-2 overflow-x-auto pb-2">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold transition ${
                  category === item
                    ? "bg-blue-600 text-white"
                    : darkMode
                    ? "bg-gray-800 text-gray-300 hover:bg-gray-700"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-100"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </section>

        {/* PRODUCT SECTION */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-2xl font-black">
                {category === "All" ? "Explore products" : category}
              </h2>

              <p className={`text-sm mt-1 ${muted}`}>
                {filteredProducts.length} products found
              </p>
            </div>

            <Link
              href="/sell"
              className="text-blue-500 font-semibold text-sm"
            >
              Sell on CampusLink →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className={`h-72 rounded-2xl border animate-pulse ${card}`}
                />
              ))}
            </div>
          ) : error ? (
            <div className={`rounded-2xl border p-8 text-center ${card}`}>
              <p className="text-red-500 mb-4">{error}</p>
              <button
                onClick={loadProducts}
                className="bg-blue-600 text-white px-5 py-3 rounded-xl"
              >
                Try again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className={`rounded-3xl border p-12 text-center ${card}`}>
              <div className="text-5xl mb-4">🛍️</div>

              <h3 className="text-xl font-bold">
                No products found
              </h3>

              <p className={`text-sm mt-2 ${muted}`}>
                Try another search or select a different category.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-5 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className={`group rounded-2xl border overflow-hidden transition hover:-translate-y-1 hover:shadow-xl ${card}`}
                >
                  {/* PRODUCT IMAGE */}
                  <Link
                    href={`/store/${product.seller_id}`}
                    className="block relative"
                  >
                    <div className="h-44 sm:h-52 bg-gray-200 dark:bg-gray-800 flex items-center justify-center overflow-hidden">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <span className="text-6xl">
                          {product.emoji || "🛍️"}
                        </span>
                      )}
                    </div>

                    <span className="absolute top-3 left-3 text-xs font-semibold bg-black/70 text-white px-3 py-1.5 rounded-full">
                      {product.category}
                    </span>
                  </Link>

                  {/* FAVOURITE */}
                  <button
                    onClick={() => toggleFavorite(product.id)}
                    className="absolute"
                    style={{ display: "none" }}
                  />

                  <div className="p-3 sm:p-4">
                    <div className="flex justify-between items-start gap-2">
                      <Link
                        href={`/store/${product.seller_id}`}
                        className="font-bold text-sm sm:text-base line-clamp-2 hover:text-blue-500"
                      >
                        {product.name}
                      </Link>

                      <button
                        onClick={() => toggleFavorite(product.id)}
                        className="text-xl shrink-0"
                        aria-label="Toggle favourite"
                      >
                        {favorites.includes(String(product.id))
                          ? "❤️"
                          : "♡"}
                      </button>
                    </div>

                    <p className="text-blue-500 font-black text-lg mt-2">
                      ₦{Number(product.price).toLocaleString("en-NG")}
                    </p>

                    <p className={`text-xs mt-2 ${muted}`}>
                      {product.condition || "Condition not specified"}
                    </p>

                    <div className={`border-t mt-3 pt-3 ${darkMode ? "border-gray-800" : "border-gray-100"}`}>
                      <Link
                        href={`/store/${product.seller_id}`}
                        className="block text-xs font-semibold hover:text-blue-500 truncate"
                      >
                        {product.seller_name || "CampusLink seller"}
                      </Link>

                      <p className={`text-xs mt-1 truncate ${muted}`}>
                        📍 {product.university || "Institution not specified"}
                      </p>
                    </div>

                    <button
                      onClick={() => contactSeller(product)}
                      className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-3 text-sm font-bold transition"
                    >
                      Contact Seller
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className={`mt-16 border-t py-8 text-center ${darkMode ? "border-gray-800" : "border-gray-200"}`}>
          <h3 className="font-black text-xl">
            Campus<span className="text-blue-500">Link</span>
          </h3>

          <p className={`text-xs mt-2 ${muted}`}>
            CONNECT. DISCOVER. TRADE. BELONG.
          </p>

          <p className={`text-xs mt-4 ${muted}`}>
            © 2026 CampusLink. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}