"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

function official(category: string) {
  if (["Water Supply", "Drainage and Waterlogging"].includes(category))
    return ["Water Board (HMWSSB)", "https://hyderabadwater.gov.in"];
  if (category === "Public Safety")
    return ["TGSPDCL (electric hazards)", "https://webportal.tgsouthernpower.org"];
  return ["GHMC", "https://ghmc.gov.in"];
}

type Props = { id: number; category: string; savedRef: string | null; savedDate: string | null };

export default function ReferenceBox({ id, category, savedRef, savedDate }: Props) {
  const [ref, setRef] = useState(savedRef || "");
  const [date, setDate] = useState(savedDate || "");
  const [note, setNote] = useState("");
  const [name, url] = official(category);
  const due = date !== "" && date <= new Date().toLocaleDateString("en-CA");

  async function save() {
    const { error } = await supabase.rpc("save_reference", { p_id: id, p_ref: ref, p_date: date || null });
    setNote(error ? error.message : "Saved");
  }

  const input = "mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-black";
  return (
    <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
      <a href={url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">
        File officially with {name}
      </a>
      <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Official complaint number" className={input} />
      <label className="mt-2 block">Remind me on<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} /></label>
      <button onClick={save} className="mt-2 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">Save</button>
      <span className="ml-3">{note}</span>
      {due && <p className="mt-2 font-semibold text-red-700">⏰ Follow-up is due</p>}
    </div>
  );
}
