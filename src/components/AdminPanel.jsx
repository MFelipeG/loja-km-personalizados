import React, { useState, useEffect } from 'react';
import {
  Lock,
  LogOut,
  Package,
  MessageSquare,
  Settings,
  Printer,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  Search,
  ExternalLink,
  Save,
  Clock,
  Truck,
  Plus,
  RefreshCw,
  X,
  Key,
  ShieldCheck,
  Mail,
  Phone,
  BarChart2,
  Boxes,
  Star,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Gift,
  Pencil,
  Image as ImageIcon,
  Cloud,
  CloudOff,
  Send,
  Users,
  Copy,
  Download
} from 'lucide-react';
import A4PrintModal from './A4PrintModal';
import SheetItemPicker from './SheetItemPicker';
import { compressImageToDataUrl } from '../utils/imageCompress';
import { ADDON_CATEGORIES, getAddonCategoryLabel } from '../utils/addonCategories';
import { apiUrl, resolveAssetUrl } from '../utils/api';

export default function AdminPanel({ isOpen, onClose, onSettingsUpdated }) {
  if (!isOpen) return null;

  // Authentication states
  const [token, setToken] = useState(localStorage.getItem('km_admin_token') || '');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Active admin tab
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'reviews', 'settings'

  // Orders state
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [isAddingReview, setIsAddingReview] = useState(false);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [newReviewOrigin, setNewReviewOrigin] = useState('google');
  const [newReviewPhotoFiles, setNewReviewPhotoFiles] = useState([]);
  const [newReviewPhotoPreviews, setNewReviewPhotoPreviews] = useState([]);
  const [submittingManualReview, setSubmittingManualReview] = useState(false);

  // Addons / Embalagens & Extras state
  const [addons, setAddons] = useState([]);
  const [loadingAddons, setLoadingAddons] = useState(false);
  const [isAddingAddon, setIsAddingAddon] = useState(false);
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('');
  const [newAddonStock, setNewAddonStock] = useState('');
  const [newAddonCategory, setNewAddonCategory] = useState('caixas');
  const [newAddonSheetItem, setNewAddonSheetItem] = useState('');
  const [newAddonDesc, setNewAddonDesc] = useState('');
  const [newAddonImageFile, setNewAddonImageFile] = useState(null);
  const [newAddonImagePreview, setNewAddonImagePreview] = useState(null);
  const [submittingAddon, setSubmittingAddon] = useState(false);

  // Review Editing state
  const [editingReview, setEditingReview] = useState(null);
  const [editReviewName, setEditReviewName] = useState('');
  const [editReviewRating, setEditReviewRating] = useState(5);
  const [editReviewComment, setEditReviewComment] = useState('');
  const [editReviewOrigin, setEditReviewOrigin] = useState('google');
  const [editReviewExistingPhotos, setEditReviewExistingPhotos] = useState([]);
  const [editReviewNewPhotoFiles, setEditReviewNewPhotoFiles] = useState([]);
  const [editReviewNewPhotoPreviews, setEditReviewNewPhotoPreviews] = useState([]);
  const [submittingEditReview, setSubmittingEditReview] = useState(false);

  // Addon Editing state
  const [editingAddon, setEditingAddon] = useState(null);
  const [editAddonName, setEditAddonName] = useState('');
  const [editAddonPrice, setEditAddonPrice] = useState('');
  const [editAddonStock, setEditAddonStock] = useState('');
  const [editAddonCategory, setEditAddonCategory] = useState('caixas');
  const [adjustingAddonStockId, setAdjustingAddonStockId] = useState('');
  const [editAddonSheetItem, setEditAddonSheetItem] = useState('');
  const [editAddonDesc, setEditAddonDesc] = useState('');
  const [editAddonImageFile, setEditAddonImageFile] = useState(null);
  const [editAddonImagePreview, setEditAddonImagePreview] = useState(null);
  const [editAddonRemoveImage, setEditAddonRemoveImage] = useState(false);
  const [submittingEditAddon, setSubmittingEditAddon] = useState(false);

  // Stock state from Google Sheets
  const [stockData, setStockData] = useState(null);
  const [loadingStock, setLoadingStock] = useState(false);
  const [stockSearch, setStockSearch] = useState('');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('Todos');

  // Settings state
  const [settingsForm, setSettingsForm] = useState({
    whatsapp: '',
    email: '',
    instagram: '',
    tiktok: '',
    facebook: '',
    productionDays: 2,
    shippingInfoText: '',
    careInstructions: '',
    googleSheetsCsvUrl: '',
    stockWebhookUrl: '',
    googleAnalyticsId: 'GTM-NLJPFJV8',
    kits: [],
    shippingMethods: [],
    newUsername: '',
    newPassword: ''
  });
  const [currentAdminUser, setCurrentAdminUser] = useState('admin');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMessage, setSettingsSavedMessage] = useState('');
  const [cloudStatus, setCloudStatus] = useState({ enabled: false, lastLoadAt: null, lastSyncAt: null, error: null });
  const [syncingCloud, setSyncingCloud] = useState(false);

  // Contacts, Tracking & Direct Email Composer state
  const [contacts, setContacts] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [emailQuota, setEmailQuota] = useState({ enabled: false, remainingDailyQuota: null, error: null });
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [trackingInputs, setTrackingInputs] = useState({});
  const [savingTrackingCode, setSavingTrackingCode] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [contactFilter, setContactFilter] = useState('all'); // 'all' | 'subscribed' | 'order_only' | 'unsubscribed'
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactConsent, setNewContactConsent] = useState(true);
  const [emailMode, setEmailMode] = useState('single'); // 'single' | 'all'
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailRecipientName, setEmailRecipientName] = useState('');
  const [emailOrderCode, setEmailOrderCode] = useState('');
  const [emailTrackingCode, setEmailTrackingCode] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSendResult, setEmailSendResult] = useState(null);

  const fetchCloudStatus = async (authToken = token) => {
    if (!authToken) return;
    try {
      const res = await fetch(apiUrl('/api/admin/cloud-status'), {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCloudStatus(data);
      }
    } catch {}
  };

  const handleManualCloudSync = async () => {
    if (!token) return;
    setSyncingCloud(true);
    try {
      const res = await fetch(apiUrl('/api/admin/cloud-sync'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.status) setCloudStatus(data.status);
      if (data.success) {
        alert('☁️ Banco de dados salvo na nuvem (Google Drive) com sucesso!');
      } else {
        alert(data.error || 'Ainda falta atualizar o Google Apps Script para ativar a nuvem.');
      }
    } catch (err) {
      alert('Erro ao testar nuvem: ' + err.message);
    } finally {
      setSyncingCloud(false);
    }
  };

  // Fetch admin orders
  const fetchOrders = async (authToken = token) => {
    if (!authToken) return;
    setLoadingOrders(true);
    try {
      const res = await fetch(apiUrl('/api/admin/orders'), {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        setTrackingInputs((prev) => {
          const next = { ...prev };
          for (const ord of data) {
            if (next[ord.code] === undefined) {
              next[ord.code] = ord.trackingCode || '';
            }
          }
          return next;
        });
      } else if (res.status === 401 || res.status === 403) {
        handleLogout();
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Fetch all reviews for moderation with smart local backup sync
  const fetchReviews = async (authToken = token) => {
    if (!authToken) return;
    setLoadingReviews(true);
    try {
      const res = await fetch(apiUrl('/api/admin/reviews'), {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        let data = await res.json();

        // Check if there is a local admin backup with reviews that the server lost on restart
        const backupRaw = localStorage.getItem('km_admin_reviews_backup');
        if (backupRaw) {
          try {
            const backupList = JSON.parse(backupRaw);
            if (Array.isArray(backupList) && backupList.length > 0) {
              const serverIds = new Set(data.map((r) => r.id));
              // Filter out old mock reviews (rev-1, rev-2, rev-3)
              const cleanBackupList = backupList.filter(
                (r) => r.id !== 'rev-1' && r.id !== 'rev-2' && r.id !== 'rev-3'
              );
              const missing = cleanBackupList.filter((r) => !serverIds.has(r.id));

              if (missing.length > 0) {
                console.log('Restoring missing reviews from local admin backup:', missing.length);
                const syncRes = await fetch(apiUrl('/api/admin/reviews/sync'), {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${authToken}`
                  },
                  body: JSON.stringify({ backupReviews: cleanBackupList })
                });
                if (syncRes.ok) {
                  const syncData = await syncRes.json();
                  data = syncData.reviews || data;
                }
              }
            }
          } catch (e) {
            console.error('Error checking review backup:', e);
          }
        }

        // Keep local backup clean without placeholder reviews
        const cleanData = data.filter(
          (r) => r.id !== 'rev-1' && r.id !== 'rev-2' && r.id !== 'rev-3'
        );
        localStorage.setItem('km_admin_reviews_backup', JSON.stringify(cleanData));
        setReviews(cleanData);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  // Fetch current store settings
  const fetchSettings = async () => {
    try {
      const res = await fetch(apiUrl('/api/settings'));
      if (res.ok) {
        const data = await res.json();
        setSettingsForm({
          whatsapp: data.whatsapp || '351965639401',
          email: data.email || 'kmpersonalisados@gmail.com',
          instagram: data.instagram || '',
          tiktok: data.tiktok || '',
          facebook: data.facebook || '',
          productionDays: data.productionDays || 2,
          shippingInfoText: data.shippingInfoText || '',
          careInstructions: data.careInstructions || '',
          googleSheetsCsvUrl: data.googleSheetsCsvUrl || '',
          stockWebhookUrl: data.stockWebhookUrl || 'https://script.google.com/macros/s/AKfycbzHDz-ph4CPy65wZhTW8wBM6K4bJjhRb1cPl3JAmSOFaI3K77rMn7_G2Mtda8LUNfnx/exec',
          googleAnalyticsId: data.googleAnalyticsId || 'GTM-NLJPFJV8',
          kits: data.kits || [],
          shippingMethods: data.shippingMethods || [],
          newUsername: '',
          newPassword: ''
        });
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  // Fetch stock from Google Sheets via backend
  const fetchStock = async (authToken = token) => {
    if (!authToken) return;
    setLoadingStock(true);
    try {
      const res = await fetch(apiUrl('/api/admin/stock'), {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStockData(data);
      }
    } catch (err) {
      console.error('Error fetching stock:', err);
    } finally {
      setLoadingStock(false);
    }
  };

  // Handle create manual review (e.g. Google Reviews - up to 3 compressed persistent photos)
  const handleCreateManualReview = async (e) => {
    e.preventDefault();
    if (!newReviewName.trim() || !newReviewComment.trim()) {
      alert('Preencha o nome do cliente e o comentário.');
      return;
    }
    setSubmittingManualReview(true);
    try {
      const formData = new FormData();
      formData.append('name', newReviewName.trim());
      formData.append('rating', newReviewRating);
      formData.append('comment', newReviewComment.trim());
      formData.append('origin', newReviewOrigin);
      formData.append('badge', newReviewOrigin === 'google' ? 'Avaliação no Google' : 'Compra Verificada');
      if (newReviewPhotoFiles && newReviewPhotoFiles.length > 0) {
        const compressed = await Promise.all(newReviewPhotoFiles.map((f) => compressImageToDataUrl(f, 950, 0.84)));
        formData.append('photoDataUrls', JSON.stringify(compressed));
      }

      const res = await fetch(apiUrl('/api/admin/reviews'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        setNewReviewName('');
        setNewReviewRating(5);
        setNewReviewComment('');
        setNewReviewPhotoFiles([]);
        setNewReviewPhotoPreviews([]);
        setIsAddingReview(false);
        fetchReviews(token);
        fetchCloudStatus(token);
        alert('Avaliação adicionada com sucesso e já publicada no site!');
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao adicionar avaliação.');
      }
    } catch (err) {
      alert('Erro de conexão ao adicionar avaliação: ' + err.message);
    } finally {
      setSubmittingManualReview(false);
    }
  };

  // Handle start editing review
  const handleStartEditReview = (rev) => {
    setEditingReview(rev);
    setEditReviewName(rev.name || '');
    setEditReviewRating(rev.rating || 5);
    setEditReviewComment(rev.comment || '');
    setEditReviewOrigin(rev.origin || 'google');
    const existing = (rev.photos && rev.photos.length) ? [...rev.photos] : (rev.photoUrl ? [rev.photoUrl] : []);
    setEditReviewExistingPhotos(existing);
    setEditReviewNewPhotoFiles([]);
    setEditReviewNewPhotoPreviews([]);
  };

  // Handle remove existing photo when editing
  const handleRemoveExistingReviewPhoto = (index) => {
    setEditReviewExistingPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle save edited review
  const handleSaveEditReview = async (e) => {
    e.preventDefault();
    if (!editingReview) return;
    if (!editReviewName.trim() || !editReviewComment.trim()) {
      alert('Preencha o nome do cliente e o comentário.');
      return;
    }

    setSubmittingEditReview(true);
    try {
      const formData = new FormData();
      formData.append('name', editReviewName.trim());
      formData.append('rating', editReviewRating);
      formData.append('comment', editReviewComment.trim());
      formData.append('origin', editReviewOrigin);
      formData.append('badge', editReviewOrigin === 'google' ? 'Avaliação no Google' : 'Compra Verificada');
      formData.append('existingPhotos', JSON.stringify(editReviewExistingPhotos));

      if (editReviewNewPhotoFiles.length > 0) {
        const compressed = await Promise.all(editReviewNewPhotoFiles.map((f) => compressImageToDataUrl(f, 950, 0.84)));
        formData.append('photoDataUrls', JSON.stringify(compressed));
      }

      const res = await fetch(apiUrl(`/api/admin/reviews/${editingReview.id}`), {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        setEditingReview(null);
        fetchReviews(token);
        fetchCloudStatus(token);
        alert('Depoimento e fotos atualizados com sucesso!');
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao salvar alterações.');
      }
    } catch (err) {
      alert('Erro de conexão ao salvar: ' + err.message);
    } finally {
      setSubmittingEditReview(false);
    }
  };

  // Addons / Embalagens handlers with smart backup sync
  const fetchAddons = async (authToken = token) => {
    setLoadingAddons(true);
    try {
      const res = await fetch(apiUrl(authToken ? '/api/admin/addons' : '/api/addons'), {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
      });
      if (res.ok) {
        let data = await res.json();
        data = Array.isArray(data) ? data : [];

        if (authToken) {
          const backupRaw = localStorage.getItem('km_admin_addons_backup');
          if (backupRaw) {
            try {
              const backupList = JSON.parse(backupRaw);
              if (Array.isArray(backupList) && backupList.length > 0) {
                const serverIds = new Set(data.map((a) => a.id));
                const cleanBackup = backupList.filter(
                  (a) => !['addon-caixa-rosa', 'addon-sacola-rosa', 'addon-saco-organza'].includes(a.id)
                );
                const missing = cleanBackup.filter((a) => !serverIds.has(a.id));
                if (missing.length > 0) {
                  const syncRes = await fetch(apiUrl('/api/admin/addons/sync'), {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${authToken}`
                    },
                    body: JSON.stringify({ backupAddons: cleanBackup })
                  });
                  if (syncRes.ok) {
                    const syncData = await syncRes.json();
                    data = syncData.addons || data;
                  }
                }
              }
            } catch {}
          }
          const cleanAddons = data.filter(
            (a) => !['addon-caixa-rosa', 'addon-sacola-rosa', 'addon-saco-organza'].includes(a.id)
          );
          localStorage.setItem('km_admin_addons_backup', JSON.stringify(cleanAddons));
          setAddons(cleanAddons);
        } else {
          setAddons(data);
        }
      }
    } catch (err) {
      console.error('Error fetching addons:', err);
    } finally {
      setLoadingAddons(false);
    }
  };

  const handleAddAddon = async (e) => {
    e.preventDefault();
    if (!newAddonName.trim()) {
      alert('Informe o nome da embalagem ou produto adicional.');
      return;
    }
    setSubmittingAddon(true);
    try {
      const formData = new FormData();
      formData.append('name', newAddonName.trim());
      formData.append('price', Number(newAddonPrice) || 0);
      formData.append('category', newAddonCategory || 'caixas');
      if (newAddonStock !== '') formData.append('stockQuantity', String(Math.max(0, Math.floor(Number(newAddonStock) || 0))));
      if (newAddonSheetItem) formData.append('sheetItemName', newAddonSheetItem.trim());
      if (newAddonDesc) formData.append('description', newAddonDesc.trim());
      if (newAddonImageFile) {
        const compressed = await compressImageToDataUrl(newAddonImageFile, 900, 0.84);
        formData.append('imageDataUrl', compressed);
      }

      const res = await fetch(apiUrl('/api/admin/addons'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        setNewAddonName('');
        setNewAddonPrice('');
        setNewAddonStock('');
        setNewAddonCategory('caixas');
        setNewAddonSheetItem('');
        setNewAddonDesc('');
        setNewAddonImageFile(null);
        setNewAddonImagePreview(null);
        setIsAddingAddon(false);
        fetchAddons(token);
        fetchCloudStatus(token);
        alert('Embalagem / Produto Adicional guardado com sucesso!');
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao guardar item adicional.');
      }
    } catch (err) {
      alert('Erro de conexão ao guardar: ' + err.message);
    } finally {
      setSubmittingAddon(false);
    }
  };

  const handleDeleteAddon = async (id) => {
    if (!confirm('Deseja realmente remover esta embalagem / produto adicional?')) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/addons/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const updated = addons.filter((a) => a.id !== id);
        localStorage.setItem('km_admin_addons_backup', JSON.stringify(updated));
        setAddons(updated);
        fetchCloudStatus(token);
      } else {
        alert('Erro ao excluir item.');
      }
    } catch (err) {
      alert('Erro de conexão: ' + err.message);
    }
  };

  const handleToggleAddon = async (id, currentActive) => {
    try {
      const res = await fetch(apiUrl(`/api/admin/addons/${id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ active: !currentActive })
      });
      if (res.ok) {
        fetchAddons(token);
      }
    } catch (err) {
      console.error('Error toggling addon:', err);
    }
  };

  // Quick manual stock adjustment (-1 sale / +1 restock) directly from addon card
  const handleQuickAdjustAddonStock = async (addon, delta) => {
    if (adjustingAddonStockId) return;
    setAdjustingAddonStockId(addon.id);
    try {
      const res = await fetch(apiUrl(`/api/admin/addons/${encodeURIComponent(addon.id)}/stock`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          delta,
          deductFromSheet: delta < 0
        })
      });
      if (res.ok) {
        fetchAddons(token);
        fetchCloudStatus(token);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao atualizar estoque do item.');
      }
    } catch (err) {
      alert('Erro ao ajustar estoque: ' + err.message);
    } finally {
      setAdjustingAddonStockId('');
    }
  };

  // Handle start editing addon
  const handleStartEditAddon = (addon) => {
    setEditingAddon(addon);
    setEditAddonName(addon.name || '');
    setEditAddonPrice(addon.price !== undefined ? addon.price : '');
    setEditAddonStock(typeof addon.stockQuantity === 'number' ? String(addon.stockQuantity) : '');
    setEditAddonCategory(addon.category || 'caixas');
    setEditAddonSheetItem(addon.sheetItemName || '');
    setEditAddonDesc(addon.description || '');
    setEditAddonImageFile(null);
    setEditAddonImagePreview(null);
    setEditAddonRemoveImage(false);
  };

  // Handle save edited addon
  const handleSaveEditAddon = async (e) => {
    e.preventDefault();
    if (!editingAddon) return;
    if (!editAddonName.trim()) {
      alert('Informe o nome do produto ou embalagem.');
      return;
    }

    setSubmittingEditAddon(true);
    try {
      const formData = new FormData();
      formData.append('name', editAddonName.trim());
      formData.append('price', Number(editAddonPrice) || 0);
      formData.append('category', editAddonCategory || 'caixas');
      formData.append('stockQuantity', editAddonStock === '' ? '' : String(Math.max(0, Math.floor(Number(editAddonStock) || 0))));
      formData.append('sheetItemName', editAddonSheetItem.trim());
      formData.append('description', editAddonDesc.trim());
      formData.append('removeImage', editAddonRemoveImage ? 'true' : 'false');
      if (editAddonImageFile) {
        const compressed = await compressImageToDataUrl(editAddonImageFile, 900, 0.84);
        formData.append('imageDataUrl', compressed);
      }

      const res = await fetch(apiUrl(`/api/admin/addons/${editingAddon.id}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        setEditingAddon(null);
        fetchAddons(token);
        fetchCloudStatus(token);
        alert('Embalagem / Produto Adicional atualizado com sucesso!');
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao atualizar item.');
      }
    } catch (err) {
      alert('Erro de conexão ao salvar: ' + err.message);
    } finally {
      setSubmittingEditAddon(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrders(token);
      fetchReviews(token);
      fetchSettings();
      fetchStock(token);
      fetchAddons(token);
      fetchCloudStatus(token);
      fetchContacts(token);
    }
  }, [token]);

  // Fetch contacts, RGPD permissions & Apps Script email quota
  const fetchContacts = async (authToken = token) => {
    if (!authToken) return;
    setLoadingContacts(true);
    try {
      const res = await fetch(apiUrl('/api/admin/contacts'), {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setContacts(Array.isArray(data.contacts) ? data.contacts : []);
        setEmailLogs(Array.isArray(data.emailLogs) ? data.emailLogs : []);
        if (data.quota) setEmailQuota(data.quota);
      }
    } catch (err) {
      console.error('Error fetching contacts:', err);
    } finally {
      setLoadingContacts(false);
    }
  };

  // Save order tracking code & optionally notify customer directly by email
  const handleSaveOrderTracking = async (ord, sendEmail = false) => {
    const trackingValue = String(trackingInputs[ord.code] ?? ord.trackingCode ?? '').trim();
    if (sendEmail && !ord.customerEmail) {
      alert('Esta encomenda não possui e-mail registado.');
      return;
    }

    setSavingTrackingCode(ord.code);
    try {
      const res = await fetch(apiUrl(`/api/admin/orders/${encodeURIComponent(ord.code)}/tracking`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trackingCode: trackingValue,
          sendEmail
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        fetchOrders(token);
        fetchContacts(token);
        if (sendEmail) {
          if (data.emailSent) {
            alert(`✅ Código de rastreio salvo e e-mail enviado para ${ord.customerEmail}!`);
          } else {
            alert(`Código salvo, mas o e-mail falhou: ${data.emailError || 'Atualize o Apps Script para enviar e-mails.'}`);
          }
        } else {
          alert('✅ Código de rastreio guardado com sucesso!');
        }
      } else {
        alert(data.error || 'Erro ao guardar código de rastreio.');
      }
    } catch (err) {
      alert('Erro ao guardar rastreio: ' + err.message);
    } finally {
      setSavingTrackingCode('');
    }
  };

  const handleOpenEmailForCustomer = ({ email, name, orderCode = '', trackingCode = '' }) => {
    setEmailMode('single');
    setEmailRecipient(email || '');
    setEmailRecipientName(name || '');
    setEmailOrderCode(orderCode || '');
    setEmailTrackingCode(trackingCode || '');
    setEmailSendResult(null);
    if (trackingCode && !emailSubject) {
      setEmailSubject(`Rastreio da Encomenda ${orderCode || ''} - KM Personalizados`.trim());
      setEmailMessage(
        `Olá {nome}!\n\nA sua encomenda ${orderCode || '{codigo}'} foi enviada!\nCódigo de rastreio: {rastreio}\n\nQualquer dúvida, estamos à disposição.`
      );
    }
    setActiveTab('contacts');
  };

  const handleSendAdminEmail = async (e) => {
    e.preventDefault();
    setEmailSendResult(null);

    if (!emailSubject.trim() || !emailMessage.trim()) {
      alert('Preencha o assunto e a mensagem do e-mail.');
      return;
    }
    if (emailMode === 'single' && !emailRecipient.trim()) {
      alert('Selecione um cliente ou digite o e-mail de destino.');
      return;
    }

    const subscribedCount = contacts.filter((c) => c.marketingConsent === true && !c.unsubscribed).length;
    if (emailMode === 'all') {
      if (subscribedCount === 0) {
        alert('Ainda não há clientes que autorizaram promoções/novidades (RGPD).');
        return;
      }
      if (!confirm(`Confirmar envio deste e-mail para todos os ${subscribedCount} inscritos autorizados?`)) {
        return;
      }
    }

    setSendingEmail(true);
    try {
      const res = await fetch(apiUrl('/api/admin/email/send'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          mode: emailMode,
          recipientEmail: emailRecipient.trim(),
          recipientName: emailRecipientName.trim(),
          orderCode: emailOrderCode.trim(),
          trackingCode: emailTrackingCode.trim(),
          subject: emailSubject.trim(),
          message: emailMessage
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setEmailSendResult({
          type: 'success',
          text: `✅ E-mail enviado com sucesso para ${data.sentCount} destinatário(s)${data.failedCount ? ` (${data.failedCount} falhou)` : ''}!`
        });
        if (typeof data.remainingDailyQuota === 'number') {
          setEmailQuota((prev) => ({ ...prev, enabled: true, remainingDailyQuota: data.remainingDailyQuota }));
        }
        fetchContacts(token);
      } else {
        setEmailSendResult({
          type: 'error',
          text: data.error || 'Erro ao enviar e-mail.',
          needsScriptUpdate: Boolean(data.needsScriptUpdate)
        });
      }
    } catch (err) {
      setEmailSendResult({ type: 'error', text: 'Erro de conexão: ' + err.message });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleAddManualContact = async (e) => {
    e.preventDefault();
    if (!newContactEmail.trim()) {
      alert('Informe o e-mail do contacto.');
      return;
    }
    try {
      const res = await fetch(apiUrl('/api/admin/contacts'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newContactName.trim() || 'Cliente',
          email: newContactEmail.trim(),
          phone: newContactPhone.trim(),
          marketingConsent: Boolean(newContactConsent)
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNewContactName('');
        setNewContactEmail('');
        setNewContactPhone('');
        setNewContactConsent(true);
        setIsAddingContact(false);
        fetchContacts(token);
      } else {
        alert(data.error || 'Erro ao adicionar contacto.');
      }
    } catch (err) {
      alert('Erro ao salvar contacto: ' + err.message);
    }
  };

  const handleToggleContactConsent = async (c) => {
    const nextAllowed = !(c.marketingConsent === true && !c.unsubscribed);
    try {
      const res = await fetch(apiUrl(`/api/admin/contacts/${encodeURIComponent(c.id)}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ marketingConsent: nextAllowed })
      });
      if (res.ok) fetchContacts(token);
    } catch (err) {
      alert('Erro ao atualizar permissão: ' + err.message);
    }
  };

  const handleDeleteContact = async (c) => {
    if (!confirm(`Remover o contacto ${c.email} da lista?`)) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/contacts/${encodeURIComponent(c.id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchContacts(token);
    } catch (err) {
      alert('Erro ao remover contacto: ' + err.message);
    }
  };

  const handleExportContactsCsv = () => {
    const headers = ['Nome', 'Email', 'Telemovel', 'Ultima_Encomenda', 'Status_RGPD', 'Data_Consentimento'];
    const rows = contacts.map((c) => {
      const status = c.unsubscribed ? 'Descadastrado' : c.marketingConsent ? 'Autorizado' : 'Somente Encomenda';
      return [
        `"${String(c.name || '').replace(/"/g, '""')}"`,
        `"${String(c.email || '').replace(/"/g, '""')}"`,
        `"${String(c.phone || '').replace(/"/g, '""')}"`,
        `"${String(c.lastOrderCode || '').replace(/"/g, '""')}"`,
        `"${status}"`,
        `"${String(c.marketingConsentAt || c.createdAt || '')}"`
      ].join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clientes-km-personalizados-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildWhatsAppTrackingUrl = (phone, name, code, tracking) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return null;
    const intl = digits.startsWith('351') || digits.length > 10 ? digits : `351${digits}`;
    const firstName = String(name || 'Cliente').split(' ')[0];
    const msg = tracking
      ? `Olá ${firstName}! A sua encomenda ${code || ''} da KM Personalizados já tem código de rastreio: ${tracking}. Pode acompanhar também em https://kmpersonalisados.art`
      : `Olá ${firstName}! Temos novidades sobre a sua encomenda ${code || ''} na KM Personalizados!`;
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
  };

  // Login action
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');

    try {
      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput
        })
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setCurrentAdminUser(data.username);
        localStorage.setItem('km_admin_token', data.token);
        fetchOrders(data.token);
        fetchReviews(data.token);
        fetchSettings();
        fetchStock(data.token);
        fetchAddons(data.token);
        fetchCloudStatus(data.token);
        fetchContacts(data.token);
      } else {
        const err = await res.json().catch(() => ({}));
        setLoginError(err.error || 'Utilizador ou palavra-passe incorretos.');
      }
    } catch {
      setLoginError('Erro de conexão ao autenticar.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('km_admin_token');
  };

  // Update order status
  const handleStatusChange = async (code, newStatus) => {
    try {
      const res = await fetch(apiUrl(`/api/admin/orders/${encodeURIComponent(code)}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      alert('Erro ao atualizar status: ' + err.message);
    }
  };

  // Delete completed order
  const handleDeleteOrder = async (code) => {
    if (!confirm(`Deseja realmente eliminar a encomenda ${code}? Esta ação não pode ser desfeita.`)) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/orders/${encodeURIComponent(code)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (err) {
      alert('Erro ao eliminar encomenda: ' + err.message);
    }
  };

  // Moderate review status
  const handleReviewStatus = async (id, status) => {
    try {
      const res = await fetch(apiUrl(`/api/admin/reviews/${id}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchReviews();
      }
    } catch (err) {
      alert('Erro ao moderar avaliação: ' + err.message);
    }
  };

  // Delete review
  const handleDeleteReview = async (id) => {
    if (!confirm('Deseja eliminar esta avaliação?')) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/reviews/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        // Also remove from local backup so it NEVER restores
        const updated = reviews.filter((r) => r.id !== id);
        localStorage.setItem('km_admin_reviews_backup', JSON.stringify(updated));
        setReviews(updated);
        alert('Avaliação eliminada com sucesso.');
      } else {
        alert('Erro ao eliminar avaliação.');
      }
    } catch (err) {
      alert('Erro ao eliminar avaliação: ' + err.message);
    }
  };

  // Save Store Settings & New Password
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMessage('');
    try {
      const res = await fetch(apiUrl('/api/admin/settings'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(settingsForm)
      });

      if (res.ok) {
        const resData = await res.json();
        setSettingsSavedMessage('Configurações e credenciais guardadas com sucesso!');
        if (resData.adminUser) setCurrentAdminUser(resData.adminUser);
        setSettingsForm((prev) => ({ ...prev, newPassword: '', newUsername: '' }));
        if (onSettingsUpdated) onSettingsUpdated();
        setTimeout(() => setSettingsSavedMessage(''), 4000);
      } else {
        alert('Erro ao guardar configurações.');
      }
    } catch (err) {
      alert('Erro de conexão ao guardar configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.toLowerCase();
    return (
      o.code?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.customerPhone?.includes(q) ||
      o.customerEmail?.toLowerCase().includes(q) ||
      o.trackingCode?.toLowerCase().includes(q)
    );
  });

  const subscribedContactsCount = contacts.filter(
    (c) => c.marketingConsent === true && c.unsubscribed !== true
  ).length;

  const filteredContacts = contacts.filter((c) => {
    const q = contactSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      c.name?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q) ||
      c.lastOrderCode?.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (contactFilter === 'subscribed') return c.marketingConsent === true && !c.unsubscribed;
    if (contactFilter === 'order_only') return !c.marketingConsent && !c.unsubscribed;
    if (contactFilter === 'unsubscribed') return c.unsubscribed === true;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-1 sm:p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-atelier-200 overflow-hidden my-auto max-h-[96vh] sm:max-h-[92vh] flex flex-col">
        
        {/* Header - Responsivo para Mobile */}
        <div className="px-3 sm:px-6 py-3 sm:py-4 bg-brand-dark text-atelier-50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-brand/50 border border-brand-light/30 flex items-center justify-center text-atelier-50 shrink-0">
              <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif font-bold text-sm sm:text-lg leading-tight truncate">
                Painel da Equipa • KM
              </h3>
              <p className="text-[10px] sm:text-xs text-atelier-300 truncate">
                Encomendas, Gabarito A4 300 DPI, CTT & Google
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {token && (
              <button
                onClick={handleLogout}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Sair do painel"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Desconectar</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-atelier-300 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
              title="Fechar painel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ================= LOGIN FORM (IF NOT AUTHENTICATED) ================= */}
        {!token ? (
          <div className="p-6 sm:p-12 max-w-md mx-auto w-full my-auto text-center space-y-5 overflow-y-auto">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-brand-cream border border-brand-light/40 flex items-center justify-center mx-auto text-brand shadow-xs">
              <Lock className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>

            <div>
              <h4 className="font-serif text-xl sm:text-2xl font-bold text-brand-dark">
                Acesso à Gestão do Ateliê
              </h4>
              <p className="text-xs text-atelier-500 mt-1">
                Área reservada à equipa da KM Personalizados.
              </p>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5 text-left">
              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Utilizador
                </label>
                <input
                  type="text"
                  required
                  placeholder="admin"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-atelier-700 mb-1">
                  Palavra-passe
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                />
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-atelier-50 font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                {loggingIn ? 'A verificar...' : 'Entrar no Painel'}
              </button>
            </form>
          </div>
        ) : (
          /* ================= AUTHENTICATED ADMIN DASHBOARD ================= */
          <div className="flex-1 flex flex-col overflow-hidden">
            
            {/* Admin Tabs Bar - Scroll Horizontal Touch no Mobile */}
            <div className="px-2 sm:px-6 py-2 bg-atelier-50 border-b border-atelier-200 flex items-center gap-1.5 sm:gap-3 text-xs font-bold text-atelier-600 overflow-x-auto scrollbar-none shrink-0">
              <button
                onClick={() => setActiveTab('orders')}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'orders'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>Encomendas ({orders.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('reviews')}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'reviews'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                <span>Depoimentos ({reviews.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'settings'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Configurações & SEO</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('stock');
                  fetchStock();
                }}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'stock'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <Boxes className="w-4 h-4 shrink-0" />
                <span>Estoque Sheets ({stockData?.summary?.totalItems || 34})</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('addons');
                  fetchAddons();
                  fetchStock();
                }}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'addons'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <Gift className="w-4 h-4 shrink-0" />
                <span>Embalagens & Extras ({addons.length})</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('contacts');
                  fetchContacts();
                }}
                className={`py-2 px-2.5 sm:px-3 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'contacts'
                    ? 'bg-brand text-atelier-50 shadow-xs'
                    : 'hover:bg-atelier-100 text-atelier-700'
                }`}
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Clientes & E-mails ({contacts.length})</span>
              </button>
            </div>

            {/* Cloud Persistence Status Strip */}
            <div
              className={`px-3 sm:px-6 py-1.5 border-b text-[11px] flex flex-wrap items-center justify-between gap-2 shrink-0 ${
                cloudStatus.enabled
                  ? 'bg-emerald-50/90 border-emerald-200/80 text-emerald-900'
                  : 'bg-amber-50/90 border-amber-200/80 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {cloudStatus.enabled ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong>Nuvem Google Drive Ativa:</strong> depoimentos, fotos e embalagens salvos permanentemente.
                    </span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      <strong>Atenção (Nuvem):</strong> atualize o <code>Código.gs</code> no Apps Script para que nada se perca quando o servidor reiniciar.
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleManualCloudSync}
                disabled={syncingCloud}
                className={`px-2.5 py-0.5 rounded-lg font-bold text-[10px] border transition-colors cursor-pointer flex items-center gap-1 ${
                  cloudStatus.enabled
                    ? 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-amber-600 border-amber-700 text-white hover:bg-amber-700'
                }`}
              >
                <RefreshCw className={`w-3 h-3 ${syncingCloud ? 'animate-spin' : ''}`} />
                <span>{syncingCloud ? 'A sincronizar...' : cloudStatus.enabled ? 'Sincronizar Nuvem' : 'Testar & Ativar Nuvem'}</span>
              </button>
            </div>

            {/* Tab 1: Orders Management & Easy 1-Click Print */}
            {activeTab === 'orders' && (
              <div className="p-3 sm:p-6 overflow-y-auto space-y-3 sm:space-y-4 flex-1">
                
                {/* Search & Refresh */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-atelier-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Procurar por código ou cliente..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>

                  <button
                    onClick={() => fetchOrders()}
                    className="px-3 py-2 text-xs font-semibold text-atelier-700 bg-atelier-100 hover:bg-atelier-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-brand" />
                    <span>Atualizar Encomendas</span>
                  </button>
                </div>

                {/* Orders List Table */}
                {loadingOrders ? (
                  <p className="text-center py-8 text-xs text-atelier-500">A carregar encomendas...</p>
                ) : filteredOrders.length === 0 ? (
                  <div className="text-center py-12 text-atelier-500 space-y-2">
                    <Package className="w-10 h-10 mx-auto text-atelier-400" />
                    <p className="text-sm font-semibold">Nenhuma encomenda registada ainda</p>
                  </div>
                ) : (
                  <div className="space-y-3 sm:space-y-4">
                    {filteredOrders.map((ord) => (
                      <div
                        key={ord.id || ord.code}
                        className="p-3.5 sm:p-5 bg-white rounded-2xl border border-atelier-200 shadow-xs space-y-3 sm:space-y-4 hover:border-brand/30 transition-all"
                      >
                        {/* Top: Code, Customer Name & Status */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-atelier-100">
                          <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
                            <span className="font-mono text-base font-extrabold text-brand">
                              {ord.code}
                            </span>
                            <span className="font-serif font-bold text-sm text-brand-dark">
                              {ord.customerName}
                            </span>
                            {ord.customerPhone && (
                              <span className="text-xs text-atelier-500">
                                ({ord.customerPhone})
                              </span>
                            )}
                            {ord.customerEmail && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-atelier-100 text-atelier-700 font-medium">
                                {ord.customerEmail}
                              </span>
                            )}
                            {ord.marketingConsent && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                                Aceita Promoções
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto pt-1 sm:pt-0">
                            <span className="text-xs font-bold text-brand-dark whitespace-nowrap">
                              Total: {ord.total?.toFixed(2).replace('.', ',')} €
                            </span>
                            <select
                              value={ord.status}
                              onChange={(e) => handleStatusChange(ord.code, e.target.value)}
                              className="text-xs font-semibold px-2 py-1 rounded-lg border border-atelier-300 bg-atelier-50 text-atelier-800 focus:outline-none focus:border-brand cursor-pointer"
                            >
                              <option value="Pendente">Pendente</option>
                              <option value="Em Produção">Em Produção</option>
                              <option value="Pronto">Pronto</option>
                              <option value="Enviado">Enviado</option>
                              <option value="Concluído">Concluído</option>
                              <option value="Cancelado">Cancelado</option>
                            </select>
                          </div>
                        </div>

                        {/* Order Details & Actions */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                          <div className="text-xs text-atelier-600 space-y-1.5">
                            <p>
                              <strong>Itens:</strong> {ord.quantity} unidades • {ord.kitName}
                            </p>
                            {Array.isArray(ord.selectedAddons) && ord.selectedAddons.length > 0 ? (
                              <div className="p-2.5 rounded-xl bg-rose-50/80 border border-rose-200/80 text-brand-dark space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-[11px] text-brand">
                                  <Gift className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    Embalagens & Itens Adicionais (+{Number(ord.packagingFee || ord.packaging?.price || 0).toFixed(2).replace('.', ',')} €):
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {ord.selectedAddons.map((addon, aIdx) => {
                                    const qty = Math.max(1, Number(addon.quantity) || 1);
                                    const lineTotal = (Number(addon.price) || 0) * qty;
                                    return (
                                      <span
                                        key={addon.id || aIdx}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-rose-200 text-[11px] font-semibold text-brand-dark"
                                      >
                                        <span className="font-extrabold text-brand">{qty}×</span>
                                        <span>{addon.name}</span>
                                        <span className="text-atelier-500 text-[10px]">
                                          (+{lineTotal.toFixed(2).replace('.', ',')} €)
                                        </span>
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : ord.packaging?.name ? (
                              <p className="text-brand font-semibold">
                                <strong>Embalagem / Extras:</strong> {ord.packaging.name} (+{Number(ord.packaging.price || 0).toFixed(2).replace('.', ',')} €)
                              </p>
                            ) : (
                              <p className="text-[11px] text-atelier-500">
                                <strong>Embalagem:</strong> Caixa Cor de Rosa Padrão (Grátis)
                              </p>
                            )}
                            <p className="break-words">
                              <strong>Morada:</strong> {ord.address ? `${ord.address.street}, ${ord.address.number || 'S/N'}${ord.address.complement ? ` (${ord.address.complement})` : ''} - ${ord.address.postalCode || ''} ${ord.address.concelho || ''}` : 'A combinar'}
                            </p>
                            <p>
                              <strong>Envio CTT:</strong> {ord.shippingType} ({ord.shippingFee?.toFixed(2).replace('.', ',')} €)
                            </p>
                            <p className="text-[11px] text-atelier-400">
                              Data: {new Date(ord.createdAt).toLocaleString('pt-PT')}
                            </p>
                          </div>

                          {/* Quick Actions: Direct Print & Delete */}
                          <div className="flex items-center gap-2 pt-2 sm:pt-0 shrink-0">
                            <button
                              onClick={() => setSelectedOrderForPrint(ord)}
                              className="flex-1 sm:flex-initial px-3.5 py-2.5 bg-brand hover:bg-brand-dark text-atelier-50 text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                              title="Visualizar, baixar ou imprimir gabarito A4 em 300 DPI com controle de brilho"
                            >
                              <Printer className="w-4 h-4 shrink-0" />
                              <span>Imprimir Folha A4 (300 DPI)</span>
                            </button>

                            <button
                              onClick={() => handleDeleteOrder(ord.code)}
                              className="p-2.5 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                              title="Eliminar encomenda"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Tracking Code & Direct Notification Strip */}
                        <div className="p-2.5 sm:p-3 rounded-xl bg-atelier-50/80 border border-atelier-200/80 flex flex-col lg:flex-row lg:items-center gap-2 text-xs">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Truck className="w-4 h-4 text-brand shrink-0" />
                            <input
                              type="text"
                              placeholder="Código de rastreio CTT / InPost (Ex: EA123456789PT)"
                              value={trackingInputs[ord.code] ?? ord.trackingCode ?? ''}
                              onChange={(e) =>
                                setTrackingInputs((prev) => ({
                                  ...prev,
                                  [ord.code]: e.target.value.toUpperCase()
                                }))
                              }
                              className="w-full px-3 py-1.5 text-xs font-mono uppercase rounded-lg border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={savingTrackingCode === ord.code}
                              onClick={() => handleSaveOrderTracking(ord, false)}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-atelier-300 hover:bg-atelier-100 text-atelier-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Guardar Rastreio</span>
                            </button>

                            {ord.customerEmail && (
                              <>
                                <button
                                  type="button"
                                  disabled={savingTrackingCode === ord.code}
                                  onClick={() => handleSaveOrderTracking(ord, true)}
                                  className="px-2.5 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                                  title="Guarda o código e dispara e-mail automático direto pelo painel"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>{savingTrackingCode === ord.code ? 'A enviar...' : 'Enviar Rastreio E-mail'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenEmailForCustomer({
                                      email: ord.customerEmail,
                                      name: ord.customerName,
                                      orderCode: ord.code,
                                      trackingCode: trackingInputs[ord.code] ?? ord.trackingCode ?? ''
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-atelier-100 hover:bg-atelier-200 text-brand-dark font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                                  title="Abrir compositor para escrever e-mail particular"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                  <span>Escrever E-mail</span>
                                </button>
                              </>
                            )}

                            {ord.customerPhone && (
                              <a
                                href={buildWhatsAppTrackingUrl(
                                  ord.customerPhone,
                                  ord.customerName,
                                  ord.code,
                                  trackingInputs[ord.code] ?? ord.trackingCode ?? ''
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] flex items-center gap-1"
                                title="Opcional: abre o WhatsApp com a mensagem já preenchida"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Photos Thumbnail Strip */}
                        {ord.items && ord.items.length > 0 && (
                          <div className="flex gap-2 overflow-x-auto pt-2 border-t border-atelier-50 scrollbar-thin">
                            {ord.items.map((it, idx) => (
                              <div
                                key={idx}
                                className="w-12 h-12 rounded-lg overflow-hidden border border-atelier-200 shrink-0 bg-atelier-50 relative group"
                              >
                                <img
                                  src={resolveAssetUrl(it.previewUrl || it.imageUrl)}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute bottom-0 right-0 bg-black/60 text-white text-[8px] px-1 font-bold">
                                  {idx + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Reviews Moderation & Manual Add */}
            {activeTab === 'reviews' && (
              <div className="p-3 sm:p-6 overflow-y-auto space-y-4 flex-1">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h4 className="font-serif font-bold text-sm sm:text-base text-brand-dark">
                      Moderação & Cadastro de Depoimentos
                    </h4>
                    <p className="text-[11px] text-atelier-500">
                      Adicione avaliações recebidas no Google ou aprove os envios feitos pelo site.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsAddingReview(!isAddingReview)}
                      className="px-3 py-1.5 text-xs text-white bg-brand hover:bg-brand-dark rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAddingReview ? 'Fechar Formulário' : '+ Adicionar Avaliação (Google / Manual)'}</span>
                    </button>
                    <button
                      onClick={() => fetchReviews()}
                      className="px-3 py-1.5 text-xs text-atelier-700 bg-atelier-100 hover:bg-atelier-200 rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Atualizar</span>
                    </button>
                  </div>
                </div>

                {/* Form to Add Manual Review (Google / Site) */}
                {isAddingReview && (
                  <form
                    onSubmit={handleCreateManualReview}
                    className="p-4 sm:p-5 bg-atelier-50/80 rounded-2xl border border-atelier-300 shadow-xs space-y-4 animate-in fade-in duration-200"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-atelier-200">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        <h5 className="font-serif font-bold text-xs sm:text-sm text-brand-dark">
                          Cadastrar Nova Avaliação (Google Meu Negócio / Cliente Real)
                        </h5>
                      </div>
                      <span className="text-[11px] text-emerald-700 bg-emerald-100/70 font-semibold px-2 py-0.5 rounded-full">
                        Publicação Imediata no Site
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Nome do Cliente *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Beatriz Lima"
                          value={newReviewName}
                          onChange={(e) => setNewReviewName(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Classificação (Estrelas) *
                        </label>
                        <div className="flex items-center gap-1 pt-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              onClick={() => setNewReviewRating(star)}
                              className="text-amber-500 hover:scale-110 transition-transform cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= newReviewRating ? 'fill-current' : 'text-atelier-300'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-xs font-bold text-brand-dark ml-2">
                            {newReviewRating}.0 / 5.0
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Origem / Selo
                        </label>
                        <select
                          value={newReviewOrigin}
                          onChange={(e) => setNewReviewOrigin(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        >
                          <option value="google">Avaliação no Google (Google Reviews)</option>
                          <option value="loja">Compra Verificada no Site</option>
                          <option value="instagram">Instagram (@km_personalisado)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-atelier-700 mb-1">
                        Depoimento / Comentário do Cliente *
                      </label>
                      <textarea
                        required
                        rows={3}
                        placeholder="Escreva ou cole aqui o comentário que o cliente deixou..."
                        value={newReviewComment}
                        onChange={(e) => setNewReviewComment(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-atelier-700">
                          Fotos Reais do Produto / Cliente (Até 3 fotos)
                        </label>
                        <span className="text-[10px] text-atelier-500 font-medium">
                          {newReviewPhotoFiles.length}/3 fotos
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        {newReviewPhotoFiles.length < 3 && (
                          <label className="px-3.5 py-2 rounded-xl bg-white border border-atelier-300 hover:bg-atelier-100 text-xs text-atelier-700 font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs">
                            <Upload className="w-3.5 h-3.5 text-brand" />
                            <span>{newReviewPhotoFiles.length === 0 ? 'Selecionar Fotos (Máx. 3)' : '+ Adicionar Mais Foto'}</span>
                            <input
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files) {
                                  const incoming = Array.from(e.target.files);
                                  const remaining = 3 - newReviewPhotoFiles.length;
                                  const toAdd = incoming.slice(0, remaining);
                                  if (toAdd.length === 0) return;

                                  const updatedFiles = [...newReviewPhotoFiles, ...toAdd];
                                  setNewReviewPhotoFiles(updatedFiles);

                                  toAdd.forEach((file) => {
                                    const reader = new FileReader();
                                    reader.onload = (ev) => {
                                      setNewReviewPhotoPreviews((prev) => [...prev, ev.target.result]);
                                    };
                                    reader.readAsDataURL(file);
                                  });
                                }
                              }}
                            />
                          </label>
                        )}

                        {newReviewPhotoPreviews.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {newReviewPhotoPreviews.map((preview, idx) => (
                              <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-atelier-300 bg-atelier-50 shadow-2xs group">
                                <img
                                  src={preview}
                                  alt={`Foto ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewReviewPhotoFiles((prev) => prev.filter((_, i) => i !== idx));
                                    setNewReviewPhotoPreviews((prev) => prev.filter((_, i) => i !== idx));
                                  }}
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center text-[10px] transition-colors cursor-pointer"
                                  title="Remover esta foto"
                                >
                                  ✕
                                </button>
                                <span className="absolute bottom-1 left-1 px-1 rounded bg-black/60 text-[9px] text-white font-mono">
                                  {idx + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-atelier-200">
                      <button
                        type="button"
                        onClick={() => setIsAddingReview(false)}
                        className="px-4 py-2 text-xs font-semibold text-atelier-600 hover:bg-atelier-200/50 rounded-xl cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={submittingManualReview}
                        className="px-5 py-2 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{submittingManualReview ? 'A publicar...' : 'Publicar Avaliação no Site'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {loadingReviews ? (
                  <p className="text-center py-8 text-xs text-atelier-500">A carregar avaliações...</p>
                ) : reviews.length === 0 ? (
                  <p className="text-center py-8 text-xs text-atelier-500">Nenhuma avaliação registada.</p>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3.5 sm:p-4 bg-white rounded-2xl border border-atelier-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-brand-dark">{rev.name}</span>
                            <span className="text-amber-500 font-bold">★ {rev.rating}/5</span>
                            {rev.origin === 'google' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60 flex items-center gap-1">
                                <svg className="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24">
                                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                </svg>
                                <span>Google</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-atelier-100 text-atelier-700">
                                Site
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                rev.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {rev.status === 'approved' ? 'Aprovado' : 'Pendente'}
                            </span>
                          </div>
                          <p className="text-atelier-700 italic">"{rev.comment}"</p>
                          {(() => {
                            const pList = (rev.photos && rev.photos.length) ? rev.photos : (rev.photoUrl ? [rev.photoUrl] : []);
                            if (!pList.length) return null;
                            return (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                                {pList.map((rawP, idx) => {
                                  const p = resolveAssetUrl(rawP);
                                  return (
                                  <a
                                    key={idx}
                                    href={p && p.startsWith('data:') ? undefined : p}
                                    target={p && p.startsWith('data:') ? undefined : '_blank'}
                                    rel="noreferrer"
                                    className="w-10 h-10 rounded-lg overflow-hidden border border-atelier-200 hover:border-brand shrink-0 block group relative shadow-2xs bg-atelier-100"
                                    title="Foto do depoimento"
                                  >
                                    <img
                                      src={p}
                                      alt={`Foto ${idx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        const badge = e.currentTarget.parentElement.querySelector('.broken-flag');
                                        if (badge) badge.classList.remove('hidden');
                                      }}
                                    />
                                    <span className="broken-flag hidden absolute inset-0 flex items-center justify-center bg-amber-100 text-amber-800 text-[8px] font-bold text-center leading-tight p-0.5">
                                      Reenviar
                                    </span>
                                  </a>
                                  );
                                })}
                                <span className="text-[10px] text-atelier-400 font-medium">({pList.length} {pList.length === 1 ? 'foto' : 'fotos'})</span>
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                          {rev.status !== 'approved' && (
                            <button
                              onClick={() => handleReviewStatus(rev.id, 'approved')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Aprovar</span>
                            </button>
                          )}
                          {rev.status === 'approved' && (
                            <button
                              onClick={() => handleReviewStatus(rev.id, 'pending')}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                            >
                              Tornar Pendente
                            </button>
                          )}
                          <button
                            onClick={() => handleStartEditReview(rev)}
                            className="px-2.5 py-1.5 bg-atelier-100 hover:bg-atelier-200 text-atelier-800 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                            title="Editar depoimento e gerenciar fotos"
                          >
                            <Pencil className="w-3.5 h-3.5 text-brand" />
                            <span>Editar</span>
                          </button>
                          <button
                            onClick={() => handleDeleteReview(rev.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Modal de Edição de Depoimento & Gerenciador de Fotos */}
                {editingReview && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-atelier-200 overflow-hidden my-6 animate-in zoom-in-95 duration-150">
                      <div className="px-5 py-4 bg-atelier-50 border-b border-atelier-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Pencil className="w-4 h-4 text-brand" />
                          <h4 className="font-serif font-bold text-base text-brand-dark">Editar Depoimento</h4>
                        </div>
                        <button
                          onClick={() => setEditingReview(null)}
                          className="text-atelier-400 hover:text-atelier-700 text-sm p-1 rounded-full cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <form onSubmit={handleSaveEditReview} className="p-5 space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">Nome do Cliente *</label>
                            <input
                              type="text"
                              required
                              value={editReviewName}
                              onChange={(e) => setEditReviewName(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">Classificação (Estrelas)</label>
                            <select
                              value={editReviewRating}
                              onChange={(e) => setEditReviewRating(Number(e.target.value))}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand font-bold text-amber-600"
                            >
                              <option value={5}>⭐⭐⭐⭐⭐ (5/5 Estrelas)</option>
                              <option value={4}>⭐⭐⭐⭐ (4/5 Estrelas)</option>
                              <option value={3}>⭐⭐⭐ (3/5 Estrelas)</option>
                              <option value={2}>⭐⭐ (2/5 Estrelas)</option>
                              <option value={1}>⭐ (1/5 Estrela)</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-atelier-700 mb-1">Origem / Selo</label>
                          <select
                            value={editReviewOrigin}
                            onChange={(e) => setEditReviewOrigin(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                          >
                            <option value="google">Avaliação no Google (Google Reviews)</option>
                            <option value="loja">Compra Verificada no Site</option>
                            <option value="instagram">Instagram (@km_personalisado)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-atelier-700 mb-1">Comentário do Cliente *</label>
                          <textarea
                            rows={3}
                            required
                            value={editReviewComment}
                            onChange={(e) => setEditReviewComment(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                          />
                        </div>

                        {/* Gerenciar Fotos (Colocar e Apagar Foto) */}
                        <div className="space-y-2 pt-2 border-t border-atelier-100">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-semibold text-brand-dark">
                              Fotos do Depoimento ({editReviewExistingPhotos.length + editReviewNewPhotoFiles.length}/3)
                            </label>
                            <span className="text-[10.5px] text-atelier-500">
                              Apague ou adicione fotos diretamente aqui
                            </span>
                          </div>

                          {/* Fotos Atuais com botão Apagar Foto */}
                          {editReviewExistingPhotos.length > 0 && (
                            <div>
                              <span className="text-[10px] text-atelier-400 block mb-1">Fotos atuais salvas no site:</span>
                              <div className="flex flex-wrap gap-2">
                                {editReviewExistingPhotos.map((photoUrl, idx) => (
                                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-atelier-200 bg-atelier-50 group shadow-2xs">
                                    <img src={resolveAssetUrl(photoUrl)} alt={`Foto salva ${idx + 1}`} className="w-full h-full object-cover" />
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveExistingReviewPhoto(idx)}
                                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] shadow-md transition-transform hover:scale-110 cursor-pointer"
                                      title="Apagar esta foto do depoimento"
                                    >
                                      ✕
                                    </button>
                                    <span className="absolute bottom-1 left-1 px-1 rounded bg-black/60 text-[9px] text-white font-mono">
                                      {idx + 1}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Novas Fotos Selecionadas para Subir */}
                          {editReviewNewPhotoPreviews.length > 0 && (
                            <div>
                              <span className="text-[10px] text-emerald-700 font-bold block mb-1">Novas fotos a carregar:</span>
                              <div className="flex flex-wrap gap-2">
                                {editReviewNewPhotoPreviews.map((preview, idx) => (
                                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-emerald-300 bg-emerald-50 shadow-2xs">
                                    <img src={preview} alt={`Nova foto ${idx + 1}`} className="w-full h-full object-cover" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditReviewNewPhotoFiles((prev) => prev.filter((_, i) => i !== idx));
                                        setEditReviewNewPhotoPreviews((prev) => prev.filter((_, i) => i !== idx));
                                      }}
                                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] shadow-md transition-transform hover:scale-110 cursor-pointer"
                                      title="Remover nova foto"
                                    >
                                      ✕
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Botão de Subir Mais Foto (se < 3) */}
                          {(editReviewExistingPhotos.length + editReviewNewPhotoFiles.length) < 3 && (
                            <label className="mt-1 px-3.5 py-2 rounded-xl bg-atelier-50 hover:bg-atelier-100 border border-dashed border-atelier-300 text-xs text-brand font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-2xs">
                              <Upload className="w-3.5 h-3.5" />
                              <span>+ Adicionar Foto do Computador</span>
                              <input
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files) {
                                    const incoming = Array.from(e.target.files);
                                    const maxCanAdd = 3 - (editReviewExistingPhotos.length + editReviewNewPhotoFiles.length);
                                    const toAdd = incoming.slice(0, maxCanAdd);
                                    if (!toAdd.length) return;

                                    setEditReviewNewPhotoFiles((prev) => [...prev, ...toAdd]);
                                    toAdd.forEach((f) => {
                                      const reader = new FileReader();
                                      reader.onload = (ev) => {
                                        setEditReviewNewPhotoPreviews((prev) => [...prev, ev.target.result]);
                                      };
                                      reader.readAsDataURL(f);
                                    });
                                  }
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-atelier-200">
                          <button
                            type="button"
                            onClick={() => setEditingReview(null)}
                            className="px-4 py-2 rounded-xl text-xs font-semibold text-atelier-600 hover:bg-atelier-100 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={submittingEditReview}
                            className="px-5 py-2 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{submittingEditReview ? 'A guardar...' : 'Salvar Alterações'}</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Store Settings, Security, Password & Google Analytics */}
            {activeTab === 'settings' && (
              <form onSubmit={handleSaveSettings} className="p-3 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6 flex-1 text-xs">
                
                {settingsSavedMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-bold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>{settingsSavedMessage}</span>
                  </div>
                )}

                {/* Exclusive Admin Security Box */}
                <div className="p-4 rounded-2xl bg-brand-cream/80 border-2 border-brand/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <Key className="w-4 h-4 text-brand" />
                    <h4 className="font-serif font-bold text-sm text-brand-dark">
                      Segurança de Acesso (Seu Utilizador e Palavra-passe)
                    </h4>
                  </div>
                  <p className="text-[11px] text-atelier-600">
                    Aqui pode alterar os seus dados para que <strong>somente você</strong> tenha acesso ao painel de administração:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block font-bold text-atelier-700 mb-1">
                        Novo Nome de Utilizador (Atual: {currentAdminUser})
                      </label>
                      <input
                        type="text"
                        placeholder="Deixe em branco para manter"
                        value={settingsForm.newUsername}
                        onChange={(e) => setSettingsForm({ ...settingsForm, newUsername: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-atelier-700 mb-1">
                        Nova Palavra-passe Pessoal
                      </label>
                      <input
                        type="password"
                        placeholder="Mínimo de 6 caracteres"
                        value={settingsForm.newPassword}
                        onChange={(e) => setSettingsForm({ ...settingsForm, newPassword: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>
                </div>

                {/* Google Analytics & Tag Manager (Rastreio) */}
                <div className="bg-amber-50/80 rounded-2xl p-4 border border-amber-200/80 space-y-2">
                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-amber-700" />
                    <label className="block font-bold text-brand-dark text-xs sm:text-sm">
                      Google Analytics / Tag Manager (ID)
                    </label>
                  </div>
                  <p className="text-atelier-600 text-[11px] leading-relaxed">
                    Código de acompanhamento oficial para monitorizar visitas e clientes (ex: <code>GTM-NLJPFJV8</code> ou <code>G-XXXXXXXXXX</code>):
                  </p>
                  <input
                    type="text"
                    placeholder="GTM-NLJPFJV8"
                    value={settingsForm.googleAnalyticsId}
                    onChange={(e) => setSettingsForm({ ...settingsForm, googleAnalyticsId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-white focus:outline-none focus:border-brand font-mono font-bold text-xs"
                  />
                </div>

                {/* Google Sheets CSV Link for CTT Shipping */}
                <div className="bg-atelier-50 rounded-2xl p-4 border border-atelier-200 space-y-2">
                  <label className="block font-bold text-brand-dark text-xs sm:text-sm">
                    Link CSV da Planilha de Custos & Fretes (Google Sheets)
                  </label>
                  <p className="text-atelier-500 text-[11px]">
                    Planilha conectada com valores de fretes CTT e custos:
                  </p>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv"
                    value={settingsForm.googleSheetsCsvUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, googleSheetsCsvUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-atelier-300 focus:outline-none focus:border-brand font-mono"
                  />
                </div>

                {/* Google Apps Script Webhook URL for Automatic Stock Deduction */}
                <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block font-bold text-emerald-900 text-xs sm:text-sm">
                      Webhook Google Apps Script (Baixa Automática no Estoque)
                    </label>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Ativo na Coluna F (Saídas)
                    </span>
                  </div>
                  <p className="text-emerald-700 text-[11px]">
                    URL gerado pela sua aplicação web no Google Sheets para atualizar vendas em tempo real:
                  </p>
                  <input
                    type="url"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={settingsForm.stockWebhookUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, stockWebhookUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white focus:outline-none focus:border-emerald-600 font-mono text-xs"
                  />
                </div>

                {/* WhatsApp & Email & Production Days */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div>
                    <label className="block font-bold text-atelier-700 mb-1">
                      WhatsApp Oficial (+351...)
                    </label>
                    <input
                      type="text"
                      placeholder="351965639401"
                      value={settingsForm.whatsapp}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-atelier-700 mb-1">
                      Email Oficial de Contacto
                    </label>
                    <input
                      type="email"
                      placeholder="kmpersonalisados@gmail.com"
                      value={settingsForm.email}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-atelier-700 mb-1">
                      Dias Úteis de Confecção
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={settingsForm.productionDays}
                      onChange={(e) => setSettingsForm({ ...settingsForm, productionDays: parseInt(e.target.value, 10) || 2 })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                {/* Redes Sociais */}
                <div className="bg-atelier-50 rounded-2xl p-4 border border-atelier-200 space-y-3">
                  <h5 className="font-bold text-brand-dark text-xs uppercase tracking-wider">
                    Redes Sociais Oficiais
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-atelier-700 text-xs mb-1">
                        Instagram
                      </label>
                      <input
                        type="url"
                        placeholder="https://www.instagram.com/..."
                        value={settingsForm.instagram}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagram: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-atelier-700 text-xs mb-1">
                        TikTok
                      </label>
                      <input
                        type="url"
                        placeholder="https://www.tiktok.com/..."
                        value={settingsForm.tiktok}
                        onChange={(e) => setSettingsForm({ ...settingsForm, tiktok: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-atelier-700 text-xs mb-1">
                        Facebook
                      </label>
                      <input
                        type="url"
                        placeholder="https://www.facebook.com/..."
                        value={settingsForm.facebook}
                        onChange={(e) => setSettingsForm({ ...settingsForm, facebook: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full sm:w-auto px-6 py-3 bg-brand hover:bg-brand-dark text-atelier-50 font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingSettings ? 'A guardar...' : 'Guardar Todas as Alterações'}</span>
                  </button>
                </div>

              </form>
            )}

            {/* Tab 4: Stock Integration (Google Sheets) */}
            {activeTab === 'stock' && (
              <div className="p-3 sm:p-6 overflow-y-auto space-y-4 flex-1">
                
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-serif font-bold text-sm sm:text-base text-brand-dark">
                        Controle de Estoque • Google Sheets
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        Sincronização Ativa
                      </span>
                    </div>
                    <p className="text-[11px] text-atelier-500">
                      Aba Estoque conectada em tempo real com a sua planilha oficial.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fetchStock()}
                      disabled={loadingStock}
                      className="px-3 py-1.5 text-xs text-brand-dark bg-atelier-100 hover:bg-atelier-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer font-semibold"
                      title="Recarregar dados do Sheets"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingStock ? 'animate-spin' : ''}`} />
                      <span>{loadingStock ? 'A sincronizar...' : 'Atualizar Estoque'}</span>
                    </button>

                    <a
                      href="https://docs.google.com/spreadsheets/d/1e4iCyvMsLaz2zGzrW0mqcosvbHDLmhwdpnbuXzeoSxo/edit#gid=0"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 text-xs text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer font-bold shadow-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Abrir no Google Sheets</span>
                    </a>
                  </div>
                </div>

                {/* Privacy & Confidentiality Guarantee Banner */}
                <div className="p-3.5 bg-brand-cream/60 border border-brand-light/40 rounded-2xl flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-brand shrink-0 mt-0.5" />
                  <div className="text-xs text-atelier-700 space-y-0.5">
                    <p className="font-bold text-brand-dark">
                      Privacidade Absoluta Garantida (100% Invisível para Clientes)
                    </p>
                    <p className="text-[11px] leading-relaxed text-atelier-600">
                      Estes dados de insumos, equipamentos, custos de fornecedores e quantidades em armazém são estritamente confidenciais. 
                      Os visitantes e clientes da loja nunca verão esta tela nem os custos da sua planilha — para eles, o site exibe apenas a vitrine limpa dos bótons para encomendar.
                    </p>
                  </div>
                </div>

                {/* Summary KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                  <div className="p-3.5 bg-white rounded-2xl border border-atelier-200 shadow-xs">
                    <span className="text-[10px] text-atelier-500 font-bold uppercase tracking-wider block">
                      Total de Itens
                    </span>
                    <span className="text-xl sm:text-2xl font-serif font-bold text-brand-dark block mt-0.5">
                      {stockData?.summary?.totalItems || '34'}
                    </span>
                    <span className="text-[10px] text-atelier-400">Na aba Estoque</span>
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-atelier-200 shadow-xs">
                    <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider block">
                      Disponíveis no Site
                    </span>
                    <span className="text-xl sm:text-2xl font-serif font-bold text-emerald-700 block mt-0.5">
                      {stockData?.summary?.availableItems || '33'}
                    </span>
                    <span className="text-[10px] text-emerald-600">Ativos para uso</span>
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-atelier-200 shadow-xs">
                    <span className="text-[10px] text-amber-700 font-bold uppercase tracking-wider block">
                      Estoque Baixo / Esgotado
                    </span>
                    <span className="text-xl sm:text-2xl font-serif font-bold text-amber-600 block mt-0.5">
                      {stockData?.summary?.lowOrOutOfStockItems || '13'}
                    </span>
                    <span className="text-[10px] text-amber-700">Atenção para reposição</span>
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl border border-atelier-200 shadow-xs">
                    <span className="text-[10px] text-brand font-bold uppercase tracking-wider block">
                      Valor Total em Estoque
                    </span>
                    <span className="text-xl sm:text-2xl font-serif font-bold text-brand-dark block mt-0.5">
                      {stockData?.summary?.totalStockValue || '€497,55'}
                    </span>
                    <span className="text-[10px] text-atelier-400">Patrimônio em material</span>
                  </div>
                </div>

                {/* Filters & Search */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-3.5 h-3.5 text-atelier-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Pesquisar item (ex: papel, ímã, laminador)..."
                      value={stockSearch}
                      onChange={(e) => setStockSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                    />
                  </div>

                  {/* Category Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0 text-xs">
                    {['Todos', 'Equipamento', 'Insumos', 'Papelaria', 'Embalagem'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setStockCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shrink-0 ${
                          stockCategoryFilter === cat
                            ? 'bg-brand text-white shadow-xs'
                            : 'bg-atelier-100 hover:bg-atelier-200 text-atelier-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Items List */}
                {loadingStock && !stockData ? (
                  <p className="text-center py-10 text-xs text-atelier-500">A carregar dados da planilha Google Sheets...</p>
                ) : (
                  <div className="space-y-2.5">
                    {(() => {
                      const items = (stockData?.items || []).filter((it) => {
                        const matchQuery = !stockSearch || it.name.toLowerCase().includes(stockSearch.toLowerCase()) || it.category.toLowerCase().includes(stockSearch.toLowerCase());
                        const matchCat = stockCategoryFilter === 'Todos' || it.category.toLowerCase().includes(stockCategoryFilter.toLowerCase());
                        return matchQuery && matchCat;
                      });

                      if (items.length === 0) {
                        return (
                          <div className="text-center py-10 bg-white rounded-2xl border border-atelier-200 text-xs text-atelier-500">
                            Nenhum item encontrado com os filtros aplicados.
                          </div>
                        );
                      }

                      return items.map((it) => {
                        const isLow = it.status?.toLowerCase().includes('baixo');
                        const isOut = it.status?.toLowerCase().includes('esgotado');
                        const isGood = !isLow && !isOut;

                        return (
                          <div
                            key={it.id}
                            className="p-3 sm:p-4 bg-white rounded-2xl border border-atelier-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:border-brand/40 transition-all"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-xs sm:text-sm text-brand-dark truncate">
                                  {it.name}
                                </span>
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-atelier-100 text-atelier-600">
                                  {it.category}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-atelier-500">
                                <span>Inicial: <strong>{it.initialStock}</strong></span>
                                <span>Saídas: <strong>{it.outputs}</strong></span>
                                <span>Custo: <strong>{it.unitValue}</strong></span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-atelier-100">
                              <div className="text-right">
                                <span className="text-[10px] text-atelier-400 block font-medium">Estoque Atual</span>
                                <span className="text-sm sm:text-base font-bold text-brand-dark">
                                  {it.currentStock} un.
                                </span>
                              </div>

                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                                  isGood
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : isLow
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {it.status}
                              </span>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}

              </div>
            )}

            {/* Tab 5: Addons / Embalagens & Extras Management */}
            {activeTab === 'addons' && (
              <div className="p-3 sm:p-6 overflow-y-auto space-y-4 flex-1">
                
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div>
                    <h4 className="font-serif font-bold text-sm sm:text-base text-brand-dark flex items-center gap-2">
                      <Gift className="w-4 h-4 text-brand" />
                      <span>Embalagens & Produtos Adicionais (Extras)</span>
                    </h4>
                    <p className="text-[11px] text-atelier-500">
                      Cadastre sacolas, caixas de presente e mimos para o cliente escolher na sacola com valor adicional.
                    </p>
                  </div>

                  <button
                    onClick={() => setIsAddingAddon(!isAddingAddon)}
                    className="px-3.5 py-2 bg-brand hover:bg-brand-dark text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAddingAddon ? 'Fechar Formulário' : '+ Nova Embalagem / Adicional'}</span>
                  </button>
                </div>

                {/* Form to Add New Addon / Packaging */}
                {isAddingAddon && (
                  <form
                    onSubmit={handleAddAddon}
                    className="p-4 bg-atelier-50/80 rounded-2xl border border-atelier-200 space-y-3 animate-in fade-in duration-200"
                  >
                    <div className="flex items-center justify-between border-b border-atelier-200/80 pb-2">
                      <span className="font-bold text-xs text-brand-dark flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-brand" />
                        Cadastrar Nova Embalagem ou Produto Adicional
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddingAddon(false)}
                        className="text-atelier-400 hover:text-atelier-600 text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Nome do Produto / Embalagem *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Caixa de Presente com Palha Rosa"
                          value={newAddonName}
                          onChange={(e) => setNewAddonName(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Categoria no Site *
                        </label>
                        <select
                          value={newAddonCategory}
                          onChange={(e) => setNewAddonCategory(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand font-semibold text-brand-dark"
                        >
                          {ADDON_CATEGORIES.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Valor Adicional (€) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          placeholder="Ex: 2.50"
                          value={newAddonPrice}
                          onChange={(e) => setNewAddonPrice(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Qtd. em Estoque
                        </label>
                        <input
                          type="number"
                          step="1"
                          min="0"
                          placeholder="Ex: 50 (vazio = ilimitado)"
                          value={newAddonStock}
                          onChange={(e) => setNewAddonStock(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        />
                        <p className="text-[10px] text-atelier-500 mt-0.5 leading-tight">
                          &gt;10: "Em estoque" • ≤10: "Disponível: X" • 0: oculto
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Vincular Linha da Planilha (Estoque Sheets)
                        </label>
                        <SheetItemPicker
                          value={newAddonSheetItem}
                          onChange={setNewAddonSheetItem}
                          stockItems={stockData?.items}
                        />
                        <p className="text-[10px] text-atelier-500 mt-1">
                          Toda vez que o cliente pedir este item, o sistema dará baixa automática de 1 unidade na sua planilha.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-atelier-700 mb-1">
                          Descrição Rápida (Aparece no carrinho)
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Caixa rígida de presente com palha decorativa e laço"
                          value={newAddonDesc}
                          onChange={(e) => setNewAddonDesc(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-atelier-700 mb-1">
                        Foto da Embalagem / Produto
                      </label>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                        <label className="px-3.5 py-2 rounded-xl bg-white border border-atelier-300 hover:bg-atelier-100 text-xs text-atelier-700 font-semibold flex items-center gap-2 cursor-pointer shadow-xs">
                          <Upload className="w-3.5 h-3.5 text-brand" />
                          <span>Carregar Foto do Computador</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                setNewAddonImageFile(file);
                                const reader = new FileReader();
                                reader.onload = (ev) => setNewAddonImagePreview(ev.target.result);
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>

                        {newAddonImagePreview && (
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-atelier-300">
                              <img
                                src={newAddonImagePreview}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setNewAddonImageFile(null);
                                setNewAddonImagePreview(null);
                              }}
                              className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                            >
                              Remover foto
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-atelier-200">
                      <button
                        type="button"
                        onClick={() => setIsAddingAddon(false)}
                        className="px-4 py-2 text-xs font-semibold text-atelier-600 hover:bg-atelier-200/50 rounded-xl cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={submittingAddon}
                        className="px-5 py-2 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{submittingAddon ? 'A guardar...' : 'Guardar Embalagem / Adicional'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* List of Registered Addons */}
                <div className="space-y-3">
                  {loadingAddons ? (
                    <div className="p-8 text-center text-xs text-atelier-500">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand" />
                      A carregar produtos adicionais...
                    </div>
                  ) : addons.length === 0 ? (
                    <div className="p-8 text-center text-xs text-atelier-500 bg-atelier-50 rounded-2xl border border-atelier-200">
                      <Gift className="w-8 h-8 text-atelier-300 mx-auto mb-2" />
                      Nenhuma embalagem ou adicional cadastrado ainda. Clique no botão acima para adicionar a primeira opção!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {addons.map((addon) => (
                        <div
                          key={addon.id}
                          className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                            addon.active !== false
                              ? 'bg-white border-atelier-200 shadow-xs'
                              : 'bg-atelier-100/60 border-atelier-300 opacity-60'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {addon.imageUrl ? (
                              <img
                                src={resolveAssetUrl(addon.imageUrl)}
                                alt={addon.name}
                                className="w-16 h-16 rounded-xl object-cover border border-atelier-200 shrink-0 shadow-2xs"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-xl bg-brand-cream text-brand flex items-center justify-center shrink-0 border border-brand/10">
                                <Gift className="w-7 h-7" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <h5 className="font-bold text-xs text-brand-dark truncate">{addon.name}</h5>
                                <span className="font-bold text-xs text-brand bg-brand-cream/60 px-2 py-0.5 rounded-md shrink-0">
                                  +{Number(addon.price).toFixed(2).replace('.', ',')} €
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80">
                                  {getAddonCategoryLabel(addon.category)}
                                </span>

                                {typeof addon.stockQuantity === 'number' ? (
                                  addon.stockQuantity <= 0 ? (
                                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                                      Esgotado (0) • Oculto no site
                                    </span>
                                  ) : addon.stockQuantity <= 10 ? (
                                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      Estoque: {addon.stockQuantity} un. (mostra qtd.)
                                    </span>
                                  ) : (
                                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Estoque: {addon.stockQuantity} un. ("Em estoque")
                                    </span>
                                  )
                                ) : (
                                  <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-atelier-100 text-atelier-600 border border-atelier-200">
                                    Estoque ilimitado
                                  </span>
                                )}
                              </div>

                              {addon.description && (
                                <p className="text-[11px] text-atelier-600 line-clamp-2 mt-0.5 leading-snug">
                                  {addon.description}
                                </p>
                              )}

                              {addon.sheetItemName ? (
                                <div className="mt-1.5 flex items-center gap-1 text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 w-fit">
                                  <Boxes className="w-3 h-3 text-emerald-600 shrink-0" />
                                  <span>Vinculado ao Sheets: <strong>{addon.sheetItemName}</strong></span>
                                </div>
                              ) : (
                                <div className="mt-1.5 text-[10px] text-atelier-400">
                                  Sem baixa automática vinculada
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Quick Manual Stock Controls (WhatsApp / Direct Sales) */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-atelier-100 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              {typeof addon.stockQuantity === 'number' ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={adjustingAddonStockId === addon.id || addon.stockQuantity <= 0}
                                    onClick={() => handleQuickAdjustAddonStock(addon, -1)}
                                    className="px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 disabled:opacity-40 text-rose-700 font-bold transition-colors cursor-pointer"
                                    title="Dar baixa manual de 1 unidade (venda direta no WhatsApp / presencial)"
                                  >
                                    −1 Baixa
                                  </button>
                                  <span className="px-2 py-1 rounded-lg bg-atelier-50 border border-atelier-200 font-mono font-extrabold text-brand-dark min-w-[34px] text-center">
                                    {addon.stockQuantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={adjustingAddonStockId === addon.id}
                                    onClick={() => handleQuickAdjustAddonStock(addon, 1)}
                                    className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-40 text-emerald-700 font-bold transition-colors cursor-pointer"
                                    title="Adicionar 1 unidade ao estoque"
                                  >
                                    +1
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleStartEditAddon(addon)}
                                  className="px-2.5 py-1 rounded-lg bg-atelier-50 border border-atelier-200 hover:bg-atelier-100 text-atelier-600 font-semibold cursor-pointer"
                                >
                                  + Definir Estoque
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleAddon(addon.id, addon.active !== false)}
                                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                                  addon.active !== false
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-atelier-200 text-atelier-600 hover:bg-atelier-300'
                                }`}
                              >
                                {addon.active !== false ? '● Ativo' : '○ Pausado'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStartEditAddon(addon)}
                                className="px-2.5 py-1 bg-atelier-100 hover:bg-atelier-200 text-atelier-800 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1"
                                title="Editar produto / embalagem e foto"
                              >
                                <Pencil className="w-3 h-3 text-brand" />
                                <span>Editar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteAddon(addon.id)}
                                className="p-1.5 text-atelier-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Excluir embalagem"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal to Edit Addon / Packaging & Manage Photo */}
                {editingAddon && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
                    <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-atelier-200 overflow-hidden my-6 animate-in zoom-in-95 duration-150">
                      <div className="px-5 py-4 bg-atelier-50 border-b border-atelier-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Pencil className="w-4 h-4 text-brand" />
                          <h4 className="font-serif font-bold text-base text-brand-dark">
                            Editar Embalagem / Adicional
                          </h4>
                        </div>
                        <button
                          onClick={() => setEditingAddon(null)}
                          className="text-atelier-400 hover:text-atelier-700 text-sm p-1 rounded-full cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      <form onSubmit={handleSaveEditAddon} className="p-5 space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Nome do Produto / Embalagem *
                            </label>
                            <input
                              type="text"
                              required
                              value={editAddonName}
                              onChange={(e) => setEditAddonName(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Categoria no Site *
                            </label>
                            <select
                              value={editAddonCategory}
                              onChange={(e) => setEditAddonCategory(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand font-semibold text-brand-dark"
                            >
                              {ADDON_CATEGORIES.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Valor Adicional (€) *
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              required
                              value={editAddonPrice}
                              onChange={(e) => setEditAddonPrice(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Quantidade em Estoque
                            </label>
                            <input
                              type="number"
                              step="1"
                              min="0"
                              placeholder="Vazio = ilimitado"
                              value={editAddonStock}
                              onChange={(e) => setEditAddonStock(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                            <p className="text-[10px] text-atelier-500 mt-0.5">
                              &gt;10: "Em estoque" • ≤10: "Disponível: X un." • 0: sai do site
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Vincular Linha do Sheets (Estoque)
                            </label>
                            <SheetItemPicker
                              value={editAddonSheetItem}
                              onChange={setEditAddonSheetItem}
                              stockItems={stockData?.items}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-atelier-700 mb-1">
                              Descrição Rápida
                            </label>
                            <input
                              type="text"
                              value={editAddonDesc}
                              onChange={(e) => setEditAddonDesc(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                            />
                          </div>
                        </div>

                        {/* Gerenciar Foto da Embalagem (Colocar e Apagar Foto) */}
                        <div className="space-y-2 pt-2 border-t border-atelier-100">
                          <label className="block text-xs font-semibold text-brand-dark">
                            Foto da Embalagem / Produto
                          </label>

                          {/* Foto atual salva */}
                          {editingAddon.imageUrl && !editAddonRemoveImage && !editAddonImagePreview && (
                            <div className="flex items-center gap-3 p-2.5 bg-atelier-50 rounded-xl border border-atelier-200">
                              <img
                                src={resolveAssetUrl(editingAddon.imageUrl)}
                                alt="Foto Atual"
                                className="w-14 h-14 rounded-lg object-cover border border-atelier-300 shadow-2xs shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="text-[11px] font-semibold text-atelier-700 block">Foto salva no site</span>
                                <span className="text-[10px] text-atelier-400 block truncate">{editingAddon.imageUrl}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setEditAddonRemoveImage(true)}
                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Apagar Foto</span>
                              </button>
                            </div>
                          )}

                          {/* Se marcou para remover a foto atual */}
                          {editAddonRemoveImage && !editAddonImagePreview && (
                            <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
                              <span className="text-[11px] text-amber-800 font-medium">Foto marcada para ser apagada.</span>
                              <button
                                type="button"
                                onClick={() => setEditAddonRemoveImage(false)}
                                className="text-[11px] text-brand hover:underline font-semibold cursor-pointer"
                              >
                                Desfazer
                              </button>
                            </div>
                          )}

                          {/* Preview da nova foto carregada */}
                          {editAddonImagePreview && (
                            <div className="flex items-center gap-3 p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                              <img
                                src={editAddonImagePreview}
                                alt="Nova foto"
                                className="w-14 h-14 rounded-lg object-cover border border-emerald-300 shadow-2xs shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="text-[11px] font-bold text-emerald-800 block">Nova foto pronta para salvar</span>
                                <span className="text-[10px] text-emerald-600 block">Substituirá a imagem anterior</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditAddonImageFile(null);
                                  setEditAddonImagePreview(null);
                                }}
                                className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          )}

                          {/* Botão de upload de nova foto */}
                          <label className="px-3.5 py-2 rounded-xl bg-white border border-atelier-300 hover:bg-atelier-100 text-xs text-atelier-700 font-semibold inline-flex items-center gap-2 cursor-pointer shadow-xs">
                            <Upload className="w-3.5 h-3.5 text-brand" />
                            <span>{editingAddon.imageUrl && !editAddonRemoveImage ? 'Trocar Foto do Computador' : 'Carregar Foto do Computador'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  const file = e.target.files[0];
                                  setEditAddonImageFile(file);
                                  setEditAddonRemoveImage(false);
                                  const reader = new FileReader();
                                  reader.onload = (ev) => setEditAddonImagePreview(ev.target.result);
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-atelier-200">
                          <button
                            type="button"
                            onClick={() => setEditingAddon(null)}
                            className="px-4 py-2 rounded-xl text-xs font-semibold text-atelier-600 hover:bg-atelier-100 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={submittingEditAddon}
                            className="px-5 py-2 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{submittingEditAddon ? 'A guardar...' : 'Salvar Alterações'}</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* Tab 6: Contacts & Direct Email Marketing */}
            {activeTab === 'contacts' && (
              <div className="p-3 sm:p-6 overflow-y-auto space-y-5 flex-1">
                {/* Summary & Apps Script Quota Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-atelier-50 border border-atelier-200">
                    <span className="text-[11px] font-bold text-atelier-500 uppercase block">Total de Clientes</span>
                    <span className="text-xl font-extrabold text-brand-dark">{contacts.length}</span>
                    <span className="text-[11px] text-atelier-500 block">Com e-mail e telemóvel associado</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                    <span className="text-[11px] font-bold text-emerald-700 uppercase block">Autorizados (RGPD)</span>
                    <span className="text-xl font-extrabold text-emerald-900">{subscribedContactsCount}</span>
                    <span className="text-[11px] text-emerald-700 block">Recebem promoções & novidades</span>
                  </div>

                  <div className={`p-3.5 rounded-2xl border ${emailQuota.enabled ? 'bg-blue-50/70 border-blue-200' : 'bg-amber-50/80 border-amber-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold uppercase ${emailQuota.enabled ? 'text-blue-700' : 'text-amber-800'}`}>
                        Envio Direto Google
                      </span>
                      <button
                        type="button"
                        onClick={() => fetchContacts()}
                        className="text-[11px] font-bold underline cursor-pointer text-brand-dark"
                      >
                        Atualizar
                      </button>
                    </div>
                    {emailQuota.enabled ? (
                      <>
                        <span className="text-xl font-extrabold text-blue-950 block">
                          {emailQuota.remainingDailyQuota ?? '--'} / dia
                        </span>
                        <span className="text-[11px] text-blue-700 block">Cota restante hoje no Apps Script</span>
                      </>
                    ) : (
                      <p className="text-[11px] text-amber-900 mt-1 leading-snug">
                        Atualize o <code>scripts/google-apps-script.gs</code> no seu Google Apps Script e autorize o envio de e-mails para ativar.
                      </p>
                    )}
                  </div>
                </div>

                {/* Direct Email Composer */}
                <form
                  onSubmit={handleSendAdminEmail}
                  className="bg-white rounded-2xl border border-atelier-200 shadow-xs p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-atelier-100 pb-3">
                    <div>
                      <h4 className="font-serif font-bold text-base text-brand-dark flex items-center gap-2">
                        <Send className="w-4 h-4 text-brand" />
                        <span>Enviar E-mail Direto pela Área Admin</span>
                      </h4>
                      <p className="text-[11px] text-atelier-500">
                        Dispara diretamente pelo seu Gmail/Apps Script sem precisar sair do painel.
                      </p>
                    </div>

                    {/* Mode Toggle: Particular vs Todos */}
                    <div className="inline-flex rounded-xl bg-atelier-100 p-1 text-xs font-bold shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('single');
                          setEmailSendResult(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                          emailMode === 'single' ? 'bg-brand text-white shadow-2xs' : 'text-atelier-700 hover:text-brand-dark'
                        }`}
                      >
                        Particular (1 Cliente)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEmailMode('all');
                          setEmailSendResult(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                          emailMode === 'all' ? 'bg-brand text-white shadow-2xs' : 'text-atelier-700 hover:text-brand-dark'
                        }`}
                      >
                        Todos Autorizados ({subscribedContactsCount})
                      </button>
                    </div>
                  </div>

                  {/* Quick Templates */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-semibold text-atelier-600">Modelos rápidos:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('single');
                        setEmailSubject(`Código de Rastreio da sua Encomenda ${emailOrderCode || ''} - KM Personalizados`.trim());
                        setEmailMessage(
                          `Olá {nome}!\n\nA sua encomenda {codigo} foi enviada!\nCódigo de rastreio: {rastreio}\n\nObrigado pela confiança na KM Personalizados!`
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-atelier-100 hover:bg-atelier-200 text-brand-dark font-semibold cursor-pointer"
                    >
                      + Enviar Rastreio CTT
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('all');
                        setEmailSubject('Novidade & Promoção Especial - KM Personalizados');
                        setEmailMessage(
                          `Olá {nome}!\n\nTemos novidades especiais no nosso ateliê de bótons ímãs personalizados!\nAproveite esta semana condições especiais nos nossos kits em https://kmpersonalisados.art.\n\nEsperamos a sua visita!`
                        );
                      }}
                      className="px-2.5 py-1 rounded-lg bg-atelier-100 hover:bg-atelier-200 text-brand-dark font-semibold cursor-pointer"
                    >
                      + Promoção / Novidade (Todos)
                    </button>
                  </div>

                  {emailMode === 'single' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="lg:col-span-2">
                        <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                          Escolher Cliente (E-mail + Telemóvel associado)
                        </label>
                        <select
                          value={emailRecipient}
                          onChange={(e) => {
                            const selected = contacts.find((c) => c.email === e.target.value);
                            setEmailRecipient(e.target.value);
                            if (selected) {
                              setEmailRecipientName(selected.name || '');
                              if (selected.lastOrderCode) setEmailOrderCode(selected.lastOrderCode);
                            }
                          }}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white focus:outline-none focus:border-brand"
                        >
                          <option value="">-- Selecione na lista ou digite abaixo --</option>
                          {contacts.map((c) => (
                            <option key={c.id || c.email} value={c.email}>
                              {c.name} • {c.email} {c.phone ? `(${c.phone})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                          E-mail de Destino *
                        </label>
                        <input
                          type="email"
                          required={emailMode === 'single'}
                          placeholder="cliente@email.com"
                          value={emailRecipient}
                          onChange={(e) => setEmailRecipient(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                          Código Rastreio / Encomenda (opcional)
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            placeholder="#BOT-1234"
                            value={emailOrderCode}
                            onChange={(e) => setEmailOrderCode(e.target.value.toUpperCase())}
                            className="w-1/2 px-2.5 py-2 text-xs font-mono rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                          />
                          <input
                            type="text"
                            placeholder="Rastreio"
                            value={emailTrackingCode}
                            onChange={(e) => setEmailTrackingCode(e.target.value.toUpperCase())}
                            className="w-1/2 px-2.5 py-2 text-xs font-mono rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      Será enviado apenas para os <strong>{subscribedContactsCount}</strong> cliente(s) que marcaram a opção de receber promoções/novidades (RGPD), incluindo link automático de cancelamento com 1 clique no rodapé.
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                        Assunto do E-mail *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Novidades da semana ou Código de Rastreio..."
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold text-atelier-700">
                          Mensagem *
                        </label>
                        <span className="text-[10px] text-atelier-500">
                          Atalhos automáticos: <code>{'{nome}'}</code>, <code>{'{codigo}'}</code>, <code>{'{rastreio}'}</code>
                        </span>
                      </div>
                      <textarea
                        rows={5}
                        required
                        placeholder="Escreva a sua mensagem aqui..."
                        value={emailMessage}
                        onChange={(e) => setEmailMessage(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>

                  {emailSendResult && (
                    <div
                      className={`p-3 rounded-xl text-xs border ${
                        emailSendResult.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      <p className="font-semibold">{emailSendResult.text}</p>
                      {emailSendResult.needsScriptUpdate && (
                        <p className="mt-1 text-[11px]">
                          Passo único no Google: abra a planilha ➔ Extensões ➔ Apps Script ➔ cole o ficheiro atualizado <code>scripts/google-apps-script.gs</code> ➔ Implantar ➔ Nova implantação (autorize a permissão de envio de e-mails quando o Google pedir).
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={sendingEmail}
                      className="px-5 py-2.5 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {sendingEmail
                          ? 'A enviar...'
                          : emailMode === 'all'
                          ? `Enviar para Todos (${subscribedContactsCount})`
                          : 'Enviar E-mail Particular'}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Contacts Database Table / Cards */}
                <div className="bg-white rounded-2xl border border-atelier-200 shadow-xs p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <h4 className="font-serif font-bold text-sm sm:text-base text-brand-dark flex items-center gap-2">
                      <Users className="w-4 h-4 text-brand" />
                      <span>Lista de Clientes (E-mail & Telemóvel Associado)</span>
                    </h4>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingContact(!isAddingContact)}
                        className="px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAddingContact ? 'Fechar' : '+ Novo Contacto'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportContactsCsv}
                        disabled={contacts.length === 0}
                        className="px-3 py-1.5 rounded-xl bg-atelier-100 hover:bg-atelier-200 disabled:opacity-50 text-atelier-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Exportar CSV</span>
                      </button>
                    </div>
                  </div>

                  {isAddingContact && (
                    <form
                      onSubmit={handleAddManualContact}
                      className="p-3.5 rounded-xl bg-atelier-50 border border-atelier-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs"
                    >
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Nome</label>
                        <input
                          type="text"
                          placeholder="Maria Silva"
                          value={newContactName}
                          onChange={(e) => setNewContactName(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-atelier-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">E-mail *</label>
                        <input
                          type="email"
                          required
                          placeholder="maria@email.com"
                          value={newContactEmail}
                          onChange={(e) => setNewContactEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-atelier-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Telemóvel / WhatsApp</label>
                        <input
                          type="tel"
                          placeholder="+351 912 345 678"
                          value={newContactPhone}
                          onChange={(e) => setNewContactPhone(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-atelier-300 bg-white"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={newContactConsent}
                            onChange={(e) => setNewContactConsent(e.target.checked)}
                            className="accent-brand"
                          />
                          <span>Promoções</span>
                        </label>
                        <button
                          type="submit"
                          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Search & RGPD Filter */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-atelier-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Procurar por nome, e-mail, telemóvel ou código #BOT..."
                        value={contactSearch}
                        onChange={(e) => setContactSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                      />
                    </div>
                    <select
                      value={contactFilter}
                      onChange={(e) => setContactFilter(e.target.value)}
                      className="px-3 py-2 text-xs rounded-xl border border-atelier-300 bg-white font-semibold"
                    >
                      <option value="all">Todos ({contacts.length})</option>
                      <option value="subscribed">Autorizados Promoções ({subscribedContactsCount})</option>
                      <option value="order_only">Somente Encomenda</option>
                      <option value="unsubscribed">Descadastrados</option>
                    </select>
                  </div>

                  {loadingContacts ? (
                    <p className="text-center py-6 text-xs text-atelier-500">A carregar contactos...</p>
                  ) : filteredContacts.length === 0 ? (
                    <p className="text-center py-8 text-xs text-atelier-500">
                      Nenhum contacto registado ainda neste filtro.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredContacts.map((c) => {
                        const isSubscribed = c.marketingConsent === true && !c.unsubscribed;
                        const waUrl = buildWhatsAppTrackingUrl(c.phone, c.name, c.lastOrderCode, '');
                        return (
                          <div
                            key={c.id || c.email}
                            className="p-3 rounded-xl border border-atelier-200 bg-atelier-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-brand-dark">{c.name || 'Cliente'}</span>
                                {c.lastOrderCode && (
                                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-atelier-200/80 text-brand-dark font-bold">
                                    {c.lastOrderCode}
                                  </span>
                                )}
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                    c.unsubscribed
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : isSubscribed
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-atelier-100 text-atelier-600 border border-atelier-200'
                                  }`}
                                >
                                  {c.unsubscribed ? 'Descadastrado' : isSubscribed ? 'Aceita Promoções' : 'Só Encomenda'}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-atelier-600">
                                <span className="flex items-center gap-1">
                                  <Mail className="w-3 h-3 text-brand" />
                                  {c.email}
                                </span>
                                {c.phone && (
                                  <span className="flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-emerald-600" />
                                    {c.phone}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenEmailForCustomer({
                                    email: c.email,
                                    name: c.name,
                                    orderCode: c.lastOrderCode || ''
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="w-3 h-3" />
                                <span>E-mail Particular</span>
                              </button>

                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-semibold text-[11px] flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>WhatsApp</span>
                                </a>
                              )}

                              <button
                                type="button"
                                onClick={() => handleToggleContactConsent(c)}
                                className="px-2 py-1.5 rounded-lg bg-white border border-atelier-300 hover:bg-atelier-100 text-[11px] text-atelier-700 cursor-pointer"
                                title="Alternar autorização de promoções"
                              >
                                {isSubscribed ? 'Pausar Promo' : 'Autorizar Promo'}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteContact(c)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Remover contacto"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Sent Email Logs */}
                {emailLogs.length > 0 && (
                  <div className="bg-white rounded-2xl border border-atelier-200 p-4 space-y-2">
                    <h5 className="text-xs font-bold text-brand-dark uppercase tracking-wider">
                      Últimos E-mails Enviados pelo Painel
                    </h5>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto text-[11px]">
                      {emailLogs.slice(0, 15).map((log) => (
                        <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-atelier-50 border border-atelier-100">
                          <div>
                            <span className="font-bold text-brand-dark">{log.subject}</span>
                            <span className="text-atelier-500 ml-2">({log.toPreview})</span>
                            {log.error && <span className="text-rose-600 ml-2">• {log.error}</span>}
                          </div>
                          <span className="text-atelier-400">
                            {log.recipientsCount} enviado(s) • {new Date(log.sentAt).toLocaleString('pt-PT')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </div>

      {/* A4 Print Modal Triggered from Order Row */}
      {selectedOrderForPrint && (
        <A4PrintModal
          isOpen={true}
          onClose={() => setSelectedOrderForPrint(null)}
          order={selectedOrderForPrint}
        />
      )}
    </div>
  );
}
