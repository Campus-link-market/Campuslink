"use client";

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
  created_at: string;
};

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [showImage, setShowImage] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Product loading error:", error.message);
        setProduct(null);
      } else {
        setProduct(data as Product | null);
      }

      setLoading(false);
    }

    void loadProduct();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading product...
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold">Product not found</h1>

        <Link href="/marketplace" className="mt-5 text-blue-400">
          Return to Marketplace
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      <header className="border-b border-white/10 px-6 py-5 flex justify-between items-center">
        <Link href="/marketplace" className="text-blue-400">
          ← Marketplace
        </Link>

        <h1 className="text-xl font-extrabold">
          Campus<span className="text-blue-400">Link</span>
        </h1>
      </header>

      <div className="max-w-6xl mx-auto px-5 py-10 grid md:grid-cols-2 gap-10">

        <div>
          <button
            type="button"
            onClick={() => {
              if (product.image_url) setShowImage(true);
            }}
            className="bg-slate-900 rounded-3xl overflow-hidden h-112.5 w-full flex items-center justify-center border border-white/10"
          >
            {product.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-8xl">
                {product.emoji || "📦"}
              </span>
            )}
          </button>

          {product.image_url && (
            <p className="text-center text-slate-400 text-sm mt-3">
              Click image to view full screen
            </p>
          )}
        </div>

        <div className="flex flex-col justify-center">

          <p className="text-blue-400 uppercase text-sm font-semibold">
            {product.category}
          </p>

          <h1 className="text-4xl font-bold mt-3">
            {product.name}
          </h1>

          <p className="text-3xl font-extrabold text-blue-400 mt-5">
            ₦{Number(product.price).toLocaleString("en-NG")}
          </p>

          <div className="mt-8 space-y-4 text-slate-300">
            <p>
              <span className="text-slate-500">Condition:</span>{" "}
              {product.condition || "Not specified"}
            </p>

            <p>
              <span className="text-slate-500">University:</span>{" "}
              {product.university || "Not specified"}
            </p>

            <p>
              <span className="text-slate-500">Seller:</span>{" "}
              {product.seller_name || "CampusLink Seller"}
            </p>
          </div>

          <Link
            href={`/store/${product.seller_id}`}
            className="mt-10 block text-center bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl"
          >
            Visit Seller&apos;s Store →
          </Link>

          <Link
            href="/marketplace"
            className="mt-4 block text-center border border-white/20 hover:bg-white/10 py-4 rounded-xl"
          >
            Continue Shopping
          </Link>

        </div>
      </div>

      {showImage && product.image_url && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setShowImage(false)}
        >
          <button
            onClick={() => setShowImage(false)}
            className="absolute top-6 right-6 text-white text-5xl"
            aria-label="Close image viewer"
          >
            ×
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image_url}
            alt={product.name}
            onClick={(event) => event.stopPropagation()}
            className="max-w-full max-h-[90vh] object-contain"
          />
        </div>
      )}

    </main>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
          Loading product page...
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}