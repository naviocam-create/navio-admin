"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  FileText,
  Plus,
  Search,
  Eye,
  Edit,
  Trash2,
  ShieldCheck,
  Scale,
  CheckCircle2,
  Clock,
  Archive,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useDispatch } from "react-redux";
import {
  PageHeader,
  Button,
  IconButton,
  StatusBadge,
  SearchInput,
  SelectInput,
  EmptyState,
} from "@/Components/ui";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import {
  fetchAllPolicies,
  createPolicy,
  updatePolicy,
  deletePolicy,
} from "@/redux/policyActions";
import PolicyFormModal from "./PolicyFormModal";
import PolicyPreviewModal from "./PolicyPreviewModal";
import moment from "moment";
import { toast } from "react-toastify";

export default function PoliciesPage() {
  const dispatch = useDispatch();

  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [previewPolicy, setPreviewPolicy] = useState(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const loadPolicies = async () => {
    setLoading(true);
    try {
      const data = await dispatch(fetchAllPolicies());
      setPolicies(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load policies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search ||
        p.title?.toLowerCase().includes(q) ||
        p.title_fr?.toLowerCase().includes(q) ||
        p.slug?.toLowerCase().includes(q) ||
        p.summary?.toLowerCase().includes(q) ||
        p.summary_fr?.toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [policies, search, statusFilter]);

  const handleOpenCreate = () => {
    setEditingPolicy(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (policy) => {
    setEditingPolicy(policy);
    setIsFormModalOpen(true);
  };

  const handleOpenPreview = (policy) => {
    setPreviewPolicy(policy);
    setIsPreviewModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setIsSubmitting(true);
    try {
      if (editingPolicy?._id) {
        await dispatch(updatePolicy(editingPolicy._id, payload));
      } else {
        await dispatch(createPolicy(payload));
      }
      setIsFormModalOpen(false);
      setEditingPolicy(null);
      await loadPolicies();
    } catch (err) {
      console.error("Policy submit error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (policy) => {
    const result = await Swal.fire({
      title: `Delete "${policy.title}"?`,
      text: "Are you sure you want to delete this policy document? This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#EF4444",
    });

    if (result.isConfirmed) {
      try {
        await dispatch(deletePolicy(policy._id));
        await loadPolicies();
      } catch (err) {
        console.error("Delete policy error:", err);
      }
    }
  };

  const activeCount = policies.filter((p) => p.status === "ACTIVE").length;
  const draftCount = policies.filter((p) => p.status === "DRAFT").length;
  const archivedCount = policies.filter((p) => p.status === "ARCHIVED").length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Page Header */}
      <PageHeader
        title="Legal Policies & Agreements"
        description="Manage dynamic Terms of Service, Privacy Policies, refund terms, and platform agreements using Jodit React rich editor."
        actions={
          <Button
            variant="primary"
            onClick={handleOpenCreate}
            icon={Plus}
          >
            Add New Policy
          </Button>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Documents
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">{policies.length}</span>
            <span className="text-xs text-gray-400">Policies on system</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active / Published
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-green-600">{activeCount}</span>
            <span className="text-xs text-gray-400">Live on website</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Draft Documents
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">{draftCount}</span>
            <span className="text-xs text-gray-400">Hidden from public</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Archived Policies
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
              <Archive className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-gray-900">{archivedCount}</span>
            <span className="text-xs text-gray-400">Discontinued</span>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="w-full md:w-96">
          <SearchInput
            placeholder="Search policies by title, slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="w-44">
            <SelectInput
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "ALL", label: "All Status" },
                { value: "ACTIVE", label: "Active" },
                { value: "DRAFT", label: "Draft" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-600">
              <tr>
                <th className="px-6 py-3.5">Policy Document</th>
                <th className="px-6 py-3.5">URL Slug</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Last Updated</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#0BBF5C] border-t-transparent" />
                      <span>Loading policy documents...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPolicies.length > 0 ? (
                filteredPolicies.map((policy) => {
                  return (
                    <tr
                      key={policy._id}
                      className="transition-colors hover:bg-gray-50/70"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0BBF5C]">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-900">{policy.title}</p>
                              <div className="flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                  EN
                                </span>
                                {policy.content_fr ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200" title={policy.title_fr || "Français disponible"}>
                                    FR
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-400">
                                    FR -
                                  </span>
                                )}
                              </div>
                            </div>
                            {policy.title_fr && (
                              <p className="text-xs text-purple-700 font-medium truncate mt-0.5">
                                FR: {policy.title_fr}
                              </p>
                            )}
                            {policy.summary ? (
                              <p className="truncate text-xs text-gray-500 max-w-md mt-0.5">
                                {policy.summary}
                              </p>
                            ) : (
                              <p className="text-xs text-gray-400 italic mt-0.5">No summary</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="font-mono text-xs rounded-md bg-gray-100 px-2 py-1 text-gray-700">
                          /{policy.slug}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={policy.status || "ACTIVE"} />
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-500">
                        {moment(policy.updatedAt || policy.createdAt).format("MMM DD, YYYY")}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <IconButton
                            icon={Eye}
                            title="Preview Policy"
                            variant="default"
                            onClick={() => handleOpenPreview(policy)}
                          />
                          <IconButton
                            icon={Edit}
                            title="Edit with Jodit Editor"
                            variant="primary"
                            onClick={() => handleOpenEdit(policy)}
                          />
                          <IconButton
                            icon={Trash2}
                            title="Delete Policy"
                            variant="danger"
                            onClick={() => handleDelete(policy)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" className="py-12">
                    <EmptyState
                      title="No policy documents found"
                      description="Click the button below to create your first policy document."
                      actionLabel="Create Policy"
                      onAction={handleOpenCreate}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor Modal */}
      <PolicyFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingPolicy(null);
        }}
        initialData={editingPolicy}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
      />

      {/* Preview Modal */}
      <PolicyPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => {
          setIsPreviewModalOpen(false);
          setPreviewPolicy(null);
        }}
        policy={previewPolicy}
      />
    </div>
  );
}

