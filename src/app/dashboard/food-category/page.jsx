"use client";

import { useEffect, useState } from "react";
import {
  Utensils,
  Plus,
} from "lucide-react";
import moment from "moment";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import {
  createFoodCategory,
  deleteFoodCategoryById,
  getAllFoodCategories,
  getFoodCategoryById,
  updateFoodCategory,
} from "@/redux/foodCategoryAction";
import {
  BaseModal,
  TextInput,
  ImageUpload,
  Button,
  IconButton,
  SearchInput,
  SelectInput,
  TablePagination,
  PageHeader,
} from "@/Components/ui";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];

function getValidImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://navio-assets.s3.eu-central-1.amazonaws.com/${trimmed.replace(/^\/+/, "")}`;
}

export default function FoodCategoryPage() {
  const [categoryName, setCategoryName] = useState("");
  const [image, setImage] = useState(null);
  const [existingImage, setExistingImage] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [failedImages, setFailedImages] = useState({});

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("search");
      if (q !== null) setSearchQuery(q);
    }
    const handleGlobalSearch = (e) => {
      if (e?.detail?.query !== undefined) setSearchQuery(e.detail.query);
    };
    window.addEventListener("navio-global-search", handleGlobalSearch);
    return () => window.removeEventListener("navio-global-search", handleGlobalSearch);
  }, []);

  const router = useRouter();
  const dispatch = useDispatch();

  const { isAuthenticated } = useSelector((state) => state.user);
  const foodCategoryState = useSelector((state) => state.foodCategory) || {};
  const loading = foodCategoryState.loading;
  const singleCategory =
    foodCategoryState.singleCategory ||
    foodCategoryState.singleFoodCategory ||
    null;

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(getAllFoodCategories());
    }
  }, [dispatch, isAuthenticated]);

  useEffect(() => {
    if (isEditing && singleCategory) {
      setCategoryName(singleCategory.name || "");
      setExistingImage(singleCategory.image || null);
    }
  }, [singleCategory, isEditing]);

  const handleAddCategory = () => {
    if (!categoryName.trim()) {
      toast.error("Please enter category name");
      return;
    }

    if (!isEditing && !image) {
      toast.error("Please select an image");
      return;
    }

    const formData = new FormData();
    formData.append("name", categoryName.trim());
    if (image) {
      formData.append("image", image);
    }

    if (isEditing && editId) {
      dispatch(updateFoodCategory(editId, formData)).then(() => {
        toast.success("Category updated successfully!");
        resetForm();
        setIsFormModalOpen(false);
        dispatch(getAllFoodCategories());
      });
    } else {
      dispatch(createFoodCategory(formData)).then(() => {
        toast.success("Category added successfully!");
        resetForm();
        setIsFormModalOpen(false);
        dispatch(getAllFoodCategories());
      });
    }
  };

  const resetForm = () => {
    setCategoryName("");
    setImage(null);
    setExistingImage(null);
    setIsEditing(false);
    setEditId(null);
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (result.isConfirmed) {
        dispatch(deleteFoodCategoryById(id)).then(() => {
          dispatch(getAllFoodCategories());
          Swal.fire("Deleted!", "Food Category has been deleted.", "success");
        });
      }
    });
  };

  const handleEdit = (id) => {
    setIsEditing(true);
    setEditId(id);
    dispatch(getFoodCategoryById(id)).then(() => {
      setIsFormModalOpen(true);
    });
  };

  const rawList =
    foodCategoryState.categories ??
    foodCategoryState.foodCategory ??
    [];
  const allCategories = Array.isArray(rawList)
    ? rawList
    : Array.isArray(rawList?.data)
    ? rawList.data
    : [];
  const filteredCategories = allCategories.filter((item) =>
    item.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredCategories.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Food Categories"
        description="Manage restaurant food categories, display icons, and sorting"
        badge={`${filteredCategories.length} items`}
        actions={
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setIsFormModalOpen(true)}
          >
            Add Category
          </Button>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Table Search & Filter Bar */}
        <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100">
          <div className="w-full sm:w-72">
            <SearchInput
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              onClear={() => setSearchQuery("")}
              placeholder="Search category..."
            />
          </div>

          <div className="w-32">
            <SelectInput
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              options={PAGE_SIZE_OPTIONS.map((opt) => ({
                value: opt,
                label: `${opt} / page`,
              }))}
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="w-48 px-6 py-3.5 pl-24 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Image
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Category Name
                </th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Adding Date
                </th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan="4" className="py-12 text-center">
                    <div className="inline-flex items-center gap-3 text-sm text-gray-500">
                      <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-[#0BBF5C]" />
                      Loading categories...
                    </div>
                  </td>
                </tr>
              ) : pageRows.length > 0 ? (
                pageRows.map((item) => (
                  <tr key={item._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4 pl-24">
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50 shadow-sm">
                        {getValidImageUrl(item.image) && !failedImages[item._id] ? (
                          <img
                            src={getValidImageUrl(item.image)}
                            alt={item.name}
                            className="h-10 w-12 object-contain"
                            onError={() => {
                              setFailedImages((prev) => ({ ...prev, [item._id]: true }));
                            }}
                          />
                        ) : (
                          <Utensils className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-base font-semibold text-gray-900">
                      {item.name}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {item.createdAt ? moment(item.createdAt).format("DD/MM/YYYY") : "—"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <IconButton
                          variant="edit"
                          title="Edit"
                          onClick={() => handleEdit(item._id)}
                        />
                        <IconButton
                          variant="delete"
                          title="Delete"
                          onClick={() => handleDelete(item._id)}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="py-12 text-center text-sm text-gray-500">
                    No categories found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredCategories.length}
          pageSize={pageSize}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Form Modal using Reusable BaseModal */}
      {isFormModalOpen && (
        <BaseModal
          isOpen={true}
          onClose={() => {
            setIsFormModalOpen(false);
            if (!isEditing) resetForm();
          }}
          title={isEditing ? "Update Category" : "Add New Category"}
          subtitle="Configure food category identifier and display icon"
          badge={isEditing ? "Edit Category" : "New Category"}
          icon={Utensils}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <TextInput
              label="Category Name"
              required
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="e.g. Italian Pizza"
            />

            <ImageUpload
              label="Category Image"
              required={!isEditing}
              value={image || getValidImageUrl(existingImage)}
              onChange={(file) => setImage(file)}
              onRemove={() => setImage(null)}
              helperText="PNG, JPG, GIF, WEBP up to 10MB"
            />

            <div className="flex gap-3 pt-4 border-t border-gray-100">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  resetForm();
                  setIsFormModalOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={handleAddCategory}
              >
                {isEditing ? "Update Category" : "Add Category"}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}
    </div>
  );
}
