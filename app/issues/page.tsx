
"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "../../lib/supabase";

type Issue = {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  photoName: string;
  photoUrl: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  date: string;
  supporters: number;
  createdAt: string;
};

type SortOption = "newest" | "oldest" | "most" | "least";

const ISSUES_PER_PAGE = 6;

const IssueMap = dynamic(
  () => import("../components/IssueMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[500px] items-center justify-center rounded-xl bg-slate-100">
        Loading map...
      </div>
    ),
  }
);

export default function IssuesPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [sortOption, setSortOption] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function fetchIssues() {
      setLoading(true);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Fetch issues error:", error);
        setErrorMessage(error.message);
        setLoading(false);
        return;
      }

      const formattedIssues: Issue[] = (data || []).map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        location: item.location,
        description: item.description,
        photoName: item.photo_name || "",
        photoUrl: item.photo_url || "",
        latitude: item.latitude,
        longitude: item.longitude,
        status: item.status,
        date: new Date(item.created_at).toLocaleDateString(),
        supporters: item.supporters || 0,
        createdAt: item.created_at,
      }));

      setIssues(formattedIssues);
      setLoading(false);
    }

    fetchIssues();
  }, []);

  const filteredIssues = issues.filter((issue) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      issue.title.toLowerCase().includes(searchText) ||
      issue.location.toLowerCase().includes(searchText) ||
      issue.description.toLowerCase().includes(searchText) ||
      issue.category.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      issue.category === selectedCategory;

    const matchesStatus =
      selectedStatus === "All" ||
      issue.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const sortedIssues = [...filteredIssues].sort((a, b) => {
    switch (sortOption) {
      case "oldest":
        return new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime();

      case "most":
        return b.supporters - a.supporters;

      case "least":
        return a.supporters - b.supporters;

      case "newest":
      default:
        return new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime();
    }
  });

  const totalPages = Math.ceil(
    sortedIssues.length / ISSUES_PER_PAGE
  );

  const startIndex = (currentPage - 1) * ISSUES_PER_PAGE;

  const currentIssues = sortedIssues.slice(
    startIndex,
    startIndex + ISSUES_PER_PAGE
  );

  function resetFilters() {
    setSearch("");
    setSelectedCategory("All");
    setSelectedStatus("All");
    setSortOption("newest");
    setCurrentPage(1);
  }

  function goToPage(page: number) {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="font-semibold text-blue-700">
          ← Back to Home
        </a>

        <div className="mt-8">
          <p className="font-semibold text-blue-700">
            COMMUNITY REPORTS
          </p>

          <h1 className="mt-2 text-4xl font-bold text-slate-900">
            Explore Issues
          </h1>

          <p className="mt-3 text-slate-500">
            Discover problems reported by your community.
          </p>
        </div>

        <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Find Community Issues
          </h2>

          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by title, location or keyword..."
            className="mt-4 w-full rounded-lg border border-slate-300 px-4 py-3 text-black outline-none focus:border-blue-600"
          />

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Filter by Category
              </label>

              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black"
              >
                <option value="All">All Categories</option>
                <option value="Roads">Roads and Potholes</option>
                <option value="Water">Water Supply</option>
                <option value="Electricity">Streetlights and Electricity</option>
                <option value="Garbage">Garbage Collection</option>
                <option value="Drainage">Drainage Problems</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Filter by Status
              </label>

              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black"
              >
                <option value="All">All Statuses</option>
                <option value="Reported">Reported</option>
                <option value="Under Review">Under Review</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-2 block font-semibold text-slate-700">
              Sort Issues By
            </label>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as SortOption);
                setCurrentPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-black"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most">Most Supported</option>
              <option value="least">Least Supported</option>
            </select>
          </div>

          <button
            onClick={resetFilters}
            className="mt-4 rounded-lg border border-blue-700 px-5 py-2 font-semibold text-blue-700 hover:bg-blue-50"
          >
            Clear Filters
          </button>
        </div>

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Community Issue Map
          </h2>

          <p className="mb-5 mt-2 text-slate-500">
            Explore reported community issues across Hyderabad.
          </p>

          {!loading && <IssueMap issues={filteredIssues} />}
        </section>

        {loading ? (
          <div className="mt-10 rounded-xl bg-white p-12 text-center shadow-sm text-slate-700">
            Loading community issues...
          </div>
        ) : errorMessage ? (
          <div className="mt-10 rounded-xl bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-bold text-red-600">
              Unable to load issues
            </h2>
            <p className="mt-3 text-slate-600">{errorMessage}</p>
          </div>
        ) : issues.length === 0 ? (
          <div className="mt-10 rounded-xl bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">📋</div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              No issues reported yet
            </h2>

            <p className="mt-2 text-slate-500">
              Be the first to report a problem in your community.
            </p>

            <a
              href="/report"
              className="mt-6 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white"
            >
              Report an Issue
            </a>
          </div>
        ) : sortedIssues.length === 0 ? (
          <div className="mt-10 rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              No matching issues found
            </h2>

            <p className="mt-2 text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-700">
                Showing {startIndex + 1}–
                {Math.min(
                  startIndex + ISSUES_PER_PAGE,
                  sortedIssues.length
                )} of {sortedIssues.length} matching issue(s)
              </p>

              <p className="text-sm text-slate-500">
                Page {currentPage} of {totalPages}
              </p>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {currentIssues.map((issue) => (
                <article
                  key={issue.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-lg"
                >
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                    {issue.category}
                  </span>

                  <h2 className="mt-5 text-xl font-bold text-slate-900">
                    {issue.title}
                  </h2>

                  <p className="mt-3 text-sm text-slate-500">
                    📍 {issue.location}
                  </p>

                  <p className="mt-4 text-slate-600">
                    {issue.description}
                  </p>

                  {issue.photoUrl && (
                    <img
                      src={issue.photoUrl}
                      alt={issue.title}
                      className="mt-4 h-48 w-full rounded-lg object-cover"
                    />
                  )}

                  {issue.photoName && (
                    <p className="mt-3 text-sm text-slate-500">
                      📷 {issue.photoName}
                    </p>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <span className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
                      {issue.status}
                    </span>

                    <span className="text-xs text-slate-500">
                      {issue.date}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-500">
                    ❤️ {issue.supporters} supporters
                  </p>

                  <a
                    href={`/issue/${issue.id}`}
                    className="mt-5 inline-block font-semibold text-blue-700 hover:underline"
                  >
                    View Issue Details →
                  </a>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((page) => (
                  <button
                    key={page}
                    onClick={() => goToPage(page)}
                    className={`rounded-lg px-4 py-2 font-semibold ${
                      currentPage === page
                        ? "bg-blue-700 text-white"
                        : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
