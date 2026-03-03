import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./Dashboard.css";

const ScrapSection = () => {
  const [scrapData, setScrapData] = useState([]);
  const [totalWeight, setTotalWeight] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchScrapData();
  }, []);

  const fetchScrapData = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("part_removals")
        .select("*")
        .order("removal_date", { ascending: false });

      if (error) throw error;

      setScrapData(data || []);

      const total = (data || []).reduce(
        (sum, item) => sum + Number(item.weight || 0),
        0
      );

      setTotalWeight(total);
    } catch (err) {
      console.error("Scrap fetch error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading scrap data...</p>;

  return (
    <div className="scrap-container">
      <div className="total-weight-card">
        Total Scrap Weight: {totalWeight.toFixed(2)} kg
      </div>

      <table className="scrap-table">
        <thead>
          <tr>
            <th>Asset ID</th>
            <th>Part Name</th>
            <th>Removed By</th>
            <th>Date</th>
            <th>Weight (kg)</th>
          </tr>
        </thead>
        <tbody>
          {scrapData.length > 0 ? (
            scrapData.map(item => (
              <tr key={item.id}>
                <td>{item.asset_id}</td>
                <td>{item.part_name}</td>
                <td>{item.removed_by}</td>
                <td>{item.removal_date}</td>
                <td>{item.weight}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="no-data">
                No scrap data found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ScrapSection;
