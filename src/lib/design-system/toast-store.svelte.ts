export type ToastKind = 'success' | 'error';
export type ToastItem = { id: number; message: string; kind: ToastKind };

const TOAST_MS = 3000;
let nextId = 1;

export const toasts = $state<ToastItem[]>([]);

export function dismissToast(id: number): void {
	const index = toasts.findIndex((item) => item.id === id);
	if (index !== -1) toasts.splice(index, 1);
}

export function showToast(message: string, kind: ToastKind = 'success'): void {
	const id = nextId++;
	toasts.push({ id, message, kind });
	setTimeout(() => dismissToast(id), TOAST_MS);
}
