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

  useEffect(() => {
    async function loadStore() {
      setLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("seller_id", sellerId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Store loading error:", error.message);
      } else if (data && data.length > 0) {
        const vendorProducts = data as Product[];

        setProducts(vendorProducts);
        setVendorName(vendorProducts[0].seller_name || "CampusLink Vendor");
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

              <p className="text-slate-400 mt-2">🎓 {university}</p>

              <p className="text-yellow-400 mt-3 font-semibold">
                CampusLink Vendor
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-6 text-slate-300">
            <p>
              <span className="font-bold text-white">{products.length}</span>{" "}
              Products
            </p>

            <p>CampusLink Marketplace Seller</p>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-12">
        <h2 className="text-2xl font-extrabold mb-8">
          Products from {vendorName}
        </h2>

        {loading ? (
          <p className="text-slate-400">Loading vendor store...</p>
        ) : products.length === 0 ? (
          <div className="bg-slate-900 rounded-2xl p-10 text-center">
            <p className="text-slate-400">
              This vendor has not uploaded any products yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {products.map((product) => (
              <Link
                href={`/product/${product.id}`}
                key={product.id}
                className="bg-slate-900 rounded-2xl overflow-hidden border border-white/10 hover:border-yellow-400/60 transition group"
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

                  <h3 className="text-lg font-bold mt-2">{product.name}</h3>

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