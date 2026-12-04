import React, { useEffect, useState } from 'react';
import {
  Search,
  Eye,
  X,
  Package,
  Calendar,
  User,
  CreditCard,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import axiosClient from '../../../store/axiosClient';
import useLanguageStore from '../../../store/useLanguageStore';

// --- TIỆN ÍCH FORMAT ---
const formatCurrency = (val) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    val,
  );
const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const STATUS_COLORS = {
  PENDING: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50',
  COMPLETED: 'bg-green-500/20 text-green-500 border-green-500/50',
  SUCCESS: 'bg-green-500/20 text-green-500 border-green-500/50', // Thêm SUCCESS
  CANCELED: 'bg-red-500/20 text-red-500 border-red-500/50',
  CANCELLED: 'bg-red-500/20 text-red-500 border-red-500/50', // Thêm CANCELLED
  REFUNDED: 'bg-purple-500/20 text-purple-500 border-purple-500/50',
};

const OrderListPage = () => {
  const { t } = useLanguageStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPage: 1,
    total: 0,
  });

  // State cho Modal chi tiết
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // --- FETCH DATA ---
  const fetchOrders = async (page = 1) => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/admin/orders', {
        params: { page, limit: 10, search: searchTerm },
      });
      if (res && Array.isArray(res.data)) {
        setOrders(res.data);
        if (res.meta)
          setPagination({
            page: Number(res.meta.page),
            totalPage: Number(res.meta.totalPage),
            total: Number(res.meta.total),
            limit: Number(res.meta.limit),
          });
      }
    } catch (error) {
      console.error('Lỗi tải đơn hàng:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(1);
  }, []);

  // --- XEM CHI TIẾT ---
  const handleViewDetail = async (id) => {
    try {
      const res = await axiosClient.get(`/admin/orders/${id}`);
      setSelectedOrder(res);
    } catch {
      alert(t('adminOrderLoadError', 'Không thể tải chi tiết đơn hàng'));
    }
  };

  // --- CẬP NHẬT TRẠNG THÁI (Đã sửa logic gọi API riêng) ---
  const handleUpdateStatus = async (newStatus) => {
    if (!selectedOrder) return;
    
    const actionName = newStatus === 'COMPLETED'
      ? t('adminApproveOrderAction', 'DUYỆT ĐƠN')
      : t('adminCancelOrderAction', 'HỦY ĐƠN');
    if (!window.confirm(`${t('adminOrderActionConfirm', 'Bạn có chắc muốn')} ${actionName} #${selectedOrder.code}?`))
      return;

    try {
      setIsUpdating(true);
      
      // Gọi API riêng biệt
      if (newStatus === 'COMPLETED') {
          await axiosClient.patch(`/admin/orders/${selectedOrder.id}/approve`);
      } else if (newStatus === 'CANCELED') {
          await axiosClient.patch(`/admin/orders/${selectedOrder.id}/cancel`);
      }

      // Cập nhật UI tạm thời
      const displayStatus = newStatus === 'COMPLETED' ? 'COMPLETED' : 'CANCELED';
      setSelectedOrder((prev) => ({ ...prev, status: displayStatus }));
      fetchOrders(pagination.page); 
      alert(`${actionName} thành công!`);
    } catch (error) {
      const msg = error.response?.data?.message || 'Lỗi cập nhật';
      alert(`Thất bại: ${msg}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPage) {
      fetchOrders(newPage);
    }
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      {/* Header & Search */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <CreditCard className="text-vtv-green" /> {t('adminOrdersTitle', 'Quản lý Đơn hàng')}
        </h1>
      </div>

      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
          <input
            type="text"
            placeholder={t('adminOrderSearchPlaceholder', 'Tìm theo mã đơn hoặc email khách...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchOrders(1)}
            className="w-full bg-slate-950 border border-slate-700 text-gray-300 text-sm rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:border-vtv-green"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-950 text-gray-400 text-sm border-b border-slate-800">
              <th className="p-4">{t('adminOrderCodeCol', 'Mã đơn')}</th>
              <th className="p-4">{t('customers', 'Khách hàng')}</th>
              <th className="p-4">{t('adminTotalAmountCol', 'Tổng tiền')}</th>
              <th className="p-4">{t('adminCreatedAtCol', 'Ngày tạo')}</th>
              <th className="p-4 text-center">{t('adminStatusCol', 'Trạng thái')}</th>
              <th className="p-4 text-right">{t('adminActionCol', 'Hành động')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan="6" className="p-8 text-center text-gray-500">
                  {t('adminLoading', 'Đang tải...')}
                </td>
              </tr>
            ) : orders.length > 0 ? (
              orders.map((order) => {
                const statusKey = order.status?.toUpperCase();
                return (
                <tr key={order.id} className="hover:bg-slate-800/50 transition">
                  <td className="p-4 font-mono font-bold text-white">
                    {order.code}
                  </td>
                  <td className="p-4 text-sm text-gray-300">
                    <div className="font-bold text-white">
                      {order.user?.fullName || 'Guest'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {order.user?.email}
                    </div>
                  </td>
                  <td className="p-4 font-bold text-vtv-green">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="p-4 text-xs text-gray-400">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="p-4 text-center">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-bold border ${STATUS_COLORS[statusKey] || 'text-gray-500'}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => handleViewDetail(order.id)}
                      className="p-2 bg-slate-800 hover:bg-blue-500/20 text-blue-400 rounded-lg transition"
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              )})
            ) : (
              <tr>
                <td colSpan="6" className="p-8 text-center text-gray-500">
                  {t('adminNoOrdersYet', 'Không có đơn hàng nào.')}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Thanh Phân Trang */}
        {pagination.totalPage > 1 && (
            <div className="p-4 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-900">
            <span className="text-sm text-gray-400">
                {t('adminPageLabel', 'Trang')} <span className="text-white font-bold">{pagination.page}</span> / {pagination.totalPage}
            </span>
            <div className="flex items-center gap-2">
                <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1 || loading} className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-gray-300 hover:bg-slate-700 hover:text-white disabled:opacity-50 transition"><ChevronLeft size={20} /></button>
                
                <div className="flex gap-1">
                {Array.from({ length: pagination.totalPage }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === pagination.totalPage || Math.abs(p - pagination.page) <= 2)
                    .map((pageNum, index, array) => {
                        const isGap = index > 0 && pageNum - array[index - 1] > 1;
                        return (
                            <React.Fragment key={pageNum}>
                            {isGap && <span className="px-2 text-gray-600">...</span>}
                            <button 
                                onClick={() => handlePageChange(pageNum)} 
                                className={`w-9 h-9 rounded-lg text-sm font-bold transition ${pagination.page === pageNum ? 'bg-vtv-green text-black shadow-lg shadow-green-500/20' : 'bg-slate-800 text-gray-400 hover:bg-slate-700 hover:text-white border border-slate-700'}`}
                            >
                                {pageNum}
                            </button>
                            </React.Fragment>
                        );
                    })}
                </div>

                <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === pagination.totalPage || loading} className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-gray-300 hover:bg-slate-700 hover:text-white disabled:opacity-50 transition"><ChevronRight size={20} /></button>
            </div>
            </div>
        )}
      </div>

      {/* --- MODAL CHI TIẾT --- */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
              <h3 className="text-xl font-bold text-white">
                {t('adminOrderDetailTitle', 'Chi tiết đơn')} {selectedOrder.code}
              </h3>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Info Khách */}
              <div className="grid grid-cols-2 gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-800">
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold">
                    {t('customers', 'Khách hàng')}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-white">
                    <User size={16} /> {selectedOrder.user?.fullName}
                  </div>
                  <div className="text-xs text-gray-400 mt-1 ml-6">
                    {selectedOrder.user?.email}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 uppercase font-bold">
                    {t('adminOrderDateLabel', 'Ngày đặt')}
                  </p>
                  <p className="text-white mt-1 text-sm">
                    {formatDate(selectedOrder.createdAt)}
                  </p>
                  <div className="mt-2">
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold border ${STATUS_COLORS[selectedOrder.status?.toUpperCase()]}`}
                    >
                      {selectedOrder.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Danh sách sản phẩm */}
              <div>
                <h4 className="text-sm font-bold text-gray-400 uppercase mb-3">
                  Sản phẩm đã mua
                </h4>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-950 p-3 rounded-lg border border-slate-800 flex gap-3"
                    >
                      <div className="w-12 h-12 bg-slate-800 rounded flex items-center justify-center shrink-0">
                        {item.variant?.product?.thumbnail ? (
                          <img
                            src={item.variant.product.thumbnail}
                            className="w-full h-full object-cover rounded"
                          />
                        ) : (
                          <Package size={20} className="text-gray-500" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="text-white font-bold text-sm">
                          {item.variant?.product?.name}
                        </div>
                        <div className="text-gray-400 text-xs">
                          {item.variant?.name} x {item.quantity}
                        </div>
                        <div className="text-vtv-green font-mono text-sm mt-1">
                          {formatCurrency(item.price)}
                        </div>
                      </div>
                      
                      {/* --- LOGIC HIỂN THỊ TRẠNG THÁI KEY MỚI (MÀU XANH/ĐỎ/VÀNG) --- */}
                      <div className="text-right flex items-center">
                        {selectedOrder.status === 'COMPLETED' || selectedOrder.status === 'SUCCESS' ? (
                          // 1. Đã xong -> MÀU XANH
                          <span className="text-xs bg-green-500/20 text-green-500 px-2 py-1 rounded border border-green-500/50 font-bold">
                            Đã gửi {item.stockItems?.length || 0} Key
                          </span>
                        ) : selectedOrder.status === 'CANCELED' || selectedOrder.status === 'CANCELLED' ? (
                          // 2. Đã hủy -> MÀU ĐỎ
                          <span className="text-xs bg-red-500/20 text-red-500 px-2 py-1 rounded border border-red-500/50 font-bold">
                            Đã hủy & Hoàn kho
                          </span>
                        ) : (
                          // 3. Còn lại -> MÀU VÀNG
                          <span className="text-xs bg-yellow-500/10 text-yellow-500 px-2 py-1 rounded border border-yellow-500/20">
                            Đang giữ {item.stockItems?.length || 0} Key
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tổng tiền */}
              <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                <span className="text-gray-400 font-bold">{t('totalPayment', 'Tổng thanh toán')}</span>
                <span className="text-2xl font-bold text-vtv-green">
                  {formatCurrency(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {/* Footer Action */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-3">
              {selectedOrder.status === 'PENDING' && (
                <>
                  <button
                    onClick={() => handleUpdateStatus('CANCELED')}
                    disabled={isUpdating}
                    className="px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg font-bold transition border border-red-500/20"
                  >
                    {t('adminCancelOrderBtn', 'Hủy đơn')}
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('COMPLETED')}
                    disabled={isUpdating}
                    className="px-4 py-2 bg-green-500 text-black hover:bg-green-400 rounded-lg font-bold transition shadow-lg shadow-green-500/20"
                  >
                    {t('adminApproveOrderBtn', 'Xác nhận Hoàn thành')}
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700"
              >
                {t('adminCloseBtn', 'Đóng')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderListPage;