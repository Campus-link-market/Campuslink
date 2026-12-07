"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type VendorProfile = {
  id: string;
  business_name: string;
  university: string | null;
  description: string | null;
  profile_image: string | null;
  whatsapp: string | null;
  is_verified: boolean;
};

export default function VendorProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [university, setUniversity] = useState("");
  const [description, setDescription] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setMessage("Please log in to manage your vendor profile.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("vendor_profiles")
        .select("*")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
      } else if (data) {
        const vendor = data as VendorProfile;

        setProfile(vendor);
        setBusinessName(vendor.business_name || "");
        setUniversity(vendor.university || "");
        setDescription(vendor.description || "");
        setWhatsapp(vendor.whatsapp || "");
        setProfileImage(vendor.profile_image || "");
      }

      setLoading(false);
    }

    loadProfile();
  }, []);

  function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must not exceed 5MB.");
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
    setMessage("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    const { data: authData } = await supabase.auth.getUser();
    const user = authData.user;

    if (!user) {
      setMessage("Please log in before saving your profile.");
      setSaving(false);
      return;
    }

    if (!businessName.trim()) {
      setMessage("Please enter your business name.");
      setSaving(false);
      return;
    }

    let imageUrl = profileImage;

    if (imageFile) {
      const extension =
        imageFile.name.split(".").pop()?.toLowerCase() || "jpg";

      const filePath = `${user.id}/profile-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, imageFile, {
          upsert: true,
          contentType: imageFile.type,
        });

      if (uploadError) {
        setMessage("Image upload failed: " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data: publicData } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      imageUrl = publicData.publicUrl;
    }

    const profileData = {
      id: user.id,
      business_name: businessName.trim(),
      university: university.trim(),
      description: description.trim(),
      whatsapp: whatsapp.trim(),
      profile_image: imageUrl || null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("vendor_profiles")
      .upsert(profileData, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      setMessage("Profile saving failed: " + error.message);
      setSaving(false);
      return;
    }

    setProfile(data as VendorProfile);
    setProfileImage(imageUrl);
    setImageFile(null);
    setPreview("");
    setMessage("Profile saved successfully! Redirecting to dashboard...");

    router.push("/dashboard");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Loading vendor profile...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <header className="mx-auto mb-8 flex max-w-3xl items-center justify-between">
        <Link
          href="/marketplace"
          className="text-sm text-slate-300 hover:text-yellow-400"
        >
          ← Marketplace
        </Link>

        <h1 className="text-2xl font-extrabold">
          Campus<span className="text-yellow-400">Link</span>
        </h1>
      </header>

      <section className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-xl sm:p-8">
        <h2 className="mb-2 text-2xl font-bold">
          Vendor Profile
        </h2>

        <p className="mb-8 text-sm text-slate-400">
          Set up your store profile so students can discover your business.
        </p>

        <form onSubmit={saveProfile} className="space-y-6">
          <div>
            <label className="mb-3 block text-sm font-semibold">
              Store Profile Picture
            </label>

            <div className="flex flex-wrap items-center gap-5">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-slate-800">
                {preview || profileImage ? (
                  <img
                    src={preview || profileImage}
                    alt="Store profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-4xl">🏪</span>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-upload"
                  className="inline-block cursor-pointer rounded-lg bg-yellow-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300"
                >
                  📷 Choose Photo From Gallery
                </label>

                <input
                  id="profile-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />

                <p className="mt-2 text-xs text-slate-400">
                  JPG, PNG or other image formats. Maximum 5MB.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Business / Store Name *
            </label>

            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Enter your store name"
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none focus:border-yellow-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              University
            </label>

            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="Enter your university"
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none focus:border-yellow-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Store Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell students about your business..."
              rows={4}
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none focus:border-yellow-400"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              WhatsApp Number
            </label>

            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="e.g. 08012345678"
              className="w-full rounded-lg border border-white/10 bg-slate-800 px-4 py-3 text-white outline-none focus:border-yellow-400"
            />
          </div>

          {profile?.is_verified && (
            <p className="text-sm font-semibold text-green-400">
              ✓ Your vendor account is verified.
            </p>
          )}

          {message && (
            <p className="rounded-lg bg-slate-800 p-3 text-sm text-yellow-300">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-yellow-400 px-6 py-4 font-bold text-slate-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving Profile..."
              : profile
                ? "Update Profile & Go to Dashboard"
                : "Create Profile & Go to Dashboard"}
          </button>
        </form>
      </section>
    </main>
  );
}