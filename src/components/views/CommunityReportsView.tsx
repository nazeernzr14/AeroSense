import React, { useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  Flag,
  Loader2,
  MapPin,
  Plus,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { CommunityReport, ReportCategory, ReportStatus } from '../../types';
import { REPORT_CATEGORY_META, REPORT_STATUS_META } from '../../utils/aqi';

const CATEGORY_FILTERS: { id: 'all' | ReportCategory; label: string }[] = [
  { id: 'all', label: 'All Sources' },
  { id: 'garbage_burning', label: 'Garbage Burning' },
  { id: 'construction_dust', label: 'Construction Dust' },
  { id: 'industrial_smoke', label: 'Industrial Smoke' },
  { id: 'heavy_traffic', label: 'Heavy Traffic' },
  { id: 'other', label: 'Other' },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function CommunityReportsView() {
  const {
    user,
    isAdmin,
    profile,
    aqiData,
    reports,
    reportsLoading,
    submitReport,
    confirmReport,
    flagReport,
    updateReportStatus,
    deleteReport,
    setAuthModalOpen,
    showToast,
    mapsApiKey,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<'all' | ReportCategory>('all');
  const [selectedReport, setSelectedReport] = useState<CommunityReport | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Submission form state
  const [category, setCategory] = useState<ReportCategory>('garbage_burning');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationLabel, setLocationLabel] = useState(
    aqiData?.locationName || profile.locationName
  );
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number }>({
    lat: aqiData?.lat || profile.lat || 28.6139,
    lng: aqiData?.lng || profile.lng || 77.209,
  });
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredReports = useMemo(() => {
    if (categoryFilter === 'all') return reports;
    return reports.filter((r) => r.category === categoryFilter);
  }, [reports, categoryFilter]);

  const mapCenter = useMemo(() => {
    if (selectedReport) return { lat: selectedReport.lat, lng: selectedReport.lng };
    return {
      lat: aqiData?.lat || profile.lat || 28.6139,
      lng: aqiData?.lng || profile.lng || 77.209,
    };
  }, [selectedReport, aqiData?.lat, aqiData?.lng, profile.lat, profile.lng]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid JPEG, PNG, or WebP photo.');
      return;
    }
    setUploadingPhoto(true);
    setFormError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const resp = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Upload failed');
      setPhotoUrl(json.url);
      showToast('Photo attached', 'success');
    } catch (err: any) {
      setFormError(err?.message || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      showToast('Browser geolocation unavailable', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPinCoords({
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000,
        });
        showToast('Pin coordinates set to your GPS location', 'success');
      },
      () => showToast('Unable to read GPS location', 'error')
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 3) {
      setFormError('Please enter a short descriptive title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Please describe the pollution source (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await submitReport({
        category,
        title,
        description,
        locationLabel,
        lat: pinCoords.lat,
        lng: pinCoords.lng,
        photoUrl,
      });
      setTitle('');
      setDescription('');
      setPhotoUrl('');
      setShowForm(false);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to publish report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">
            Community Pollution Reporting
          </h1>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            Report local garbage burning, construction dust, or smoke hotspots on the shared map. Reporter contact details are never exposed publicly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              setAuthModalOpen(true);
              return;
            }
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Close Form' : 'Submit Pollution Report'}
        </button>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 w-fit">
        {CATEGORY_FILTERS.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategoryFilter(cat.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              categoryFilter === cat.id
                ? 'bg-white dark:bg-[#151B19] text-[#111814] dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111814] dark:hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* New Report Form Drawer */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-emerald-600/40 bg-white dark:bg-[#151B19] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold font-display">Log a Local Pollution Source</h2>
            <span className="text-xs text-neutral-500 font-tabular">
              Date: {new Date().toLocaleDateString()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Pollution Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
              >
                <option value="garbage_burning">Garbage burning</option>
                <option value="construction_dust">Construction dust</option>
                <option value="industrial_smoke">Industrial smoke</option>
                <option value="heavy_traffic">Heavy traffic pollution</option>
                <option value="other">Other visible pollution source</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Neighborhood / Landmark
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={140}
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="e.g., Sector 18 market service lane"
                className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Short Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Open waste burning near park perimeter"
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what is visible, approximate duration, and nearby residential or school areas affected..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Pin Coordinates (click anywhere on the map below or use GPS)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${pinCoords.lat.toFixed(4)}, ${pinCoords.lng.toFixed(4)}`}
                  className="flex-1 px-3 py-2 text-xs font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1110]"
                />
                <button
                  type="button"
                  onClick={handleUseCurrentGps}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Use GPS
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300">
                Optional Photo Evidence
              </label>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer">
                  {uploadingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  {photoUrl ? 'Change Photo' : 'Attach Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {photoUrl && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400">
                    Photo ready
                  </span>
                )}
              </div>
            </div>
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-neutral-100 dark:border-neutral-800">
            <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>Published using your first name alias only; email and contact info stay private.</span>
            </div>
            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 rounded-lg disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Publish Report
            </button>
          </div>
        </form>
      )}

      {/* Map + Feed Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Google Map */}
        <div className="lg:col-span-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
            <span className="font-semibold">
              Interactive Pollution Map ({filteredReports.length} markers)
            </span>
            <span className="text-neutral-500 dark:text-neutral-400">
              {showForm ? 'Click map to place report pin' : 'Click any marker for details'}
            </span>
          </div>

          <div className="h-[460px] w-full relative">
            {mapsApiKey ? (
              <APIProvider apiKey={mapsApiKey} libraries={['marker']}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultZoom={11}
                  defaultCenter={mapCenter}
                  gestureHandling="greedy"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  onClick={(ev) => {
                    if (showForm && ev.detail?.latLng) {
                      setPinCoords({
                        lat: Math.round(ev.detail.latLng.lat * 10000) / 10000,
                        lng: Math.round(ev.detail.latLng.lng * 10000) / 10000,
                      });
                    }
                  }}
                >
                  {showForm && (
                    <AdvancedMarker position={pinCoords} title="New Report Location">
                      <Pin
                        background="#14532D"
                        borderColor="#FFFFFF"
                        glyphColor="#FFFFFF"
                        scale={1.2}
                      />
                    </AdvancedMarker>
                  )}

                  {filteredReports.map((rep) => {
                    const meta = REPORT_CATEGORY_META[rep.category];
                    return (
                      <AdvancedMarker
                        key={rep.id}
                        position={{ lat: rep.lat, lng: rep.lng }}
                        title={rep.title}
                        onClick={() => setSelectedReport(rep)}
                      >
                        <Pin
                          background={meta.color}
                          borderColor="#FFFFFF"
                          glyphColor="#FFFFFF"
                          scale={selectedReport?.id === rep.id ? 1.3 : 1}
                        />
                      </AdvancedMarker>
                    );
                  })}

                  {selectedReport && (
                    <InfoWindow
                      position={{ lat: selectedReport.lat, lng: selectedReport.lng }}
                      onCloseClick={() => setSelectedReport(null)}
                      maxWidth={260}
                    >
                      <div className="p-1 text-neutral-900 space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                          {REPORT_CATEGORY_META[selectedReport.category].label}
                        </p>
                        <p className="text-xs font-bold">{selectedReport.title}</p>
                        <p className="text-[11px] text-neutral-600">
                          {selectedReport.locationLabel}
                        </p>
                        <p className="text-[11px] text-neutral-700 line-clamp-3">
                          {selectedReport.description}
                        </p>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center bg-neutral-50 dark:bg-[#0D1110] space-y-2">
                <MapPin className="w-8 h-8 text-emerald-700 dark:text-emerald-400" />
                <p className="text-sm font-semibold">Interactive Map Initializing</p>
                <p className="text-xs text-neutral-500 max-w-sm">
                  Configure Google Maps Platform API key to render live map tiles. Community reports remain fully browsable and submittable in the feed.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Reports List & Selected Detail */}
        <div className="lg:col-span-5 space-y-4">
          {selectedReport && (
            <div className="rounded-xl border border-emerald-600/50 bg-white dark:bg-[#151B19] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {REPORT_CATEGORY_META[selectedReport.category].label} ·{' '}
                    <span className={REPORT_STATUS_META[selectedReport.status].className}>
                      {REPORT_STATUS_META[selectedReport.status].label}
                    </span>
                    {selectedReport.isSample ? ' · Sample Data' : ''}
                  </p>
                  <h3 className="text-base font-semibold font-display">
                    {selectedReport.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                  aria-label="Close report details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedReport.photoUrl && (
                <img
                  src={selectedReport.photoUrl}
                  alt={selectedReport.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-cover rounded-lg border border-neutral-200 dark:border-neutral-800"
                />
              )}

              <p className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed">
                {selectedReport.description}
              </p>

              <p className="text-[11px] font-tabular text-neutral-500 dark:text-neutral-400">
                {selectedReport.locationLabel} ({selectedReport.lat.toFixed(4)},{' '}
                {selectedReport.lng.toFixed(4)}) · Reported by {selectedReport.reporterAlias} ·{' '}
                {new Date(selectedReport.createdAtIso).toLocaleString()}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  disabled={selectedReport.status === 'resolved'}
                  onClick={() => void confirmReport(selectedReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 disabled:opacity-50"
                >
                  <ThumbsUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  Confirm ({selectedReport.confirmationsCount})
                </button>
                <button
                  type="button"
                  disabled={selectedReport.status === 'resolved'}
                  onClick={() => void flagReport(selectedReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 disabled:opacity-50"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Flag
                </button>
                {user && selectedReport.reporterUid === user.uid && !selectedReport.isSample && (
                  <button
                    type="button"
                    onClick={() => {
                      void deleteReport(selectedReport);
                      setSelectedReport(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                )}
              </div>

              {isAdmin && !selectedReport.isSample && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-neutral-500 mr-1">
                    Moderator Status:
                  </span>
                  {(['reported', 'under_review', 'verified', 'resolved'] as ReportStatus[]).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void updateReportStatus(selectedReport, st)}
                        className={`px-2 py-1 text-[11px] rounded border ${
                          selectedReport.status === st
                            ? 'bg-[#14532D] text-white border-[#14532D]'
                            : 'border-neutral-200 dark:border-neutral-700'
                        }`}
                      >
                        {REPORT_STATUS_META[st].label}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {/* Feed List */}
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[460px] overflow-y-auto">
            {reportsLoading ? (
              <div className="p-6 text-xs text-neutral-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Loading community reports...
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-700 dark:text-emerald-400 mx-auto" />
                <p className="text-sm font-medium">No reports in this category yet</p>
                <p className="text-xs text-neutral-500">
                  Switch filters or submit a new observation to notify neighbors.
                </p>
              </div>
            ) : (
              filteredReports.map((rep) => {
                const catMeta = REPORT_CATEGORY_META[rep.category];
                const statusMeta = REPORT_STATUS_META[rep.status];
                const isSelected = selectedReport?.id === rep.id;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setSelectedReport(rep)}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-neutral-600 dark:text-neutral-300">
                        {catMeta.label} · {rep.locationLabel}
                      </span>
                      <span className={`font-semibold ${statusMeta.className}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#111814] dark:text-white">
                      {rep.title}
                    </p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {rep.description}
                    </p>
                    <p className="text-[11px] font-tabular text-neutral-500">
                      {rep.confirmationsCount} confirmations · {rep.reporterAlias}
                      {rep.isSample ? ' · Sample Data' : ''}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
