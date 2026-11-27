"use client";

import { useEffect, useState, useCallback } from "react";
import axiosInstance from "@/lib/axiosInstance";
import { Mail, ShieldCheck } from "lucide-react";
import {
  PageHeader,
  SearchInput,
  SelectInput,
  StatusBadge,
  IconButton,
  TablePagination,
  BaseDrawer,
  Textarea,
  Button,
} from "@/Components/ui";

const PAGE_SIZE = 20;

const STATUSES = ["new", "in_progress", "resolved", "closed"];

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const MODULE_OPTIONS = [
  { value: "", label: "All Modules" },
  { value: "food", label: "Food Delivery" },
  { value: "ride", label: "Ride Hailing" },
];

function fmt(ts) {
  if (!ts) return "-";
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString();
}

export default function ContactQueriesPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");

  const [detail, setDetail] = useState(null);
  const [detailStatus, setDetailStatus] = useState("");
  const [detailNote, setDetailNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: PAGE_SIZE };
      if (statusFilter) params.status = statusFilter;
      if (moduleFilter) params.module = moduleFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await axiosInstance.get("/contactQuery", { params });
      setRows(Array.isArray(data?.data?.data) ? data.data.data : Array.isArray(data?.data) ? data.data : []);
      setTotal(data?.data?.total ?? 0);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to load queries");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, moduleFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, moduleFilter, search]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openDetail = async (row) => {
    try {
      const { data } = await axiosInstance.get(`/contactQuery/${row._id}`);
      const doc = data?.data || row;
      setDetail(doc);
      setDetailStatus(doc.status ?? "new");
      setDetailNote(doc.admin_note ?? "");
      setSaveMsg("");
    } catch {
      setDetail(row);
      setDetailStatus(row.status ?? "new");
      setDetailNote(row.admin_note ?? "");
      setSaveMsg("");
    }
  };

  const closeDetail = () => {
    setDetail(null);
    setSaveMsg("");
  };

  const saveDetail = async () => {
    if (!detail) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const { data } = await axiosInstance.patch(`/contactQuery/${detail._id}`, {
        status: detailStatus,
        admin_note: detailNote,
      });
      const updated = data?.data || detail;
      setDetail(updated);
      setRows((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      setSaveMsg("Saved");
    } catch (e) {
      setSaveMsg(e?.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const mailto = detail
    ? `mailto:${detail.email}?subject=Re: ${encodeURIComponent(detail.subject ?? "")}`
    : "";

  return (
    <div className="space-y-6">
      {/* Title */}
      <PageHeader
        title="Contact Queries"
        description="Review and manage inbound customer contact inquiries and support tickets."
        badge={`${total} in inbox`}
      />

      {/* Table card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-center md:justify-between border-b border-gray-100">
          <div className="w-full sm:w-80">
            <SearchInput
              placeholder="Search name, email, subject…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-44">
              <SelectInput
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                options={MODULE_OPTIONS}
                placeholder=""
              />
            </div>

            <div className="w-full sm:w-40">
              <SelectInput
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={STATUS_OPTIONS}
                placeholder=""
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Contact
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Module
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Subject
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Message
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Status
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Date
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-sm text-gray-500">
                    Loading inquiries...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-sm text-gray-500">
                    No contact queries found
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{row.name}</div>
                      <div className="text-xs text-gray-500">{row.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          row.module === "ride"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {row.module === "ride" ? "Ride" : "Food"}
                      </span>
                    </td>
                    <td className="px-6 py-4 max-w-xs truncate text-sm font-medium text-gray-900">
                      {row.subject}
                    </td>
                    <td className="px-6 py-4 max-w-md truncate text-sm text-gray-600">
                      {row.message}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={row.status ?? "new"} dot />
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-xs text-gray-500">
                      {fmt(row.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <IconButton
                        variant="view"
                        title="View details"
                        onClick={() => openDetail(row)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <TablePagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={PAGE_SIZE}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-indigo-50/70 px-4 py-3 text-sm text-gray-700">
        <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
        Status updates and internal notes are visible only to admins — the sender never sees them.
      </div>

      {/* Error alert */}
      {error && (
        <div className="fixed top-4 right-4 bg-red-50 border border-red-200 rounded-lg px-4 py-3 z-50 text-sm text-red-600 shadow-md">
          {error}
        </div>
      )}

      {/* Detail Slide-over Drawer */}
      {detail && (
        <BaseDrawer
          isOpen={true}
          onClose={closeDetail}
          title="Query Details"
          subtitle={`Received on ${fmt(detail.createdAt)}`}
          badge={detail.status}
          width="max-w-xl"
          footer={
            <div className="flex items-center justify-between gap-3">
              <a
                href={mailto}
                className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
              >
                <Mail className="h-4 w-4" /> Reply by email
              </a>
              <div className="flex items-center gap-2">
                {saveMsg && (
                  <span className={`text-xs font-semibold mr-2 ${saveMsg === "Saved" ? "text-emerald-600" : "text-rose-500"}`}>
                    {saveMsg}
                  </span>
                )}
                <Button variant="secondary" onClick={closeDetail}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  onClick={saveDetail}
                  loading={saving}
                  disabled={saving}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          }
        >
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <div>
                <span className="text-xs font-medium uppercase text-gray-400">Name</span>
                <p className="text-sm font-semibold text-gray-900">{detail.name}</p>
              </div>
              <div>
                <span className="text-xs font-medium uppercase text-gray-400">Email</span>
                <p className="text-sm font-semibold text-gray-900">{detail.email}</p>
              </div>
              <div>
                <span className="text-xs font-medium uppercase text-gray-400">Inquiry Module</span>
                <p className="mt-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      detail.module === "ride"
                        ? "bg-blue-50 text-blue-700 border border-blue-200"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    {detail.module === "ride" ? "Ride Hailing" : "Food Delivery"}
                  </span>
                </p>
              </div>
              <div>
                <span className="text-xs font-medium uppercase text-gray-400">Current Status</span>
                <p className="mt-1">
                  <StatusBadge status={detail.status ?? "new"} dot />
                </p>
              </div>
              <div className="col-span-2">
                <span className="text-xs font-medium uppercase text-gray-400">Subject</span>
                <p className="text-sm font-semibold text-gray-900">{detail.subject}</p>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
                Message Content
              </span>
              <div className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-800 shadow-sm">
                {detail.message}
              </div>
            </div>

            <SelectInput
              label="Update Ticket Status"
              value={detailStatus}
              onChange={(e) => setDetailStatus(e.target.value)}
              options={STATUSES.map((s) => ({ value: s, label: s.replace("_", " ").toUpperCase() }))}
              placeholder=""
            />

            <Textarea
              label="Internal Admin Note"
              rows={3}
              value={detailNote}
              onChange={(e) => setDetailNote(e.target.value)}
              placeholder="Notes visible only to internal team…"
              helperText="Visible only to administrators"
            />
          </div>
        </BaseDrawer>
      )}
    </div>
  );
}
