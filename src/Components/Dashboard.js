import { QRCodeCanvas } from 'qrcode.react';
import React, { useState, useEffect, useMemo } from 'react';
import { Menu, User, X, Package, MapPin, RefreshCw, ClipboardCheck, Home, AlertTriangle, Search, Filter } from 'lucide-react';
import './Dashboard.css'
import image from "./image.png";
import AccountMenu from "./Accountmenu";
import { supabase } from "../supabaseClient";
import { useNavigate } from 'react-router-dom';
import ScrapSection from "./ScrapSection";


export default function RailwayMitraSahyog() {
  // View-layer state rrrrrrr
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  // Filters
  const [filterDate, setFilterDate] = useState('');
  const [filterAssetId, setFilterAssetId] = useState('');
  const [filterVendor, setFilterVendor] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');
  const [filterInspector, setFilterInspector] = useState('');
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  // Supabase Data States
  const [alerts, setAlerts] = useState([]);
  const [events, setEvents] = useState([]); // This holds 'install_events' data
  const [inspections, setInspections] = useState([]);
  const [assets, setAssets] = useState([]);
  const [scrapCount, setScrapCount] = useState(0);


  // --- NEW: State for "In Depot" items ---
  const [inDepotAssets, setInDepotAssets] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // --- NEW PART & QR LOGIC START ---
  const [showNewPartModal, setShowNewPartModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [generatedQRData, setGeneratedQRData] = useState(null);

  const [newPartForm, setNewPartForm] = useState({
    asset_id: '',
    part_name: '',
    vendor_name: '',
    receive_date: '',
    expiry_date: '',
    depot_location: '',
    registered_by: '',
    inspection_date: ''
  });
  

  const generateAssetId = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const openNewPartModal = () => {
    setNewPartForm({
      asset_id: generateAssetId(),
      part_name: '',
      vendor_name: '',
      receive_date: '',
      expiry_date: '',
      depot_location: '',
      registered_by: '',
      inspection_date: ''
    });
    setShowNewPartModal(true);
  };

  const handlePartInputChange = (e) => {
    const { name, value } = e.target;
    setNewPartForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateQR = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      const payload = {
        asset_id: newPartForm.asset_id,
        part_name: newPartForm.part_name,
        vendor_name: newPartForm.vendor_name,
        receive_date: newPartForm.receive_date,
        expiry_date: newPartForm.expiry_date,
        depot_location: newPartForm.depot_location,
        registered_by: newPartForm.registered_by,
        inspection_date: newPartForm.inspection_date
      };

      const { error } = await supabase.from('qr_registry').insert([payload]);
      if (error) throw error;

      setGeneratedQRData(JSON.stringify(payload));
      setShowNewPartModal(false);
      setShowQRModal(true);
      fetchData();
      alert("Part registered successfully!");

    } catch (error) {
      console.error("Error creating part:", error);
      alert("Error creating part: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadQRCode = () => {
    const canvas = document.getElementById("qr-gen");
    if (canvas) {
      const pngUrl = canvas.toDataURL("image/png").replace("image/png", "image/octet-stream");
      let downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = `${newPartForm.asset_id}_QR.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };
  // --- NEW PART & QR LOGIC END ---

  // Filtering logic
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        (asset.part_name && asset.part_name.toLowerCase().includes(search.toLowerCase())) ||
        (asset.asset_id && asset.asset_id.toString().includes(search));

      const matchesStatus =
        filterStatus === "" || asset.current_status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [assets, search, filterStatus]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) setSidebarOpen(true);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Alerts
      const { data: alertsData, error: alertsError } = await supabase.from('alerts').select('*');
      if (alertsError) console.log("Alerts error:", alertsError.message);

      // 2. Install Events (THIS IS USED FOR INSTALLED PARTS VIEW)
      const { data: eventsData, error: eventsError } = await supabase.from('install_events').select('*');
      if (eventsError) throw eventsError;

      // 3. Inspections
      const { data: inspectionsData, error: inspectionsError } = await supabase
        .from('inspections')
        .select(`*, assetId:asset_id, inspector:inspected_by`);
      if (inspectionsError) throw inspectionsError;

      // 4. Assets
      const { data: assetsData, error: assetsError } = await supabase
        .from('assets')
        .select('*, partType:part_name, installDate:receive_date');
      if (assetsError) throw assetsError;

      // 5. --- NEW: Fetch In Depot Items ---
      const { data: depotData, error: depotError } = await supabase
        .from('in_depot')
        .select('*');
      if (depotError) throw depotError;

      // Update States
      if (alertsData) setAlerts(alertsData);
      if (eventsData) setEvents(eventsData);
      if (inspectionsData) setInspections(inspectionsData);
      if (assetsData) setAssets(assetsData);

      // We map depot data to include a status so it looks good in the list view
      if (depotData) {
        const formattedDepot = depotData.map(item => ({
          ...item,
          current_status: 'In Stock' // Auto-label as 'In Stock' for the list view
        }));
        setInDepotAssets(formattedDepot);
      }

      console.log("Fetched Data Successfully");

    } catch (error) {
      console.error("Error fetching data:", error);
      setError(error.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
    const { count: scrapTotal } = await supabase
    .from("part_removals")
    .select("*", { count: "exact", head: true });
    setScrapCount(scrapTotal || 0);

  };

  const safeRender = (value) => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const menuItems = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'inventory', name: 'Inventory', icon: Package },
    { id: 'installed', name: 'Installed Parts', icon: RefreshCw },
    { id: 'inspection', name: 'Inspection Page', icon: ClipboardCheck },
    { id: 'scrap', name: 'Scrap Section', icon: AlertTriangle }, // ✅ NEW
    { id: 'map', name: 'Maping', icon: MapPin }
  ];

  const renderContent = () => {
    switch (activeSection) {
      case 'home':
        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 className="page-title" style={{ marginBottom: 0 }}>Dashboard Overview</h2>
              <button
                className="btn btn-active"
                onClick={openNewPartModal}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#2563eb', color: 'white' }}
              >
                <Package size={20} />
                New Part
              </button>
            </div>

            <div className="stats-grid">
              {/* 1. Total Assets Card */}
              <div className="stat-card stat-blue" onClick={() => navigate("/assets", { state: { assets: assets } })} style={{ cursor: "pointer" }}>
                <div className="stat-content">
                  <div className="stat-icon-wrapper"><Package size={24} /></div>
                  <div><p className="stat-label">Total Assets</p><p className="stat-value">{assets.length}</p></div>
                </div>
              </div>

              {/* 2. IN DEPOT CARD */}
              <div className="stat-card stat-purple"
                onClick={() => navigate("/assets", { state: { assets: inDepotAssets } })}
                style={{ cursor: "pointer" }}>
                <div className="stat-content">
                  <div className="stat-icon-wrapper"><MapPin size={24} /></div>
                  <div>
                    <p className="stat-label">In Depot</p>
                    <p className="stat-value">{inDepotAssets.length}</p>
                  </div>
                </div>
              </div>

              <div className="stat-card stat-green">
                <div className="stat-content">
                  <div className="stat-icon-wrapper"><ClipboardCheck size={24} /></div>
                  <div><p className="stat-label">Today's Scan</p><p className="stat-value">{inspections.filter(i => i.inspection_date === new Date().toISOString().split('T')[0]).length}</p></div>
                </div>
              </div>

              <div className="stat-card stat-orange" onClick={() => navigate("/alerts", { state: { alerts } })} style={{ cursor: "pointer" }}>
                <div className="stat-content">
                  <div className="stat-icon-wrapper"><AlertTriangle size={24} /></div>
                  <div><p className="stat-label">Active Alerts</p><p className="stat-value">{alerts.length}</p></div>
                </div>
              </div>

              <div className="stat-card stat-red">
                <div className="stat-content">
                  <div className="stat-icon-wrapper">
                    <svg className="icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </div>
                  <div><p className="stat-label">Vendor Failures</p><p className="stat-value">0</p></div>
                </div>
              </div>

              <div className="stat-card stat-yellow">
                <div className="stat-content">
                  <div className="stat-icon-wrapper"><RefreshCw size={24} /></div>
                  <div><p className="stat-label">Sync Status</p><p className="stat-value">OK</p></div>
                </div>
              </div>
            </div>

            {/* System Status */}
            <div className="card mb-8">
              <h3 className="section-title">System Status</h3>
              <div className="status-grid">
                <div className="status-item status-blue">
                  <p className="status-label">In Stock</p>
                  <p className="status-value">{inDepotAssets.length}</p>
                </div>
                <div className="status-item status-orange">
                  <p className="status-label">Installed</p>
                  {/* FIXED: Now counting from 'events' (install_events table) instead of filtering assets */}
                  <p className="status-value">{events.length}</p>
                </div>
                <div className="status-item status-red">
                  <p className="status-label">Removed/Retired</p>
                  <p className="status-value">{assets.filter(a => a.current_status === 'Retired').length}</p>
                </div>
              </div>
            </div>

            {/* MODAL 1: NEW PART FORM */}
            {showNewPartModal && (
              <div className="modal-overlay">
                <div className="modal-content" style={{ maxWidth: '600px' }}>
                  <div className="modal-header">
                    <h3 className="modal-title">Register New Part</h3>
                    <button onClick={() => setShowNewPartModal(false)} className="modal-close"><X size={24} /></button>
                  </div>
                  <form onSubmit={handleCreateQR} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', padding: '1rem 0' }}>

                    <div style={{ gridColumn: 'span 2' }}>
                      <label className="input-label">Asset ID (Auto-Generated)</label>
                      <input type="text" name="asset_id" value={newPartForm.asset_id} readOnly className="form-input" style={{ backgroundColor: '#f3f4f6', cursor: 'not-allowed' }} />
                    </div>

                    <div>
                      <label className="input-label">Part Name</label>
                      <input
                        type="text"
                        name="part_name"
                        required
                        value={newPartForm.part_name}
                        onChange={handlePartInputChange}
                        className="form-input"
                        placeholder="e.g. Brake Caliper"
                        list="part-names-list"
                      />
                      <datalist id="part-names-list">
                        <option value="erc clip" />
                        <option value="liners" />
                        <option value="sleeper pad" />
                        <option value="rail joint" />
                      </datalist>
                    </div>

                    <div>
                      <label className="input-label">Vendor Name</label>
                      <input type="text" name="vendor_name" required value={newPartForm.vendor_name} onChange={handlePartInputChange} className="form-input" placeholder="e.g. Siemens" />
                    </div>

                    <div>
                      <label className="input-label">Depot Location</label>
                      <input type="text" name="depot_location" required value={newPartForm.depot_location} onChange={handlePartInputChange} className="form-input" placeholder="e.g. Mumbai Central" />
                    </div>

                    <div>
                      <label className="input-label">Registered By</label>
                      <input type="text" name="registered_by" required value={newPartForm.registered_by} onChange={handlePartInputChange} className="form-input" placeholder="Engineer Name" />
                    </div>

                    <div>
                      <label className="input-label">Receive Date</label>
                      <input type="date" name="receive_date" required value={newPartForm.receive_date} onChange={handlePartInputChange} className="form-input" />
                    </div>

                    <div>
                      <label className="input-label">Expiry Date</label>
                      <input type="date" name="expiry_date" required value={newPartForm.expiry_date} onChange={handlePartInputChange} className="form-input" />
                    </div>

                    <div style={{ gridColumn: 'span 2' }}>
                      <label className="input-label">Inspection Date</label>
                      <input type="date" name="inspection_date" required value={newPartForm.inspection_date} onChange={handlePartInputChange} className="form-input" />
                    </div>

                    <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                      <button type="submit" className="btn" style={{ width: '100%', backgroundColor: '#2563eb', color: 'white', justifyContent: 'center' }}>
                        Create QR & Register
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* MODAL 2: QR CODE RESULT */}
            {showQRModal && (
              <div className="modal-overlay">
                <div className="modal-content" style={{ textAlign: 'center', maxWidth: '400px' }}>
                  <div className="modal-header">
                    <h3 className="modal-title">QR Generated Successfully</h3>
                    <button onClick={() => setShowQRModal(false)} className="modal-close"><X size={24} /></button>
                  </div>

                  <div style={{ padding: '20px', background: 'white', display: 'flex', justifyContent: 'center' }}>
                    <QRCodeCanvas
                      id="qr-gen"
                      value={generatedQRData}
                      size={250}
                      level={"H"}
                      includeMargin={true}
                    />
                  </div>
                  <p style={{ margin: '10px 0', color: '#6b7280', fontSize: '0.9rem' }}>
                    Scan this with the mobile app to perform actions on Asset: <strong>{newPartForm.asset_id}</strong>
                  </p>

                  <button
                    onClick={downloadQRCode}
                    className="btn"
                    style={{ width: '100%', backgroundColor: '#059669', color: 'white', justifyContent: 'center' }}
                  >
                    Download PNG
                  </button>
                </div>
              </div>
            )}

          </div>
        );

      case 'inventory':
        return (
          <div>
            <h2 className="page-title">Inventory Management</h2>

            <div className="card mb-6">
              <div className="card-header">
                <h3 className="section-title">Asset List</h3>
                <div className="icon-buttons">
                  <div className="search-wrapper">
                    <button className="icon-btn" onClick={() => {
                      const box = document.getElementById("search-box");
                      if (box) box.style.display = box.style.display === "flex" ? "none" : "flex";
                    }}>
                      <Search size={20} />
                    </button>
                  </div>
                  <button className="icon-btn" onClick={() => setShowFilterMenu(!showFilterMenu)}>
                    <Filter size={20} />
                  </button>
                </div>
              </div>

              <div id="search-box" style={{ display: "none", padding: "0.8rem", borderBottom: "1px solid #ddd" }}>
                <input
                  type="text"
                  placeholder="Search by asset ID or name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #ccc" }}
                />
              </div>

              {showFilterMenu && (
                <div style={{ position: "absolute", right: "2rem", background: "white", border: "1px solid #ddd", padding: "10px", borderRadius: "6px", zIndex: 10 }}>
                  <p style={{ marginBottom: "6px", fontWeight: 600 }}>Filter by Status</p>
                  <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{ padding: "6px", width: "170px" }}>
                    <option value="">All</option>
                    <option value="In Stock">In Stock</option>
                    <option value="Installed">Installed</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              )}

              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Asset ID</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.length > 0 ? (
                      filteredAssets.map((asset) => (
                        <tr key={asset.asset_id}>
                          <td>{safeRender(asset.asset_id)}</td>
                          <td>{safeRender(asset.part_name)}</td>
                          <td>
                            <span className={`badge ${asset.current_status === "In Stock" ? "badge-blue" : asset.current_status === "Installed" ? "badge-green" : "badge-gray"}`}>
                              {safeRender(asset.current_status)}
                            </span>
                          </td>
                          <td>{safeRender(asset.depot_location)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="4" style={{ textAlign: "center", padding: "20px" }}>No matching assets found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 className="section-title">All Inventory Items</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Part Name</th>
                      <th>Vendor</th>
                      <th>Registered By</th>
                      <th>Depot</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assets.map((item, idx) => (
                      <tr key={idx}>
                        <td>{safeRender(item.part_name)}</td>
                        <td>{safeRender(item.vendor_name)}</td>
                        <td>{safeRender(item.registered_by)}</td>
                        <td>{safeRender(item.depot_location)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      // --- REPLACED: Asset Life Cycle View -> Installed Parts ---
      case 'installed':
        return (
          <div>
            <h2 className="page-title">Installed Parts</h2>
            <div className="card">
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Asset ID</th>
                      <th>Part Name</th>
                      <th>Installed By</th>
                      <th>Install Date</th>
                      <th>Location</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.length > 0 ? (
                      events.map((event, idx) => (
                        <tr key={idx}>
                          <td className="font-medium">{safeRender(event.asset_id)}</td>
                          <td>{safeRender(event.part_name)}</td>
                          <td>{safeRender(event.installed_by || event.engineer_name)}</td>
                          <td>{safeRender(event.install_date || event.created_at)}</td>
                          <td>{safeRender(event.location || event.depot_location)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="5" style={{ textAlign: "center", padding: "20px" }}>No installation events found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case 'scrap':
        return (
          <div>
            <h2 className="page-title">Scrap Management</h2>
            <ScrapSection />
          </div>
        );

      case 'inspection':
        const filteredRecords = inspections.filter(record => {
          return (!filterDate || record.inspection_date === filterDate) &&
            (!filterAssetId || (record.assetId && record.assetId.includes(filterAssetId))) &&
            (!filterVendor || (record.vendor && record.vendor.toLowerCase().includes(filterVendor.toLowerCase()))) &&
            (!filterSeverity || record.severity === filterSeverity) &&
            (!filterInspector || (record.inspector && record.inspector.toLowerCase().includes(filterInspector.toLowerCase())));
        });

        return (
          <div>
            <h2 className="page-title">Inspection Page</h2>

            <div className="card mb-6">
              <h3 className="section-title">Filter By</h3>
              <div className="filter-grid">
                <div>
                  <label className="input-label">Date</label>
                  <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="form-input" />
                </div>
                <div>
                  <label className="input-label">Asset ID</label>
                  <input type="text" value={filterAssetId} onChange={(e) => setFilterAssetId(e.target.value)} placeholder="Search asset..." className="form-input" />
                </div>
                <div>
                  <label className="input-label">Inspector</label>
                  <input type="text" value={filterInspector} onChange={(e) => setFilterInspector(e.target.value)} placeholder="Search inspector..." className="form-input" />
                </div>
              </div>
              <button onClick={() => {
                setFilterDate('');
                setFilterAssetId('');
                setFilterVendor('');
                setFilterSeverity('');
                setFilterInspector('');
              }} className="btn-clear-filters">
                Clear Filters
              </button>
            </div>

            <div className="card">
              <h3 className="section-title">Inspection Records</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Asset ID</th>
                      <th>Date</th>
                      <th>Severity</th>
                      <th>Inspector</th>
                      <th>Status</th>
                      <th>Photos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr key={record.id}>
                        <td className="font-medium">{record.assetId}</td>
                        <td>{record.inspection_date}</td>
                        <td>
                          <span className={`badge ${record.severity === 'Low' ? 'badge-green' : record.severity === 'Medium' ? 'badge-yellow' : 'badge-red'}`}>
                            {record.severity}
                          </span>
                        </td>
                        <td>{record.inspector}</td>
                        <td>
                          <span className={`badge ${record.part_status === 'Good' ? 'badge-green' : 'badge-orange'}`}>
                            {record.part_status}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => {
                              setSelectedPhoto(record.assetId);
                              setShowPhotoViewer(true);
                            }}
                            className="link-button"
                            style={{ cursor: 'pointer' }}
                          >
                            View ({record.photos_count || 0})
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {showPhotoViewer && (
              <div className="modal-overlay">
                <div className="modal-content">
                  <div className="modal-header">
                    <h3 className="modal-title">Inspection Photos - {selectedPhoto}</h3>
                    <button onClick={() => setShowPhotoViewer(false)} className="modal-close"><X size={24} /></button>
                  </div>
                  <div className="photo-grid">
                    <div className="photo-placeholder"><span>Photo 1</span></div>
                    <div className="photo-placeholder"><span>Photo 2</span></div>
                    <div className="photo-placeholder"><span>Photo 3</span></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#f9fafb' }}>
        <RefreshCw size={48} className="animate-spin" style={{ color: '#2563eb', marginBottom: '1rem', animation: 'spin 1s linear infinite' }} />
        <p style={{ color: '#4b5563', fontWeight: 500 }}>Loading Railway Data...</p>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } .animate-spin { animation: spin 1s linear infinite; }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#f9fafb' }}>
        <AlertTriangle size={48} style={{ color: '#dc2626', marginBottom: '1rem' }} />
        <p style={{ color: '#dc2626', fontWeight: 500, fontSize: '1.25rem' }}>Error loading data</p>
        <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>{error}</p>
        <button
          onClick={fetchData}
          style={{ marginTop: '1rem', padding: '0.5rem 1rem', backgroundColor: '#2563eb', color: 'white', borderRadius: '0.25rem', border: 'none', cursor: 'pointer' }}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="menu-button">
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div className="pic">
              <img src={image} alt="Logo" className="pics" />
            </div>
            <h1 className="app-title">Smart Track</h1>
          </div>
          <button onClick={() => setShowAccountMenu(!showAccountMenu)} className="account-button">
            <User size={24} />
            <span>Account</span>
          </button>
          {showAccountMenu && <AccountMenu onClose={() => setShowAccountMenu(false)} />}
        </div>
      </header>

      {showAccountMenu && <div className="overlay" onClick={() => setShowAccountMenu(false)} />}

      <div className="main-wrapper">
        <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
          <nav className="sidebar-nav">
            <ul className="nav-list">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => {
                        setActiveSection(item.id);
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                      className={`nav-item ${activeSection === item.id ? 'nav-item-active' : ''}`}
                    >
                      <Icon size={20} />
                      <span>{item.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="main-content">
          {renderContent()}
        </main>
      </div>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
}