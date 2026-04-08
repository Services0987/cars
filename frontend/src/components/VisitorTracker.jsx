import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackVisitorEvent } from "@/lib/utils";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function VisitorTracker() {
  const location = useLocation();

  useEffect(() => {
    trackVisitorEvent(API, { event_type: "page_view" });
  }, [location.pathname, location.search]);

  return null;
}
