/**
 * Thông báo ngắn (toast) — vd "Đăng nhập thành công!".
 * App (App.tsx) lắng nghe sự kiện 'ebv-toast' và hiện thông báo nổi
 * phía trên trang trong ~5 giây rồi tự tắt. Dùng sự kiện window thay vì
 * context để page/component không cần biết App render toast thế nào.
 * Cùng mẫu camping-shop (lib/toast.ts).
 */
export function showToast(message: string): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('ebv-toast', { detail: message }))
}
