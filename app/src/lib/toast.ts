/**
 * Thông báo ngắn (toast) — vd "Đăng nhập thành công!".
 * App (App.tsx) lắng nghe sự kiện 'ebv-toast' và hiện thông báo nổi ở cuối
 * màn hình (trên thanh gọi nổi) rồi tự tắt. Nhiều toast xếp chồng nhau.
 * Cùng mẫu camping-shop (lib/toast.ts), style theo demo v22 (#435/#070):
 * toastIn .4s, toastOut .3s, tự tắt 3200ms (5000ms nếu có action).
 * Dùng sự kiện window thay vì context để page/component không cần biết
 * App render toast thế nào.
 */
export interface ToastAction {
  label: string
  onAction: () => void
}

export interface ToastDetail {
  message: string
  action?: ToastAction
}

export function showToast(message: string, action?: ToastAction): void {
  if (typeof window === 'undefined') return
  const detail: ToastDetail = action ? { message, action } : { message }
  window.dispatchEvent(new CustomEvent<ToastDetail>('ebv-toast', { detail }))
}
