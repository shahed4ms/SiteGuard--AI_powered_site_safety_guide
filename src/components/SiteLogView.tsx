import React, { useMemo, useState } from 'react';
import { ChevronRight, Download, Search, Trash2, X } from 'lucide-react';
import type { InspectionInputMode, InspectionReport } from '../types/safety';

interface SiteLogViewProps {
  reports: InspectionReport[];
  onOpenReport: (report: InspectionReport) => void;
  onDeleteReport: (id: string) => void;
  onStartNew: () => void;
  isCloudSynced?: boolean;
}

function formatModeLabel(mode: InspectionInputMode): string {
  if (mode === 'image') return 'Photo';
  if (mode === 'video') return 'Video';
  return 'Scenario';
}

function formatLogRiskLabel(report: InspectionReport): string {
  if (report.stopWorkRequired || report.overallRisk === 'Critical') {
    return 'High Risk · Stop Work';
  }
  if (report.overallRisk === 'High') {
    return 'Medium Risk';
  }
  return 'Low Risk';
}

export const SiteLogView: React.FC<SiteLogViewProps> = ({
  reports,
  onOpenReport,
  onDeleteReport,
  onStartNew,
  isCloudSynced = false,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'stop-work'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (filterMode === 'stop-work' && !r.stopWorkRequired) return false;
      if (!q) return true;
      return (
        (r.country || '').toLowerCase().includes(q) ||
        r.siteZone.toLowerCase().includes(q) ||
        r.sourceLabel.toLowerCase().includes(q) ||
        formatModeLabel(r.mode).toLowerCase().includes(q) ||
        r.executiveSummary.toLowerCase().includes(q) ||
        r.hazards.some((h) => h.title.toLowerCase().includes(q))
      );
    });
  }, [reports, search, filterMode]);

  const handleExportCsv = () => {
    const headers = [
      'Inspection ID',
      'Timestamp',
      'Country',
      'Mode',
      'Site Zone',
      'Overall Risk',
      'Stop Work',
      'Issues Count',
      'Open Issues',
      'Source',
    ];
    const escapeCsv = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = filtered.map((r) => {
      const openCount = r.hazards.filter((h) => h.status !== 'Resolved').length;
      return [
        r.id,
        r.createdAt,
        r.country || '—',
        formatModeLabel(r.mode),
        r.siteZone,
        r.overallRisk,
        r.stopWorkRequired ? 'YES' : 'NO',
        r.hazards.length,
        openCount,
        r.sourceLabel,
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `siteguard-inspection-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-mono text-slate-500">
            Field Inspection Archive · {isCloudSynced ? 'Synced to Your Account' : 'Saved on This Device'}
          </p>
          <h1 className="text-xl sm:text-3xl font-display font-bold text-slate-900 tracking-tight">
            Site Safety Inspection Log
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by country, zone, or issue..."
              className="w-full sm:w-64 min-h-[44px] pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-600"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex items-center p-1 bg-slate-100 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({reports.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('stop-work')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterMode === 'stop-work'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stop-Work Only
            </button>
          </div>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 sm:p-12 text-center space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-display font-semibold text-slate-900">
              {reports.length === 0 ? 'No site inspections recorded yet' : 'No matching inspections'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {reports.length === 0
                ? 'Run a safety check on a site photo, walkthrough video, or field scenario to log findings here.'
                : 'Adjust your search query or filter criteria.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNew}
            className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg active:scale-[0.98] transition-all cursor-pointer"
          >
            Start First Inspection
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Tap-Friendly Card List */}
          <div className="md:hidden bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {filtered.map((report) => {
              const fixedCount = report.hazards.filter((h) => h.status === 'Resolved').length;
              const dt = new Date(report.createdAt);
              const dateText = dt.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              });
              const timeText = dt.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div key={report.id} className="p-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenReport(report)}
                    className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                      <span>
                        {dateText} · {timeText}
                      </span>
                      {report.country && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-medium text-slate-700">
                            {report.country}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatModeLabel(report.mode)}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {report.siteZone}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      <span
                        className={`font-semibold ${
                          report.stopWorkRequired || report.overallRisk === 'Critical'
                            ? 'text-red-700'
                            : report.overallRisk === 'High'
                              ? 'text-orange-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {formatLogRiskLabel(report)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-600">
                        {report.hazards.length} issues ({fixedCount} fixed)
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDeleteReport(report.id)}
                      aria-label={`Delete inspection ${report.siteZone}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReport(report)}
                      aria-label={`Open ${report.siteZone}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-500 hover:text-amber-700 rounded transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Data Table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Date / Time</th>
                    <th className="py-3 px-4">Site Zone &amp; Source</th>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Risk Level</th>
                    <th className="py-3 px-4 text-right">Issues</th>
                    <th className="py-3 px-4 text-right">Fixed</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((report) => {
                    const fixedCount = report.hazards.filter((h) => h.status === 'Resolved').length;
                    const dt = new Date(report.createdAt);
                    const dateText = dt.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    });
                    const timeText = dt.toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <tr key={report.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {dateText} · {timeText}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenReport(report)}
                            className="text-left group cursor-pointer"
                          >
                            <div className="font-semibold text-slate-900 group-hover:text-amber-700 transition-colors">
                              {report.siteZone}
                            </div>
                            <div className="text-xs text-slate-500 truncate max-w-xs">
                              {report.sourceLabel}
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {report.country || '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {formatModeLabel(report.mode)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              report.stopWorkRequired || report.overallRisk === 'Critical'
                                ? 'text-red-700'
                                : report.overallRisk === 'High'
                                  ? 'text-orange-700'
                                  : report.overallRisk === 'Moderate'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                            }`}
                          >
                            {formatLogRiskLabel(report)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-900 tabular-nums">
                          {report.hazards.length}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          <span
                            className={
                              fixedCount === report.hazards.length && report.hazards.length > 0
                                ? 'text-emerald-700 font-semibold'
                                : 'text-slate-700'
                            }
                          >
                            {fixedCount} / {report.hazards.length}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenReport(report)}
                              className="px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-amber-700 border border-slate-200 hover:border-amber-600 rounded transition-colors cursor-pointer"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteReport(report.id)}
                              aria-label={`Delete inspection ${report.siteZone}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
