"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  name: string;
  price: number;
  category: string;
  seller_id: string;
  seller_name: string;
  seller_whatsapp: string | null;
  university: string;
  condition: string;
  emoji: string;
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

const universities = [
  "Nnamdi Azikiwe University",
  "University of Nigeria",
  "University of Lagos",
  "University of Ibadan",
  "University of Benin",
  "University of Port Harcourt",
  "University of Abuja",
  "Ahmadu Bello University",
  "Obafemi Awolowo University",
  "Federal University of Technology Owerri",
  "Lagos State University",
  "Delta State University",
  "Federal University of Technology Akure",
  "University of Calabar",
  "University of Uyo",
  "Other",
];

const emptyForm = {
  name: "",
  price: "",
  category: "Electronics",
  university: "Nnamdi Azikiwe University",
  condition: "New",
  emoji: "📦",
  image_url: "",
  seller_whatsapp: "",
};

function normalizeNigerianNumber(value: string) {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);

  return digits;
}

export default function MarketplacePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [theme, setTheme] = useState("light");
  const [userId, setUserId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // LOAD PRODUCTS AND SIGNED-IN USER
  useEffect(() => {
    let active = true;

    const loadMarketplace = async () => {
      const [productResult, authResult] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase.auth.getUser(),
      ]);

      if (!active) return;

      if (productResult.error) {
        setErrorMessage(productResult.error.message);
      } else {
        setProducts((productResult.data || []) as Product[]);
      }

      setUserId(authResult.data.user?.id || "");
      setLoading(false);
    };

    void loadMarketplace();

    return () => {
      active = false;
    };
  }, []);

  // APPLY SELECTED THEME
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // SEARCH, CATEGORY FILTERING AND SORTING
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        product.name.toLowerCase().includes(searchText) ||
        product.category.toLowerCase().includes(searchText) ||
        product.university.toLowerCase().includes(searchText) ||
        product.seller_name.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });

    if (sort === "low") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else {
      result = [...result].sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      );
    }

    return result;
  }, [products, category, search, sort]);

  // FAVOURITES
  const toggleFavorite = (id: number) => {
    setFavorites((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  // PUBLISH PRODUCT
  const addProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    if (!userId) {
      alert("Please log in before publishing a product.");
      return;
    }

    if (!form.name.trim() || !form.price || Number(form.price) <= 0) {
      alert("Enter a valid product name and price.");
      return;
    }

    const whatsapp = normalizeNigerianNumber(form.seller_whatsapp);

    if (!/^234[789][01]\d{8}$/.test(whatsapp)) {
      alert("Enter a valid Nigerian WhatsApp number, e.g. 08012345678.");
      return;
    }

    setPublishing(true);

    let uploadedImageUrl = form.image_url.trim() || null;

    if (imageFile) {
      const fileExtension =
        imageFile.name.split(".").pop()?.toLowerCase() || "jpg";

      const safeExtension = /^[a-z0-9]+$/.test(fileExtension)
        ? fileExtension
        : "jpg";

      const filePath = `${userId}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${safeExtension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, imageFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: imageFile.type || "image/jpeg",
        });

      if (uploadError) {
        setPublishing(false);
        setErrorMessage(uploadError.message);
        alert("Image upload failed: " + uploadError.message);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      uploadedImageUrl = publicUrlData.publicUrl;
    }

    const { data: authData } = await supabase.auth.getUser();

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      category: form.category,
      university: form.university,
      condition: form.condition,
      emoji: form.emoji || "📦",
      image_url: uploadedImageUrl,
      seller_id: userId,
      seller_name:
        authData.user?.user_metadata?.full_name ||
        authData.user?.email ||
        "CampusLink Seller",
      seller_whatsapp: whatsapp,
    };

    const { data, error } = await supabase
      .from("products")
      .insert(payload)
      .select()
      .single();

    setPublishing(false);

    if (error) {
      setErrorMessage(error.message);
      alert("Publishing failed: " + error.message);
      return;
    }

    setProducts((previous) => [data as Product, ...previous]);
    setForm(emptyForm);
    setImageFile(null);
    setShowForm(false);

    alert("Your product has been published successfully!");
  };

  // CONTACT SELLER ON WHATSAPP
  const contactSeller = (product: Product) => {
    const phone = normalizeNigerianNumber(
      product.seller_whatsapp || ""
    );

    if (!/^234[789][01]\d{8}$/.test(phone)) {
      alert("This seller has not provided a valid WhatsApp number.");
      return;
    }

    const message = `Hello, I saw your ${product.name} on CampusLink. Is it still available?`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const dark = theme === "dark";

  return (
    <main
      className={`min-h-screen transition-colors duration-300 ${
        dark
          ? "bg-slate-950 text-white"
          : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* NAVIGATION */}

      <nav
        className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
          dark
            ? "border-slate-800 bg-slate-950/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link
            href="/marketplace"
            className="text-2xl font-black tracking-tight"
          >
            <span className="text-blue-600">Campus</span>
            Link<span className="text-blue-600">.</span>
          </Link>

          <div className="hidden items-center gap-7 text-sm font-semibold md:flex">
            <Link href="/dashboard" className="hover:text-blue-500">
              Home
            </Link>

            <Link href="/marketplace" className="text-blue-500">
              Marketplace
            </Link>

            <Link href="/login" className="hover:text-blue-500">
              Account
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label="Select theme"
              className={`rounded-lg border px-2 py-2 text-sm ${
                dark
                  ? "border-slate-700 bg-slate-900"
                  : "border-slate-200 bg-white"
              }`}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>

            <button
              onClick={() => setShowForm(true)}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
            >
              + Sell Product
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}

      <section className="relative overflow-hidden bg-linear-to-br from-slate-950 via-blue-950 to-slate-900 px-5 py-20 text-white">
        <div className="absolute -right-20 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="absolute -bottom-40 left-20 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <span className="mb-5 inline-block rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-blue-300">
            The CampusLink Marketplace
          </span>

          <h1 className="max-w-3xl text-4xl font-black leading-tight md:text-6xl">
            Discover. Buy. Sell.
            <span className="block text-blue-400">
              Everything Campus.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 md:text-lg">
            Find what you need, discover student businesses and
            connect with campus vendors across Nigerian universities.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <button
              onClick={() => setShowForm(true)}
              className="rounded-xl bg-blue-600 px-7 py-3.5 font-bold hover:bg-blue-500"
            >
              Start Selling
            </button>

            <a
              href="#products"
              className="rounded-xl border border-white/30 px-7 py-3.5 font-bold hover:bg-white/10"
            >
              Explore Products
            </a>
          </div>

          <div className="mt-12 grid max-w-xl grid-cols-3 gap-5 border-t border-white/10 pt-7">
            <div>
              <p className="text-2xl font-black">24/7</p>
              <p className="text-xs text-slate-400">Campus access</p>
            </div>

            <div>
              <p className="text-2xl font-black">Nigeria</p>
              <p className="text-xs text-slate-400">Wide reach</p>
            </div>

            <div>
              <p className="text-2xl font-black">Easy</p>
              <p className="text-xs text-slate-400">Seller connection</p>
            </div>
          </div>
        </div>
      </section>

      {/* MARKETPLACE */}

      <section id="products" className="mx-auto max-w-7xl px-5 py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-600">
              Explore the community
            </p>

            <h2 className="text-3xl font-black md:text-4xl">
              Campus Marketplace
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Discover products from students and campus vendors.
            </p>
          </div>

          <p className="text-sm font-semibold text-slate-500">
            {filteredProducts.length} products found
          </p>
        </div>

        {/* SEARCH AND SORT */}

        <div
          className={`mb-7 flex flex-col gap-3 rounded-2xl border p-4 md:flex-row ${
            dark
              ? "border-slate-800 bg-slate-900"
              : "border-slate-200 bg-white"
          }`}
        >
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, sellers or universities..."
            className={`min-w-0 flex-1 rounded-xl border px-4 py-3 outline-none focus:border-blue-500 ${
              dark
                ? "border-slate-700 bg-slate-950 text-white"
                : "border-slate-200 bg-slate-50"
            }`}
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className={`rounded-xl border px-4 py-3 ${
              dark
                ? "border-slate-700 bg-slate-950"
                : "border-slate-200 bg-white"
            }`}
          >
            <option value="newest">Newest first</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>

        {/* CATEGORY FILTERS */}

        <div className="mb-9 flex gap-2 overflow-x-auto pb-3">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold ${
                category === item
                  ? "bg-blue-600 text-white"
                  : dark
                    ? "bg-slate-800 text-slate-300"
                    : "bg-white text-slate-600 hover:bg-blue-50"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* ERROR MESSAGE */}

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        {/* PRODUCT LIST */}

        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="text-slate-500">Loading marketplace...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            className={`rounded-3xl border py-20 text-center ${
              dark
                ? "border-slate-800 bg-slate-900"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="mb-4 text-5xl">🛍️</div>

            <h3 className="text-xl font-bold">No products found</h3>

            <p className="mt-2 text-sm text-slate-500">
              Try another search or publish the first product.
            </p>

            <button
              onClick={() => setShowForm(true)}
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
            >
              Add a Product
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className={`group overflow-hidden rounded-2xl border transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  dark
                    ? "border-slate-800 bg-slate-900"
                    : "border-slate-200 bg-white"
                }`}
              >
                {/* PRODUCT IMAGE AND FAVOURITE */}

                <div className="relative">
                  <Link
                    href={`/product/${product.id}`}
                    aria-label={`View ${product.name}`}
                    className="relative flex h-52 items-center justify-center overflow-hidden bg-linear-to-br from-blue-100 to-slate-200"
                  >
                    {product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-7xl">
                        {product.emoji || "📦"}
                      </span>
                    )}

                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-800">
                      {product.condition}
                    </span>
                  </Link>

                  <button
                    onClick={() => toggleFavorite(product.id)}
                    aria-label="Toggle favourite"
                    className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-md"
                  >
                    {favorites.includes(product.id) ? "❤️" : "♡"}
                  </button>
                </div>

                {/* PRODUCT INFORMATION */}

                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    {product.category}
                  </p>

                  <Link href={`/product/${product.id}`}>
                    <h3 className="mt-2 line-clamp-1 text-lg font-bold hover:text-blue-600">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="mt-3 text-2xl font-black text-blue-600">
                    ₦{Number(product.price).toLocaleString("en-NG")}
                  </p>

                  <div className="mt-4 border-t border-slate-200/50 pt-4">
                    <Link
                      href={`/store/${product.seller_id}`}
                      className="block truncate text-sm font-bold text-blue-600 hover:underline"
                    >
                      {product.seller_name}
                    </Link>

                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      🎓 {product.university}
                    </p>
                  </div>

                  {/* VIEW PRODUCT DETAILS */}

                  <Link
                    href={`/product/${product.id}`}
                    className="mt-5 block w-full rounded-xl border border-blue-600 py-3 text-center text-sm font-bold text-blue-600 transition hover:bg-blue-50"
                  >
                    View Product Details
                  </Link>

                  {/* CONTACT SELLER */}

                  <button
                    onClick={() => contactSeller(product)}
                    className="mt-3 w-full rounded-xl bg-green-600 py-3 text-sm font-bold text-white transition hover:bg-green-700"
                  >
                    Contact Seller on WhatsApp
                  </button>

                  {/* VISIT STORE */}

                  <Link
                    href={`/store/${product.seller_id}`}
                    className="mt-3 block w-full rounded-xl bg-slate-800 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-700"
                  >
                    Visit Seller&apos;s Store
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* SELLER PROMOTION */}

      <section className="mx-auto max-w-7xl px-5 pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-blue-700 to-indigo-900 p-8 text-white md:p-14">
          <div className="relative z-10 max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-blue-200">
              Grow your campus business
            </p>

            <h2 className="mt-4 text-3xl font-black md:text-5xl">
              Your next customer could be on CampusLink.
            </h2>

            <p className="mt-5 leading-7 text-blue-100">
              Showcase your products, reach students and grow your
              business within the university community.
            </p>

            <button
              onClick={() => setShowForm(true)}
              className="mt-8 rounded-xl bg-white px-7 py-3.5 font-bold text-blue-700 hover:bg-blue-50"
            >
              Publish a Product
            </button>
          </div>
        </div>
      </section>

      {/* PUBLISH PRODUCT MODAL */}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div
            className={`my-auto w-full max-w-lg rounded-3xl p-6 shadow-2xl md:p-8 ${
              dark ? "bg-slate-900 text-white" : "bg-white text-slate-900"
            }`}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-blue-600">
                  CAMPUSLINK SELLER
                </p>

                <h2 className="mt-1 text-2xl font-black">
                  Publish Product
                </h2>
              </div>

              <button
                onClick={() => setShowForm(false)}
                className="text-2xl text-slate-500"
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={addProduct} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Name
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. HP Laptop"
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Price (₦)
                </label>

                <input
                  required
                  type="number"
                  min="1"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                  placeholder="Enter price"
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Category
                  </label>

                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3"
                  >
                    {categories
                      .filter((item) => item !== "All")
                      .map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Condition
                  </label>

                  <select
                    value={form.condition}
                    onChange={(e) =>
                      setForm({ ...form, condition: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3"
                  >
                    <option>New</option>
                    <option>Used</option>
                    <option>Fairly Used</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  University
                </label>

                <select
                  value={form.university}
                  onChange={(e) =>
                    setForm({ ...form, university: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-3"
                >
                  {universities.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  WhatsApp Number
                </label>

                <input
                  required
                  type="tel"
                  value={form.seller_whatsapp}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      seller_whatsapp: e.target.value,
                    })
                  }
                  placeholder="08012345678"
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Nigerian number linked to your WhatsApp account.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Upload Product Photo (Optional)
                </label>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0] || null;

                    if (
                      selectedFile &&
                      selectedFile.size > 5 * 1024 * 1024
                    ) {
                      alert("Please choose an image smaller than 5 MB.");
                      e.target.value = "";
                      setImageFile(null);
                      return;
                    }

                    setImageFile(selectedFile);

                    if (selectedFile) {
                      setForm({ ...form, image_url: "" });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 text-sm"
                />

                <p className="mt-1 text-xs text-slate-500">
                  JPG, PNG or WebP. Maximum size: 5 MB.
                  {imageFile ? ` Selected: ${imageFile.name}` : ""}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Or paste an image URL
                </label>

                <input
                  type="url"
                  value={form.image_url}
                  onChange={(e) => {
                    setForm({ ...form, image_url: e.target.value });

                    if (e.target.value) {
                      setImageFile(null);
                    }
                  }}
                  placeholder="https://example.com/image.jpg"
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Emoji
                </label>

                <input
                  value={form.emoji}
                  onChange={(e) =>
                    setForm({ ...form, emoji: e.target.value })
                  }
                  placeholder="📦"
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-4 py-3"
                />
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="w-full rounded-xl bg-blue-600 py-4 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {publishing ? "Publishing..." : "Publish Product"}
              </button>

              <p className="text-center text-xs text-slate-500">
                Your product will appear in the CampusLink marketplace.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* FOOTER */}

      <footer
        className={`border-t px-5 py-8 text-center ${
          dark
            ? "border-slate-800 bg-slate-950"
            : "border-slate-200 bg-white"
        }`}
      >
        <p className="text-lg font-black">
          <span className="text-blue-600">Campus</span>Link.
        </p>

        <p className="mt-2 text-xs text-slate-500">
          CONNECT. DISCOVER. TRADE. BELONG.
        </p>

        <p className="mt-4 text-xs text-slate-500">
          © 2026 CampusLink. All rights reserved.
        </p>
      </footer>
    </main>
  );
}