"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import SimilarReports from "../../components/SimilarReports";
import { useLanguage } from "../../lib/language";
import { CIVIC_CATEGORIES } from "../../lib/categories";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Resizes large phone photos so they upload quickly and fit the AI limit
async function shrink(file: File): Promise<File> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/jpeg", 0.8)
    );
    if (!blob) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function ReportPage() {
  const router = useRouter();
  const { t, lang } = useLanguage();

  const [authChecking, setAuthChecking] = useState(true);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [aiStatus, setAiStatus] = useState("");
  const [aiPriority, setAiPriority] = useState<string | null>(null);
  const latestPhoto = useRef<File | null>(null);

  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);

  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationMessage, setLocationMessage] = useState("");
  const [gettingLocation, setGettingLocation] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (!session) {
        router.replace("/login");
        return;
      }

      setAuthChecking(false);
    }

    checkAuthentication();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (!session) {
        router.replace("/login");
      } else {
        setAuthChecking(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const original = event.target.files?.[0];

    if (!original) return;

    setMessage("Preparing photo...");
    const file = await shrink(original);
    setMessage("");

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setMessage("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setMessage("Please select an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
        setPhotoName(file.name);
        setSelectedPhoto(file);
        setMessage("");
      }
    };

    reader.readAsDataURL(file);
    analyze(file);
    getCurrentLocation();
  }

  async function analyze(file: File) {
    latestPhoto.current = file;
    setAiPriority(null);
    setAiStatus("AI is reading your photo...");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const body = new FormData();
      body.append("photo", file);
      const res = await fetch("/api/analyze-issue", {
        method: "POST",
        headers: { Authorization: `Bearer ${session?.access_token}` },
        body,
      });
      const data = await res.json();
      if (latestPhoto.current !== file) return;
      if (!res.ok) {
        setAiStatus(data.error);
        return;
      }
      setTitle(data.title);
      setAiPriority(data.priority || null);
      setCategory(data.category);
      setSubcategory(data.subcategory);
      setDescription(data.description);
      setAiStatus("✨ AI Suggested (Editable)");
    } catch {
      if (latestPhoto.current === file) {
        setAiStatus("AI is unavailable. Fill the form manually.");
      }
    }
  }

  function clearSuggestion() {
    latestPhoto.current = null;
    setTitle("");
    setCategory("");
    setSubcategory("");
    setDescription("");
    setAiStatus("");
  }

  function removePhoto() {
    latestPhoto.current = null;
    setAiStatus("");
    setPhotoPreview("");
    setPhotoName("");
    setSelectedPhoto(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  // Turns GPS coordinates into an address using OpenStreetMap
  async function fillAddress(lat: number, lng: number) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      const data = await res.json();
      if (data.display_name) setLocation(data.display_name.slice(0, 150));
    } catch {
      setLocationMessage("Location captured. Please type the address.");
    }
  }

  function getCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Your browser does not support location access.");
      return;
    }

    setGettingLocation(true);
    setLocationMessage("Getting your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        fillAddress(position.coords.latitude, position.coords.longitude);
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationMessage("Location captured successfully!");
        setGettingLocation(false);
      },
      () => {
        setLocationMessage(
          "Location access denied or unavailable. Please try again."
        );
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanTitle = title.trim();
    const cleanCategory = category.trim();
    const cleanLocation = location.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle || cleanTitle.length > 100) {
      setMessage("Title must contain between 1 and 100 characters.");
      return;
    }

    if (!cleanCategory || cleanCategory.length > 50) {
      setMessage("Please select a valid issue category.");
      return;
    }

    if (!cleanLocation || cleanLocation.length > 150) {
      setMessage("Location must contain between 1 and 150 characters.");
      return;
    }

    if (!cleanDescription || cleanDescription.length > 2000) {
      setMessage("Description must contain between 1 and 2,000 characters.");
      return;
    }

    if (
      selectedPhoto &&
      (!ALLOWED_PHOTO_TYPES.includes(selectedPhoto.type) ||
        selectedPhoto.size > MAX_PHOTO_SIZE)
    ) {
      setMessage("Please select a JPG, PNG or WebP image smaller than 5 MB.");
      return;
    }

    if (!subcategory) {
      setMessage("Please select a sub-category.");
      return;
    }

    if (latitude === null || longitude === null) {
      setMessage("Please tap Get Current Location while at the issue spot.");
      return;
    }

    setSubmitting(true);
    setMessage("Checking your account...");

    let uploadedPhotoPath: string | null = null;
    let issueSaved = false;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setMessage("Please log in before reporting an issue.");
        router.replace("/login");
        return;
      }

      setMessage("Submitting your complaint...");

      let photoUrl: string | null = null;

      if (selectedPhoto) {
        const fileExtension =
          selectedPhoto.type === "image/jpeg"
            ? "jpg"
            : selectedPhoto.type === "image/png"
              ? "png"
              : "webp";

        const filePath = `${user.id}/${crypto.randomUUID()}.${fileExtension}`;

        const { error: uploadError } = await supabase.storage
          .from("issue-photos")
          .upload(filePath, selectedPhoto, {
            contentType: selectedPhoto.type,
            upsert: false,
          });

        if (uploadError) {
          throw uploadError;
        }

        uploadedPhotoPath = filePath;

        const { data: publicUrlData } = supabase.storage
          .from("issue-photos")
          .getPublicUrl(filePath);

        photoUrl = publicUrlData.publicUrl;
      }

      const { data, error } = await supabase
        .from("issues")
        .insert({
          title: cleanTitle,
          category: cleanCategory,
          subcategory,
          ai_priority: aiPriority,
          location: cleanLocation,
          latitude,
          longitude,
          description: cleanDescription,
          photo_name: photoName || null,
          photo_url: photoUrl,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      issueSaved = true;

      setMessage("Your complaint and photo were saved successfully!");

      setTitle("");
      setCategory("");
      setSubcategory("");
      setAiStatus("");
      latestPhoto.current = null;
      setLocation("");
      setDescription("");
      setPhotoName("");
      setPhotoPreview("");
      setSelectedPhoto(null);
      setLatitude(null);
      setLongitude(null);
      setLocationMessage("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Complaint submission error:", error);

      if (uploadedPhotoPath && !issueSaved) {
        const { error: cleanupError } = await supabase.storage
          .from("issue-photos")
          .remove([uploadedPhotoPath]);

        if (cleanupError) {
          console.error(
            "Uploaded photo cleanup failed:",
            cleanupError
          );
        } else {
          console.log("Unused uploaded photo removed successfully.");
        }
      }

      setMessage(
        `Unable to submit complaint: ${(error as { message?: string }).message}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-700">
          Checking your login...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <a href="/" className="font-semibold text-blue-700">
          ← {t("Back to Home")}
        </a>

        <div className="mt-8 rounded-2xl bg-white p-8 shadow-sm">
          <p className="font-semibold text-blue-700">
            MAKE YOUR VOICE HEARD
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            {t("Report a Civic Issue")}
          </h1>

          <p className="mt-3 text-slate-700">
            {t("Tell us about a problem in your community.")}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6">
            <div>
              <label className="mb-2 block font-semibold text-black">
                {t("Upload an Issue Photo")}
              </label>
              <p className="mb-3 rounded-lg bg-blue-50 p-3 text-sm font-medium text-blue-800">
                {{
                  en: "✨ Start with a photo. AI fills in the details for you to check.",
                  te: "✨ ముందుగా ఫోటో పెట్టండి. AI వివరాలను నింపుతుంది, మీరు సరిచూసుకోండి.",
                  hi: "✨ पहले फोटो डालें। AI जानकारी भर देगा, आप जाँच लें।",
                }[lang]}
              </p>
              <label className="mb-3 block cursor-pointer rounded-lg bg-blue-700 px-4 py-3 text-center font-semibold text-white">
                📷 {t("Take Photo")}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onClick={(e) => (e.currentTarget.value = "")}
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>

              <p className="mb-2 font-semibold text-black">
                🖼️ Or choose from gallery / files
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="w-full rounded-lg border border-slate-300 bg-white p-3 text-black"
              />

              <p className="mt-2 text-sm font-medium text-black">
                Optional: JPG, PNG or WebP image up to 5 MB.
              </p>

              {photoPreview && (
                <div className="mt-4 rounded-xl border border-slate-200 p-3">
                  <p className="mb-2 font-semibold text-black">
                    Image Preview
                  </p>

                  <img
                    src={photoPreview}
                    alt="Selected complaint"
                    className="h-56 w-full rounded-lg object-cover"
                  />

                  <p className="mt-2 text-sm text-slate-700">
                    {photoName}
                  </p>

                  <button
                    type="button"
                    onClick={removePhoto}
                    className="mt-2 rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700 hover:bg-red-100"
                  >
                    Remove Photo
                  </button>
                </div>
              )}
              {aiStatus && (
                <p className="mt-2 text-sm font-semibold text-blue-700">{aiStatus}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block font-semibold text-black">
                {t("Issue Title")}
              </label>
              <input
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Large pothole near main road"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black placeholder:text-slate-500 outline-none focus:border-blue-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                {title.length}/100 characters
              </p>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-black">
                {t("Issue Category")}
              </label>
              <select
                required
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSubcategory("");
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-blue-600"
              >
                <option value="">{t("Select a category")}</option>
                {Object.keys(CIVIC_CATEGORIES).map((c) => (
                  <option key={c} value={c}>{t(c)}</option>
                ))}
              </select>

              <select
                required
                aria-label="Sub-category"
                value={subcategory}
                disabled={!category}
                onChange={(e) => setSubcategory(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-blue-600"
              >
                <option value="">{t("Select a sub-category")}</option>
                {(CIVIC_CATEGORIES[category] || []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {aiStatus && (
                <div className="mt-2 flex items-center justify-between text-sm text-blue-700">
                  <span>{aiStatus}</span>
                  <button type="button" onClick={clearSuggestion} className="font-semibold underline">
                    Clear / Reset
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block font-semibold text-black">
                {t("Issue Location")}
              </label>
              <input
                required
                maxLength={150}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter area, street or landmark"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black placeholder:text-slate-500 outline-none focus:border-blue-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                {location.length}/150 characters
              </p>

              <button
                type="button"
                onClick={getCurrentLocation}
                disabled={gettingLocation}
                className="mt-3 rounded-lg border border-blue-700 px-4 py-2 font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
              >
                {gettingLocation
                  ? "Getting Location..."
                  : `📍 ${t("Get Current Location")}`}
              </button>

              <p className="mt-1 text-xs text-slate-500">
                Address data © OpenStreetMap contributors
              </p>

              {locationMessage && (
                <p className="mt-2 text-sm font-medium text-black">
                  {locationMessage}
                </p>
              )}

              {latitude !== null && longitude !== null && (
                <p className="mt-2 text-xs text-black">
                  Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block font-semibold text-black">
                {t("Describe the Problem")}
              </label>
              <textarea
                required
                rows={5}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what happened and how it affects your community..."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black placeholder:text-slate-500 outline-none focus:border-blue-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                {description.length}/2000 characters
              </p>
            </div>

            <SimilarReports lat={latitude} lng={longitude} category={category} />

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-700 px-6 py-4 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : t("Submit Issue")}
            </button>

            {message && (
              <p className="rounded-lg bg-blue-50 p-4 text-center font-medium text-blue-800">
                {message}
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
