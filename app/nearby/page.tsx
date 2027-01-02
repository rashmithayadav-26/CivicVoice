"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

type Near = { id: number; title: string; category: string; status: string; lat: number; lng: number; meters: number };

export default function NearbyPage() {
  const [list, setList] = useState<Near[]>([]);
  const [message, setMessage] = useState("");

  function find() {
    setMessage("Getting your location...");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const { data, error } = await supabase.rpc("nearby_issues", {
          p_lat: coords.latitude, p_lng: coords.longitude, p_radius: 2000,
        });
        setList((data || []) as Near[]);
        setMessage(error?.message || (data?.length ? "" : "No open issues within 2 km."));
      },
      () => setMessage("Allow location access and try again.")
    );
  }

  return (
    <main className="mx-auto max-w-xl p-5 pb-20">
      <a href="/" className="text-blue-700">← Home</a>
      <h1 className="mt-4 text-2xl font-bold">Issues near you</h1>
      <button onClick={find} className="mt-4 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white">Find nearby issues</button>
      {message && <p className="mt-3">{message}</p>}
      {list.map((i) => (
        <div key={i.id} className="mt-3 rounded-xl border p-4">
          <p className="font-semibold">{i.title}</p>
          <p className="text-sm">{i.category} · {i.status} · {Math.round(i.meters)} m away</p>
          <a href={`/issue/${i.id}`} className="mr-4 text-blue-700 underline">Details and support</a>
          <a href={`https://www.openstreetmap.org/?mlat=${i.lat}&mlon=${i.lng}#map=18/${i.lat}/${i.lng}`} target="_blank" rel="noreferrer" className="text-blue-700 underline">View on map</a>
        </div>
      ))}
    </main>
  );
}
