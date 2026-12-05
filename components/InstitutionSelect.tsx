"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Institution = {
  id: number;
  name: string;
  institution_type: string;
  state: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

export default function InstitutionSelect({
  value,
  onChange,
  required = true,
}: Props) {
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadInstitutions() {
      const { data, error } = await supabase
        .from("institutions")
        .select("id, name, institution_type, state")
        .order("name");

      if (error) {
        console.error("Institution loading error:", error.message);
      } else {
        setInstitutions(data || []);
      }

      setLoading(false);
    }

    loadInstitutions();
  }, []);

  const filteredInstitutions = institutions.filter((institution) =>
    institution.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full space-y-2">

      <label className="block text-sm font-medium">
        Select your institution
      </label>

      <input
        type="text"
        placeholder="Search your university, polytechnic or college..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full rounded-xl border p-3"
      />

      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full rounded-xl border p-3"
      >
        <option value="">
          {loading ? "Loading institutions..." : "Choose your institution"}
        </option>

        {filteredInstitutions.map((institution) => (
          <option key={institution.id} value={institution.name}>
            {institution.name} — {institution.state}
          </option>
        ))}
      </select>

      {!loading && institutions.length === 0 && (
        <p className="text-sm text-red-500">
          No institutions have been added yet.
        </p>
      )}

    </div>
  );
}