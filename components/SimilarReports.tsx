"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Near = { id: number; title: string; meters: number };

// Warns about open complaints of the same category within 100 m
export default function SimilarReports({ lat, lng, category }: { lat: number | null; lng: number | null; category: string }) {
  const [list, setList] = useState<Near[]>([]);

  useEffect(() => {
    let active = true;
    setList([]);
    if (lat === null || lng === null || !category) return;
    supabase
      .rpc("nearby_issues", { p_lat: lat, p_lng: lng, p_radius: 100, p_category: category })
      .then(({ data }) => { if (active) setList((data || []) as Near[]); });
    return () => { active = false; };
  }, [lat, lng, category]);

  if (!list.length) return null;

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-black">
      <p className="font-semibold">Similar reports nearby. Is yours one of these?</p>
      {list.slice(0, 3).map((i) => (
        <a key={i.id} href={`/issue/${i.id}`} className="mt-2 block text-blue-700 underline">
          #{i.id} {i.title} ({Math.round(i.meters)} m) – support it instead
        </a>
      ))}
    </div>
  );
}
