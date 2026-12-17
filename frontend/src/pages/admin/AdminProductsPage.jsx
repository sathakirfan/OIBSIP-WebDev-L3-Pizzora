import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit3, Flame, Plus, Trash2, Upload } from 'lucide-react';
import {
  createProductApi,
  deleteProductApi,
  updateProductApi,
} from '../../services/adminApi';
import { fetchProductsApi } from '../../services/shopApi';
import { PIZZA_CATEGORIES } from '../../data/pizzas';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = PIZZA_CATEGORIES.filter((c) => c !== 'All');

const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  category: z.enum(CATEGORIES),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  image: z.string().trim().min(5, 'Provide an image URL or upload an image'),
  isVegetarian: z.boolean(),
  isBestSeller: z.boolean(),
  isAvailable: z.boolean(),
});

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const { showToast } = useToast();

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetchProductsApi({ limit: 50 });
      setProducts(res?.data?.products || []);
    } catch {
      showToast({ title: 'Error', message: 'Failed to load products.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      category: 'Classic Pizza',
      description: '',
      price: 399,
      image: '',
      isVegetarian: true,
      isBestSeller: false,
      isAvailable: true,
    },
  });

  const previewImage = watch('image');

  const openCreateModal = () => {
    setEditingProduct(null);
    reset({
      name: '',
      category: 'Classic Pizza',
      description: '',
      price: 399,
      image:
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
      isVegetarian: true,
      isBestSeller: false,
      isAvailable: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    reset({
      name: product.name,
      category: product.category,
      description: product.description,
      price: product.price,
      image: product.image,
      isVegetarian: product.isVegetarian,
      isBestSeller: product.isBestSeller,
      isAvailable: product.isAvailable,
    });
    setModalOpen(true);
  };

  const handleImageFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 450 * 1024) {
      showToast({
        title: 'File Too Large',
        message: 'Please select a PNG/JPG/WebP image under 450 KB.',
        type: 'error',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setValue('image', reader.result, { shouldValidate: true });
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values) => {
    try {
      if (editingProduct) {
        await updateProductApi(editingProduct._id, values);
        showToast({ title: 'Pizza Updated', message: `${values.name} saved.`, type: 'success' });
      } else {
        await createProductApi(values);
        showToast({ title: 'Pizza Created', message: `${values.name} added to menu.`, type: 'success' });
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      showToast({
        title: 'Save Failed',
        message: err.response?.data?.message || 'Unable to save pizza.',
        type: 'error',
      });
    }
  };

  const toggleFlag = async (product, field) => {
    try {
      await updateProductApi(product._id, { [field]: !product[field] });
      await loadProducts();
    } catch (err) {
      showToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to update product.',
        type: 'error',
      });
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" permanently from the menu?`)) return;
    try {
      await deleteProductApi(product._id);
      showToast({ title: 'Deleted', message: `${product.name} removed.`, type: 'info' });
      await loadProducts();
    } catch (err) {
      showToast({
        title: 'Delete Failed',
        message: err.response?.data?.message || 'Unable to delete pizza.',
        type: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-black">
            Product Catalogue Management
          </h1>
          <p className="text-sm text-brand-muted">
            Create, edit, enable/disable, and feature pizzas across the live customer menu.
          </p>
        </div>
        <Button variant="primary" onClick={openCreateModal}>
          <Plus className="w-4 h-4" />
          Add New Pizza
        </Button>
      </div>

      <div className="bg-brand-surface rounded-3xl border border-brand-black/10 shadow-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-brand-muted">Loading products...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-brand-cream/70 border-b border-brand-black/10 text-xs uppercase text-brand-muted">
                <tr>
                  <th className="py-3.5 px-5">Pizza</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Best Seller</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-black/5">
                {products.map((prod) => (
                  <tr key={prod._id} className="hover:bg-brand-cream/30">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <ImageWithFallback
                          src={prod.image}
                          alt={prod.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 bg-brand-black"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-brand-black">{prod.name}</p>
                          <p className="text-xs text-brand-muted truncate max-w-xs">
                            {prod.isVegetarian ? 'Veg' : 'Non-Veg'} • {prod.prepTimeMins}m
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge tone="neutral">{prod.category}</Badge>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-brand-black">₹{prod.price}</td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleFlag(prod, 'isBestSeller')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          prod.isBestSeller
                            ? 'bg-brand-orange/15 text-brand-orange border-brand-orange/30'
                            : 'bg-brand-cream text-brand-muted border-brand-black/10'
                        }`}
                      >
                        <Flame className="w-3 h-3" />
                        {prod.isBestSeller ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleFlag(prod, 'isAvailable')}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                          prod.isAvailable
                            ? 'bg-brand-success/10 text-brand-success border-brand-success/25'
                            : 'bg-brand-error/10 text-brand-error border-brand-error/25'
                        }`}
                      >
                        {prod.isAvailable ? 'Available' : 'Disabled'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(prod)}
                          aria-label={`Edit ${prod.name}`}
                          className="p-2 rounded-xl border border-brand-black/10 hover:border-brand-orange text-brand-black"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(prod)}
                          aria-label={`Delete ${prod.name}`}
                          className="p-2 rounded-xl border border-brand-black/10 hover:border-brand-error text-brand-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? `Edit ${editingProduct.name}` : 'Add New Pizza'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Pizza Name *</label>
              <input
                type="text"
                {...register('name')}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
              {errors.name && <p className="text-xs text-brand-error mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category *</label>
              <select
                {...register('category')}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Price (₹) *</label>
              <input
                type="number"
                {...register('price')}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
              />
              {errors.price && <p className="text-xs text-brand-error mt-1">{errors.price.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Upload Image (or paste URL below)</label>
              <label className="cursor-pointer flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-brand-orange text-xs font-semibold text-brand-orange hover:bg-brand-orange/5">
                <Upload className="w-4 h-4" />
                Choose Image File
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Image URL *</label>
            <input
              type="text"
              {...register('image')}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
            />
            {errors.image && <p className="text-xs text-brand-error mt-1">{errors.image.message}</p>}
            {previewImage && (
              <ImageWithFallback
                src={previewImage}
                alt="Preview"
                className="mt-2 w-28 h-20 rounded-xl object-cover border border-brand-black/10"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description *</label>
            <textarea
              rows={3}
              {...register('description')}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-black/15 text-sm"
            />
            {errors.description && (
              <p className="text-xs text-brand-error mt-1">{errors.description.message}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...register('isVegetarian')} className="accent-brand-orange" />
              <span>Vegetarian</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...register('isBestSeller')} className="accent-brand-orange" />
              <span>Best Seller</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...register('isAvailable')} className="accent-brand-orange" />
              <span>Available</span>
            </label>
          </div>

          <div className="pt-3 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={isSubmitting}>
              {editingProduct ? 'Save Changes' : 'Create Pizza'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
