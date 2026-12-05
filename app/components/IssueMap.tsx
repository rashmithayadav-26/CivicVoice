
"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import L from "leaflet";

const markerIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type Issue = {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
};

type IssueMapProps = {
  issues: Issue[];
};

function MapUpdater({ issues }: { issues: Issue[] }) {
  const map = useMap();

  useEffect(() => {
    if (issues.length === 0) return;

    const bounds = L.latLngBounds(
      issues.map((issue) => [
        issue.latitude!,
        issue.longitude!,
      ])
    );

    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 14,
    });
  }, [issues, map]);

  return null;
}

export default function IssueMap({ issues }: IssueMapProps) {
  const mappedIssues = issues.filter(
    (issue) =>
      typeof issue.latitude === "number" &&
      typeof issue.longitude === "number"
  );

  const center: [number, number] =
    mappedIssues.length > 0
      ? [mappedIssues[0].latitude!, mappedIssues[0].longitude!]
      : [17.385, 78.4867];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">
          Community Issue Map
        </h2>

        <span className="text-sm font-medium text-slate-600">
          {mappedIssues.length} mapped issue(s)
        </span>
      </div>

      {mappedIssues.length === 0 && (
        <p className="mb-3 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
          No GPS locations available yet. Capture your location while
          reporting a new issue to see its marker here.
        </p>
      )}

      <div className="h-[500px] w-full overflow-hidden rounded-xl">
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapUpdater issues={mappedIssues} />

          {mappedIssues.map((issue) => (
            <Marker
              key={issue.id}
              position={[
                issue.latitude!,
                issue.longitude!,
              ]}
              icon={markerIcon}
            >
              <Popup>
                <strong>{issue.title}</strong>
                <br />
                {issue.category}
                <br />
                {issue.location}
                <br />
                {issue.description}
                <br />
                <a href={`/issue/${issue.id}`}>
                  View Issue
                </a>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
