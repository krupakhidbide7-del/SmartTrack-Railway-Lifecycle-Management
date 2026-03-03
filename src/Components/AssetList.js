import React, { useState, useMemo, useEffect } from "react";
import { Search, Filter, RefreshCw } from "lucide-react";
import { useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient"; // Ensure you have this import
import './Dashboard.css'

export default function AssetList({ safeRender = (v) => v }) {
  const { state } = useLocation();
  
  // State to hold assets (either from Router state or fetched manually)
  const [assetsList, setAssetsList] = useState(state?.assets || []);
  const [loading, setLoading] = useState(!state?.assets); // Loading if no state passed
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Fallback: If page is refreshed (state is null), fetch data from Supabase
  useEffect(() => {
    if (!state?.assets) {
      fetchAssetsDirectly();
    }
  }, [state]);

  const fetchAssetsDirectly = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('assets')
        .select('*');
      
      if (error) throw error;
      setAssetsList(data || []);
    } catch (err) {
      console.error("Error fetching assets:", err);
    } finally {
      setLoading(false);
    }
  };

  // Filtering logic updated for NEW SCHEMA keys
  const filteredAssets = useMemo(() => {
    return assetsList.filter((asset) => {
      // 1. Check Search (using asset_id and part_name)
      const matchesSearch =
        (asset.part_name && asset.part_name.toLowerCase().includes(search.toLowerCase())) ||
        (asset.asset_id && asset.asset_id.toLowerCase().includes(search.toLowerCase())) ||
        (asset.vendor_name && asset.vendor_name.toLowerCase().includes(search.toLowerCase()));

      // 2. Check Status (using current_status)
      const matchesStatus =
        filterStatus === "" || asset.current_status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [assetsList, search, filterStatus]);

  if (loading) {
     return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading Assets...</div>;
  }

  return (
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="section-title">Asset List</h3>

          <div className="icon-buttons">
            {/* Search Icon */}
            <div className="search-wrapper">
              <button className="icon-btn" onClick={() => {
                const box = document.getElementById("search-box");
                if (box) box.style.display = box.style.display === "flex" ? "none" : "flex";
              }}>
                <Search size={20} />
              </button>
            </div>

            {/* Filter Icon */}
            <button className="icon-btn" onClick={() => setShowFilterMenu(!showFilterMenu)}>
              <Filter size={20} />
            </button>
            
            {/* Refresh Icon (Optional) */}
            <button className="icon-btn" onClick={fetchAssetsDirectly} title="Refresh Data">
              <RefreshCw size={20} />
            </button>
          </div>
        </div>

        {/* Search Input Box */}
        <div
          id="search-box"
          style={{
            display: "none",
            padding: "0.8rem",
            borderBottom: "1px solid #ddd",
          }}
        >
          <input
            type="text"
            placeholder="Search by Asset ID, Part Name, or Vendor..."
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
              padding: "10px",
              borderRadius: "6px",
              zIndex: 10,
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
            }}
          >
            <p style={{ marginBottom: "6px", fontWeight: 600 }}>
              Filter by Status
            </p>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ padding: "6px", width: "170px" }}
            >
              <option value="">All</option>
              <option value="In Stock">In Stock</option>
              <option value="Installed">Installed</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Retired">Retired</option>
            </select>
          </div>
        )}

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Part Name</th>
                <th>Status</th>
                <th>Location / Depot</th>
                <th>Vendor</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.length > 0 ? (
                filteredAssets.map((asset) => (
                  <tr key={asset.asset_id}>
                    {/* NEW SCHEMA: asset_id */}
                    <td className="font-medium">{safeRender(asset.asset_id)}</td>
                    
                    {/* NEW SCHEMA: part_name */}
                    <td>{safeRender(asset.part_name)}</td>
                    
                    {/* NEW SCHEMA: current_status */}
                    <td>
                      <span
                        className={`badge ${
                          asset.current_status === "Installed" || asset.current_status === "Active"
                            ? "badge-green"
                            : asset.current_status === "In Stock"
                            ? "badge-blue"
                            : asset.current_status === "Maintenance"
                            ? "badge-yellow"
                            : "badge-red" // Retired/Decommissioned
                        }`}
                      >
                        {safeRender(asset.current_status || "Unknown")}
                      </span>
                    </td>
                    
                    {/* NEW SCHEMA: depot_location */}
                    <td>{safeRender(asset.depot_location)}</td>

                    {/* NEW SCHEMA: vendor_name */}
                    <td>{safeRender(asset.vendor_name)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>
                    No matching assets found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
  );
}