"use client";

/* eslint-disable @next/next/no-img-element */

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  price: number;
  category: string;
  seller_id: string;
  seller_name: string;
  university: string;
  condition: string;
  emoji: string | null;
  image_url: string | null;
};

function VendorStoreContent() {
  const params = useParams<{ id: string }>();
  const sellerId = params.id;

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [vendorName, setVendorName] = useState("CampusLink Vendor");
  const [university, setUniversity] = useState("University not specified");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const isOwner = currentUserId === sellerId;

  useEffect(() => {
    async function loadStore() {
      setLoading(true);

      const { data: authData } = await supabase.auth.getUser();

      setCurrentUserId(authData.user?.id ?? null);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Store loading error:", error.message);
        setMessage("Unable to load this vendor's products.");
      } else if (data && data.length > 0) {
        const vendorProducts = data as Product[];

        setProducts(vendorProducts);
        setVendorName(
          vendorProducts[0].seller_name || "CampusLink Vendor"
        );
        setUniversity(
          vendorProducts[0].university || "University not specified"
        );
      } else {
        setProducts([]);
      }

      setLoading(false);
    }

    if (sellerId) {
      loadStore();
    }
  }, [sellerId]);

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setMessage("");
    setDeletingId(product.id);

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      setMessage("Please log in before deleting a product.");
      setDeletingId(null);
      return;
    }

    if (authData.user.id !== product.seller_id) {
      setMessage("You can only delete your own products.");
      setDeletingId(null);
      return;
    }

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)
      .eq("seller_id", authData.user.id);

    if (error) {
      console.error("Delete error:", error.message);
      setMessage("Deletion failed: " + error.message);
    } else {
      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );
      setMessage("Product deleted successfully.");
    }

    setDeletingId(null);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-white/10 px-6 py-5 flex justify-between items-center">
        <Link href="/marketplace" className="text-yellow-400">
          ← Marketplace
        </Link>

        <h1 className="text-xl font-extrabold">
          Campus<span className="text-yellow-400">Link</span>
        </h1>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-12">
        <div className="bg-slate-900 border border-white/10 rounded-3xl p-8">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-yellow-400 text-slate-950 flex items-center justify-center text-4xl font-bold">
              {vendorName.charAt(0).toUpperCase()}
            </div>

            <div>
              <h1 className="text-3xl font-extrabold">{vendorName}</h1>

              <p className="text-slate-400 mt-2">
                🎓 {university}
              </p>

              <p className="text-yellow-400 mt-3 font-semibold">
                CampusLink Vendor
              </p>

              <div className="mt-3 text-xs text-slate-400 break-all">
  <p>Logged-in user ID: {currentUserId || "Not detected"}</p>
  <p>Store seller ID: {sellerId || "Not detected"}</p>
  <p>
    Ownership recognised: {isOwner ? "YES" : "NO"}
  </p>
</div>
              
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 text-slate-300">
            <p>
              <span className="font-bold text-white">
                {products.length}
              </span>{" "}
              Products
            </p>

            <p>CampusLink Marketplace Seller</p>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-12">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <h2 className="text-2xl font-extrabold">
            Products from {vendorName}
          </h2>

          {isOwner && (
            <Link
              href="/marketplace"
              className="bg-yellow-400 text-slate-950 px-5 py-3 rounded-xl font-bold hover:bg-yellow-300"
            >
              Go to Marketplace
            </Link>
          )}
        </div>

        {message && (
          <div className="mb-6 bg-slate-800 border border-white/10 rounded-xl p-4 text-sm">
            {message}
          </div>
        )}

        {loading ? (
          <p className="text-slate-400">
            Loading vendor store...
          </p>
        ) : products.length === 0 ? (
          <div className="bg-slate-900 rounded-2xl p-10 text-center">
            <p className="text-slate-400">
              This vendor has not uploaded any products yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {products.map((product) => (
              <article
                key={product.id}
                className="bg-slate-900 rounded-2xl overflow-hidden border border-white/10"
              >
                <Link
                  href={`/product/${product.id}`}
                  className="block group"
                >
                  <div className="h-64 bg-slate-800 flex items-center justify-center overflow-hidden">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <span className="text-7xl">
                        {product.emoji || "📦"}
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="text-xs uppercase text-yellow-400 font-semibold">
                      {product.category}
                    </p>

                    <h3 className="text-lg font-bold mt-2">
                      {product.name}
                    </h3>

                    <p className="text-xl font-extrabold text-yellow-400 mt-3">
                      ₦{Number(product.price).toLocaleString("en-NG")}
                    </p>

                    <p className="text-slate-400 text-sm mt-2">
                      {product.condition || "Condition not specified"}
                    </p>

                    <p className="text-yellow-400 text-sm font-semibold mt-5">
                      View Product →
                    </p>
                  </div>
                </Link>

                {isOwner && (
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => deleteProduct(product)}
                      disabled={deletingId === product.id}
                      className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition"
                    >
                      {deletingId === product.id
                        ? "Deleting..."
                        : "🗑 Delete Product"}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function VendorStorePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 text-white p-10">
          Loading vendor store...
        </main>
      }
    >
      <VendorStoreContent />
    </Suspense>
  );
}