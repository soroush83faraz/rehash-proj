"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import EventDetailsCard from "./EventDetailsCard";

type Member = {
  id: string;
  name: string;
  avatarUrl?: string;
};

type EventDetailsCardProps = {
  id: string;
  name: string;
  description: string;
  activityType: string;
  startDateTime: string;
  capacity: number;
  membersCount: number;
  locationName: string;
  latitude?: number;
  longitude?: number;
  members: Member[];
  initialIsMember: boolean;
  errorMessage?: string;
};

type EventWrapperProps = {
  eventId: string;
  onClose: () => void;
};

export default function EventWrapper({ eventId, onClose }: EventWrapperProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eventData, setEventData] = useState<EventDetailsCardProps | null>(null);

  const fetchEvent = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await apiFetch(`/events/${eventId}`, { method: "GET" });

      if (!res.ok) {
        const text = await res.text();
        console.error("Failed event details:", text);
        setError("خطا در دریافت جزئیات ایونت");
        return;
      }

      const e = await res.json();

      setEventData({
        id: e.id,
        name: e.name,
        description: e.description ?? "",
        activityType: e.activityType ?? e.activity ?? "",
        startDateTime: e.startTime ?? "",
        capacity: e.maxParticipants ?? 0,
        membersCount: e.participantCount ?? 0,
        locationName: e.location?.name ?? "",
        latitude: e.location?.lat,
        longitude: e.location?.long,
        members: e.members ?? [],
        initialIsMember: !!e.isMember,
      });
    } catch (err) {
      console.error(err);
      setError("خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: 360,
        height: "100%",
        background: "white",
        boxShadow: "-4px 0 12px rgba(0,0,0,0.2)",
        zIndex: 2000,
        overflowY: "auto",
        padding: 12,
        direction: "rtl",
      }}
    >
      <button
        onClick={onClose}
        style={{
          border: "none",
          background: "#ef4444",
          color: "white",
          padding: "4px 8px",
          borderRadius: 6,
          cursor: "pointer",
          marginBottom: 12,
        }}
      >
        بستن
      </button>

      {loading && <p>در حال دریافت...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
      {eventData && <EventDetailsCard {...eventData} />}
    </div>
  );
}

