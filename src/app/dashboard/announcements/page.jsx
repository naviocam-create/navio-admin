"use client";

import { useLanguage } from "@/hooks/use-language";
import { useEffect, useState, useCallback } from "react";
import axiosInstance from "@/lib/axiosInstance";
import {
  Plus,
  Eye,
  EyeOff,
  BellRing,
  Calendar,
} from "lucide-react";
import {
  PageHeader,
  Button,
  IconButton,
  SelectInput,
  TablePagination,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import AnnouncementFormModal, {
  ANNOUNCEMENT_CATEGORIES,
} from "./AnnouncementFormModal";

const PAGE_SIZE = 15;

const CATEGORY_STYLES = {
  company_update: "bg-blue-50 text-blue-700 border-blue-200",
  new_service: "bg-purple-50 text-purple-700 border-purple-200",
  promotion: "bg-amber-50 text-amber-700 border-amber-200",
  customer_announcement: "bg-teal-50 text-teal-700 border-teal-200",
};

function CategoryBadge({ category }) {
  const entry = ANNOUNCEMENT_CATEGORIES.find((c) => c.value === category);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        CATEGORY_STYLES[category] ?? "border-gray-200 bg-gray-50 text-gray-700"
      }`}
    >
      {entry?.label ?? category}
    </span>
  );
}

function fmt(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
}

function isExpired(row) {
  if (!row?.expires_at) return false;
  const exp = new Date(row.expires_at).getTime();
  return !Number.isNaN(exp) && exp < Date.now();
}

export default function AnnouncementsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [categoryFilter, setCategoryFilter] = useState("");
  const [publishedFilter, setPublishedFilter] = useState("");

  // Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: PAGE_SIZE, includeUnpublished: "true" };
      if (categoryFilter) params.category = categoryFilter;
      const { data } = await axiosInstance.get("/announcements", { params });
      let list = data?.data?.data ?? data?.data ?? [];
      if (publishedFilter !== "") {
        const pub = publishedFilter === "true";
        list = list.filter((r) => r.is_published === pub);
      }
      setRows(list);
      setTotal(data?.data?.total ?? list.length);
    } catch (e) {
      setError(e?.response?.data?.message || "Failed to load announcements");
    } finally {
      setLoading(false);
    }
  }, [page, categoryFilter, publishedFilter]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, publishedFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setFormOpen(true);
  };

  const togglePublished = async (row) => {
    try {
      await axiosInstance.patch(`/announcements/${row._id}`, {
        is_published: !row.is_published,
      });
      fetchList();
    } catch {
      setError("Failed to update published status");
    }
  };

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: "Delete Announcement?",
      text: `Are you sure you want to remove "${row.title}"? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/announcements/${row._id}`);
        Swal.fire("Deleted!", "Announcement has been deleted.", "success");
        fetchList();
      } catch (err) {
        Swal.fire("Failed!", err?.response?.data?.message || "Could not delete.", "error");
      }
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        subtitle="Manage customer notices, promotions, and broadcast messages"
        actions={
          <Button variant="primary" icon={Plus} onClick={openCreate}>
            New Announcement
          </Button>
        }
      />

      {/* Filters bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:w-60">
            <SelectInput
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              placeholder="All categories"
              options={[
                { value: "", label: "All categories" },
                ...ANNOUNCEMENT_CATEGORIES,
              ]}
            />
          </div>
          <div className="w-full sm:w-48">
            <SelectInput
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
              placeholder="All statuses"
              options={[
                { value: "", label: "All statuses" },
                { value: "true", label: "Published" },
                { value: "false", label: "Unpublished" },
              ]}
            />
          </div>
        </div>
        <div className="text-xs font-medium text-gray-500">
          Showing <span className="font-semibold text-gray-800">{rows.length}</span> of{" "}
          <span className="font-semibold text-gray-800">{total}</span> total
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-6 py-3.5">Announcement</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Published Date</th>
                <th className="px-6 py-3.5">Expires</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
                      <span>Loading announcements...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <BellRing className="h-8 w-8 text-gray-300" />
                      <p className="font-medium text-gray-700">No announcements found</p>
                      <p className="text-xs text-gray-400">
                        Create your first announcement to notify passengers and partners
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id} className="transition-colors hover:bg-gray-50/70">
                    <td className="max-w-xs px-6 py-4">
                      <div className="flex items-center gap-3">
                        {row.image_url ? (
                          <img
                            src={row.image_url}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-gray-100"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
                            <BellRing className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-gray-900">{row.title}</p>
                          <p className="truncate text-xs text-gray-500">{row.content}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <CategoryBadge category={row.category} />
                    </td>

                    <td className="px-6 py-4">
                      {isExpired(row) ? (
                        <span
                          title={t("Expired on {date} — Hidden from website", { date: fmt(row.expires_at) })}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700"
                        >
                          <EyeOff className="h-3.5 w-3.5" /> Expired (Hidden)
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => togglePublished(row)}
                          title={row.is_published ? "Click to unpublish" : "Click to publish"}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all ${
                            row.is_published
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {row.is_published ? (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Published
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Draft
                            </>
                          )}
                        </button>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-gray-400" />
                        {fmt(row.published_at)}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs">
                      {row.expires_at ? (
                        <span
                          className={
                            isExpired(row)
                              ? "font-medium text-amber-700"
                              : "text-gray-600"
                          }
                        >
                          {fmt(row.expires_at)} {isExpired(row) && "(Expired)"}
                        </span>
                      ) : (
                        <span className="text-gray-400">Never</span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <IconButton
                          variant="edit"
                          size="sm"
                          onClick={() => openEdit(row)}
                          title="Edit"
                        />
                        <IconButton
                          variant="delete"
                          size="sm"
                          onClick={() => handleDelete(row)}
                          title="Delete"
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > PAGE_SIZE && (
          <TablePagination
            currentPage={page}
            totalItems={total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      <AnnouncementFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        editing={editing}
        onSuccess={fetchList}
      />
    </div>
  );
}
