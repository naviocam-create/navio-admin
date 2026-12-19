"use strict";
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import {
  Search,
  Plus,
  Store,
  SquarePen,
  Trash2,
  ArrowLeft,
  Utensils,
  Tag,
  ToggleLeft,
  ImageIcon,
  CloudUpload,
  ChevronDown,
} from "lucide-react";
import { toast } from "react-toastify";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import { apiCall } from "@/lib/apiCall";

const PAGE_SIZE_OPTIONS = [8, 10, 20, 50];

function pageItems(current, total) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "…", total];
  if (current >= total - 2) return [1, "…", total - 2, total - 1, total];
  return [1, "…", current - 1, current, current + 1, "…", total];
}

function getValidImageUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "null") return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  return `https://navio-assets.s3.eu-central-1.amazonaws.com/${trimmed.replace(/^\/+/, "")}`;
}

export default function MenusPricingPage() {
  const router = useRouter();
  const { isAuthenticated } = useSelector((state) => state.user);

  const [view, setView] = useState("list");
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE_OPTIONS[0]);
  const [searchQuery, setSearchQuery] = useState("");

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

  const [failedImages, setFailedImages] = useState({});

  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [itemName, setItemName] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [priceCurrency, setPriceCurrency] = useState(null);
  const listingCurrency = priceCurrency ?? restaurants.find(restaurant => restaurant._id === selectedRestaurant)?.currency ?? "XAF";
  const [isVeg, setIsVeg] = useState(false);
  const [status, setStatus] = useState("available");
  const [imageFile, setImageFile] = useState(null);
  const [existingImage, setExistingImage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  const fetchDependencies = useCallback(async () => {
    try {
      const [sellersRes, catRes] = await Promise.all([
        apiCall({ method: "GET", url: "/getAllfoodseller", params: { page: 0, rowsPerPage: 100 } }),
        apiCall({ method: "GET", url: "/getFoodCategory" }),
      ]);
      setRestaurants(sellersRes?.data || []);
      setCategories(catRes?.data || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: pageSize,
      };
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }
      const res = await apiCall({
        method: "GET",
        url: "/menu-items",
        params,
      });
      setItems(res?.data?.data || []);
      setTotal(res?.data?.total || 0);
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to load menu items");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchQuery]);

  useEffect(() => {
    fetchDependencies();
  }, [fetchDependencies]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const resetForm = () => {
    setEditingId(null);
    setItemName("");
    setSelectedRestaurant("");
    setDescription("");
    setSelectedCategory("");
    setBasePrice("");
    setPriceCurrency(null);
    setIsVeg(false);
    setStatus("available");
    setImageFile(null);
    setExistingImage("");
    setSaving(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setView("form");
  };

  const handleOpenEdit = (item) => {
    setEditingId(item._id);
    setItemName(item.name || "");
    setSelectedRestaurant(item.seller_profile?._id || item.seller_profile || item.sellerid || "");
    setDescription(item.description || "");
    setSelectedCategory(item.foodcategory?._id || item.foodcategory || "");
    setBasePrice(item.price ? String(item.price) : "");
    setPriceCurrency(item.currency || "XAF");
    setIsVeg(Boolean(item.isVeg));
    setStatus(item.status === "out_of_stock" || item.is_available === false ? "out_of_stock" : "available");
    setImageFile(null);
    const initialImg = Array.isArray(item.image) && item.image.length > 0 ? item.image[0] : (typeof item.image === "string" ? item.image : "");
    setExistingImage(initialImg);
    setView("form");
  };

  const handleSave = async () => {
    if (!itemName.trim()) {
      toast.error("Please enter item name");
      return;
    }
    if (!selectedRestaurant) {
      toast.error("Please select a restaurant");
      return;
    }
    if (!selectedCategory) {
      toast.error("Please select a category");
      return;
    }
    if (!basePrice || Number.isNaN(Number(basePrice)) || Number(basePrice) <= 0) {
      toast.error("Please enter a valid base price");
      return;
    }

    if (!/^[A-Z]{3}$/.test(listingCurrency)) {
      toast.error("Enter a three-letter currency code.");
      return;
    }
    setSaving(true);
    try {
      let finalImageUrl = existingImage;

      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", imageFile);
        const uploadRes = await apiCall({
          method: "POST",
          url: "/user/fileupload",
          data: uploadData,
        });
        finalImageUrl = uploadRes?.data?.file || uploadRes?.file || "";
      }

      const payload = {
        name: itemName.trim(),
        restaurant: selectedRestaurant,
        category: selectedCategory,
        description: description.trim(),
        price: Number(basePrice),
        currency: listingCurrency,
        isVeg: Boolean(isVeg),
        status,
        is_available: status === "available",
        image: finalImageUrl ? [finalImageUrl] : [],
      };

      if (editingId) {
        await apiCall({
          method: "PUT",
          url: `/menu-items/${editingId}`,
          data: payload,
        });
        toast.success("Menu item updated successfully!");
      } else {
        await apiCall({
          method: "POST",
          url: "/menu-items",
          data: payload,
        });
        toast.success("Menu item created successfully!");
      }

      resetForm();
      setView("list");
      fetchItems();
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to save menu item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You will not be able to revert this item!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#0BBF5C",
      cancelButtonColor: "#d33",
      confirmButtonText: "Yes, delete it!",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiCall({
            method: "DELETE",
            url: `/menu-items/${id}`,
          });
          Swal.fire("Deleted!", "Menu item has been deleted.", "success");
          fetchItems();
        } catch (err) {
          toast.error(err?.message || "Failed to delete item");
        }
      }
    });
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const firstShown = items.length ? (currentPage - 1) * pageSize + 1 : 0;
  const lastShown = (currentPage - 1) * pageSize + items.length;

  const cardPreviewUrl = imageFile
    ? URL.createObjectURL(imageFile)
    : getValidImageUrl(existingImage);

  if (view === "form") {
    return (
      <div className="max-w-6xl mx-auto pb-12">
        <button
          onClick={() => {
            resetForm();
            setView("list");
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 mb-4 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Menus &amp; Pricing
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {editingId ? "Edit Menu Item" : "Add New Menu Item"}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Create a new item and assign restaurant, category, and base pricing for delivery menus.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 self-start sm:self-auto border border-gray-200">
            <span className="h-2 w-2 rounded-full bg-[#0BBF5C]" />
            {editingId ? "Editing Item" : "Drafting New Item"}
          </span>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm mb-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#0BBF5C]" />
              <h2 className="text-base font-bold text-gray-900">Item &amp; Restaurant Details</h2>
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              REQUIRED *
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Classic Cheeseburger, Truffle Fries"
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0BBF5C] focus:ring-2 focus:ring-[#0BBF5C]/20 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Restaurant <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={selectedRestaurant}
                  onChange={(e) => setSelectedRestaurant(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-[#0BBF5C] focus:ring-2 focus:ring-[#0BBF5C]/20 outline-none appearance-none cursor-pointer transition-all pr-10"
                >
                  <option value="">Select Restaurant...</option>
                  {restaurants.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.store_name || r.username || "Restaurant"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-semibold text-gray-700">Description (Optional)</label>
              <span className="text-xs text-gray-400">Max 250 characters</span>
            </div>
            <textarea
              rows={4}
              maxLength={250}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe preparation, key ingredients, allergens, or serving size..."
              className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0BBF5C] focus:ring-2 focus:ring-[#0BBF5C]/20 outline-none resize-none transition-all"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm mb-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#0BBF5C]" />
              <h2 className="text-base font-bold text-gray-900">Category &amp; Pricing</h2>
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              CURRENCY: FCFA (XAF)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Category <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-[#0BBF5C] focus:ring-2 focus:ring-[#0BBF5C]/20 outline-none appearance-none cursor-pointer transition-all pr-10"
                >
                  <option value="">Select Category...</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Base Price <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-lg border border-gray-200 bg-white focus-within:border-[#0BBF5C] focus-within:ring-2 focus-within:ring-[#0BBF5C]/20 transition-all">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-700">
                  {listingCurrency}
                </span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  placeholder="2500"
                  className="w-full py-2.5 pl-14 pr-4 text-sm text-gray-900 placeholder-gray-400 bg-transparent outline-none"
                />
              </div>
              <label className="mt-3 block text-sm font-medium text-gray-700">
                Currency
                <input value={listingCurrency} maxLength={3} onChange={(event) => setPriceCurrency(event.target.value.toUpperCase())}
                  className="mt-1 block w-24 rounded-lg border border-gray-200 px-3 py-2" />
              </label>
              <p className="mt-1.5 text-xs text-gray-500">
                Exclude applicable local delivery taxes and service fees.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Food Type / Classification <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsVeg(true)}
                className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all text-left ${
                  isVeg
                    ? "border-emerald-500 bg-emerald-50/70 shadow-xs"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <span className="flex items-center justify-center w-5 h-5 rounded-[4px] border-2 border-emerald-600 bg-white shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                </span>
                <div>
                  <p className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                    Pure Vegetarian
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">Veg</span>
                  </p>
                  <p className="text-xs text-gray-500">Plant-based, vegetarian, dairy or eggless food</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsVeg(false)}
                className={`flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all text-left ${
                  !isVeg
                    ? "border-rose-500 bg-rose-50/70 shadow-xs"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <span className="flex items-center justify-center w-5 h-5 rounded-[4px] border-2 border-rose-600 bg-white shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                </span>
                <div>
                  <p className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                    Non-Vegetarian
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">Non-Veg</span>
                  </p>
                  <p className="text-xs text-gray-500">Contains meat, chicken, seafood, or egg products</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm mb-6">
          <div className="flex items-center gap-2 pb-4 mb-5 border-b border-gray-100">
            <ToggleLeft className="w-5 h-5 text-[#0BBF5C]" />
            <h2 className="text-base font-bold text-gray-900">Status &amp; Availability</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => setStatus("available")}
              className={`p-4 rounded-xl cursor-pointer border-2 transition-all flex items-start gap-3.5 ${
                status === "available"
                  ? "border-[#0BBF5C] bg-[#0BBF5C]/5"
                  : "border-gray-200 hover:border-gray-300 bg-white"
              }`}
            >
              <div
                className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  status === "available"
                    ? "border-[#0BBF5C] bg-[#0BBF5C]"
                    : "border-gray-300 bg-white"
                }`}
              >
                {status === "available" && <span className="h-2 w-2 rounded-full bg-white" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold text-gray-900">Available</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                    Active
                  </span>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Item is visible and ready for immediate ordering across customer apps.
                </p>
              </div>
            </div>

            <div
              onClick={() => setStatus("out_of_stock")}
              className={`p-4 rounded-xl cursor-pointer border-2 transition-all flex items-start gap-3.5 ${
                status === "out_of_stock"
                  ? "border-gray-900 bg-gray-50"
                  : "border-gray-200 hover:border-gray-300 bg-white"
              }`}
            >
              <div
                className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  status === "out_of_stock"
                    ? "border-gray-900 bg-gray-900"
                    : "border-gray-300 bg-white"
                }`}
              >
                {status === "out_of_stock" && <span className="h-2 w-2 rounded-full bg-white" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold text-gray-900">Out of Stock</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-200 text-gray-700">
                    Hidden
                  </span>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Temporarily unorderable; customers will see an &quot;unavailable&quot; flag.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm mb-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#0BBF5C]" />
              <h2 className="text-base font-bold text-gray-900">Item Image</h2>
            </div>
            <span className="text-xs text-gray-400 font-medium">Optional preview</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) {
                    setImageFile(e.dataTransfer.files[0]);
                  }
                }}
                className="h-full border-2 border-dashed border-gray-300 hover:border-gray-400 rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors bg-gray-50/40"
              >
                <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 mb-3">
                  <CloudUpload className="w-6 h-6 text-gray-600" />
                </div>
                <label className="cursor-pointer text-sm text-gray-600 font-medium">
                  <span className="text-[#0BBF5C] font-semibold hover:underline">
                    Upload item image
                  </span>{" "}
                  or drag and drop
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setImageFile(e.target.files[0]);
                      }
                    }}
                  />
                </label>
                <p className="text-xs text-gray-400 mt-1">
                  Recommended square 800x800px ratio for mobile apps
                </p>
                <span className="mt-3.5 inline-block px-3 py-1 rounded bg-gray-100 text-[11px] font-medium text-gray-600">
                  {imageFile ? imageFile.name : "PNG, JPG up to 5MB"}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-5 flex flex-col items-center justify-center">
              <span className="text-[11px] font-bold tracking-wider text-gray-500 uppercase mb-3 self-start">
                CARD PREVIEW
              </span>
              <div className="w-48 h-36 rounded-lg bg-white border border-gray-200 overflow-hidden shadow-sm flex items-center justify-center">
                {cardPreviewUrl ? (
                  <img
                    src={cardPreviewUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-gray-300">
                    <Utensils className="w-8 h-8 mb-1" />
                    <span className="text-xs text-gray-400">No image selected</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-gray-400 mt-3 text-center">
                Mobile app menu display preview
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setView("list");
            }}
            disabled={saving}
            className="cursor-pointer px-6 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="cursor-pointer px-6 py-2.5 rounded-lg bg-[#0BBF5C] hover:bg-[#09a650] text-sm font-semibold text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Saving..." : editingId ? "Update Menu Item" : "Add Menu Item"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Menus &amp; Pricing</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage menu items, base pricing, and category assignments
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search menu items..."
              className="w-full rounded-md border border-gray-200 bg-gray-50 py-1.5 pl-9 pr-3 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
            />
          </div>
          <button
            onClick={handleOpenAdd}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#0BBF5C] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#09a650] shadow-sm"
          >
            <Plus className="h-4 w-4" /> Add Menu Item
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50/80">
            <tr>
              <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                Item
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                Restaurant
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                Category
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                Base Price
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                Status
              </th>
              <th className="px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan="6" className="py-12 text-center">
                  <div className="inline-flex items-center gap-3 text-sm text-gray-500">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-[#0BBF5C]" />
                    Loading menu items...
                  </div>
                </td>
              </tr>
            ) : items.length > 0 ? (
              items.map((item) => {
                const itemImg = Array.isArray(item.image) && item.image.length > 0
                  ? item.image[0]
                  : (typeof item.image === "string" ? item.image : "");
                const validSrc = getValidImageUrl(itemImg);
                const isOutOfStock = item.status === "out_of_stock" || item.is_available === false;
                const restaurantName = item.seller_profile?.store_name || item.seller_profile?.username || "Restaurant";
                const categoryName = item.foodcategory?.name || item.categoryName || "General";

                return (
                  <tr key={item._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="h-14 w-14 rounded-lg bg-gray-100 overflow-hidden flex-shrink-0 flex items-center justify-center border border-gray-100">
                          {validSrc && !failedImages[item._id] ? (
                            <img
                              src={validSrc}
                              alt={item.name}
                              className="h-full w-full object-cover"
                              onError={() => setFailedImages((prev) => ({ ...prev, [item._id]: true }))}
                            />
                          ) : (
                            <Utensils className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                            {item.isVeg ? (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shrink-0"
                                title="Pure Vegetarian"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                VEG
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-300 shrink-0"
                                title="Non-Vegetarian"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                                NON-VEG
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 line-clamp-1 max-w-xs mt-0.5">
                            {item.description || "No description provided"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-800">
                        <Store className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="truncate max-w-[180px]">{restaurantName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">
                        {categoryName}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-gray-900">
                        {Number(item.price || 0).toLocaleString()} {item.currency || "XAF"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {isOutOfStock ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/50">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Out of Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/50">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Available
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          title="Edit"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-gray-200 bg-gray-50 text-gray-700 transition-colors hover:bg-gray-100"
                        >
                          <SquarePen className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item._id)}
                          title="Delete"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded bg-red-600 text-white transition-colors hover:bg-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-10 text-center text-sm text-gray-500">
                  No menu items found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-gray-200 px-6 py-4 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>
            Showing <span className="font-semibold text-gray-800">{firstShown}</span> to{" "}
            <span className="font-semibold text-gray-800">{lastShown}</span> of{" "}
            <span className="font-semibold text-gray-800">{total}</span> entries
          </span>
          <label className="flex items-center gap-2">
            Rows:
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="cursor-pointer rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-gray-800 focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            &lt; Prev
          </button>
          {pageItems(currentPage, totalPages).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="px-2 text-gray-400">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`h-9 min-w-9 cursor-pointer rounded-lg px-2.5 text-sm font-medium ${
                  p === currentPage ? "bg-[#0BBF5C] text-white" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {p}
              </button>
            )
          )}
          <button
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next &gt;
          </button>
        </div>
      </div>
    </div>
  );
}
