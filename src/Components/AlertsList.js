import React, { useState, useEffect, useMemo } from "react";
import { Search, Filter, MapPin, Calendar, Activity } from "lucide-react";
import { supabase } from "../supabaseClient";
import { useLocation } from "react-router-dom";
import "./Dashboard.css";

export default function AlertList({ safeRender = (v) => v }) {
  const { state } = useLocation();
  const [alerts, setAlerts] = useState(state?.alerts || []);
  const [loading, setLoading] = useState(!state?.alerts);

  // Search & Filter States
  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterType, setFilterType] = useState("");
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Fetch alerts from database matching your new schema
  useEffect(() => {
    async function getAlerts() {
      try {
        setLoading(true);
        // Select all columns from your new 'alerts' table
        const { data, error } = await supabase
          .from("alerts")
          .select("*")
          .order("alert_date", { ascending: false }); 

        if (error) throw error;
        if (data) setAlerts(data);
      } catch (err) {
        console.error("Error fetching alerts:", err);
      } finally {
        setLoading(false);
      }
    }

    if (!state?.alerts) {
      getAlerts();
    } else {
      setLoading(false);
    }
  }, [state]);

  // Filter & Search Logic
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      // Search by Asset ID or Alert Type
      const matchSearch =
        (alert.asset_id && alert.asset_id.toLowerCase().includes(search.toLowerCase())) ||
        (alert.alert_type && alert.alert_type.toLowerCase().includes(search.toLowerCase()));

      // Filter by Specific Date
      const matchDate = filterDate === "" || alert.alert_date === filterDate;

      // Filter by Alert Type (e.g., Inspection)
      const matchType = filterType === "" || alert.alert_type === filterType;

      return matchSearch && matchDate && matchType;
    });
  }, [alerts, search, filterDate, filterType]);

  // Helper to format the JSON location (lat/lng)
  const formatLocation = (loc) => {
    if (!loc) return "Unknown";
    // Check if it's an object with lat/lng
    if (typeof loc === 'object' && loc.lat && loc.lng) {
      return `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
    }
    // Fallback if it's a string or different format
    return JSON.stringify(loc);
  };

  return (
    <div className="card mb-6">
      <div className="card-header">
        <h3 className="section-title">System Alerts</h3>
        <div className="icon-buttons">
          <button
            className="icon-btn"
            onClick={() => {
              const box = document.getElementById("alert-search-box");
              if (box) box.style.display = box.style.display === "flex" ? "none" : "flex";
            }}
          >
            <Search size={20} />
          </button>

          <button
            className="icon-btn"
            onClick={() => setShowFilterMenu(!showFilterMenu)}
          >
            <Filter size={20} />
          </button>
        </div>
      </div>

      {/* Search Box */}
      <div
        id="alert-search-box"
        style={{
          display: "none",
          padding: "0.8rem",
          borderBottom: "1px solid #ddd",
        }}
      >
        <input
          type="text"
          placeholder="Search by Asset ID or Alert Type..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            padding: "10px",
            borderRadius: "6px",
            border: "1px solid #ccc",
          }}
        />
      </div>

      {/* Filter Dropdown */}
      {showFilterMenu && (
        <div
          style={{
            position: "absolute",
            right: "2rem",
            background: "white",
            border: "1px solid #ddd",
            padding: "15px",
            borderRadius: "6px",
            zIndex: 10,
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
            minWidth: "200px"
          }}
        >
          {/* Filter by Type */}
          <div style={{ marginBottom: "10px" }}>
            <p style={{ marginBottom: "6px", fontWeight: 600, fontSize: "0.9rem" }}>Alert Type</p>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="form-input"
              style={{ padding: "6px", width: "100%" }}
            >
              <option value="">All Types</option>
              <option value="Inspection">Inspection</option>
              <option value="Failure">Failure</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>

          {/* Filter by Date */}
          <div style={{ marginBottom: "10px" }}>
            <p style={{ marginBottom: "6px", fontWeight: 600, fontSize: "0.9rem" }}>Date</p>
            <input 
              type="date" 
              value={filterDate} 
              onChange={(e) => setFilterDate(e.target.value)}
              className="form-input"
              style={{ padding: "6px", width: "100%" }}
            />
          </div>

          <button
            onClick={() => {
              setFilterType("");
              setFilterDate("");
            }}
            style={{
              marginTop: "10px",
              fontSize: "0.8rem",
              color: "#2563eb",
              background: "none",
              border: "none",
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Asset ID</th>
              <th>Alert Date</th>
              <th>Type</th>
              <th>Location (Lat, Lng)</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" style={{ textAlign: "center", padding: "20px" }}>
                  Loading alerts...
                </td>
              </tr>
            ) : filteredAlerts.length > 0 ? (
              filteredAlerts.map((alert, idx) => (
                <tr key={alert.id || idx}>
                  {/* Column 1: Asset ID */}
                  <td className="font-medium" style={{ color: '#2563eb' }}>
                    {alert.asset_id || '-'}
                  </td>

                  {/* Column 2: Date */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} className="text-gray-400" />
                      {alert.alert_date}
                    </div>
                  </td>

                  {/* Column 3: Type */}
                  <td>
                    <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Activity size={12} />
                      {alert.alert_type}
                    </span>
                  </td>

                  {/* Column 4: Location (Parsed from JSONB) */}
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={14} className="text-gray-400" />
                      {formatLocation(alert.location)}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" style={{ textAlign: "center", padding: "20px", color: "#6b7280" }}>
                  No alerts matching your criteria found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}