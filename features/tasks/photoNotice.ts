/**
 * "Some photos of this task didn't upload": kept per task on this device until the owner adds the
 * photos again or hides the notice, so it survives the redirect to the task page and a new login.
 * Storage errors (private mode, quota) only mean no notice; they never break the page.
 */

const key = (taskId: number) => `sarkor:task-photos-missing:${taskId}`;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const local = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function rememberMissingPhotos(taskId: number, count: number, store: Store | null = local()) {
  try {
    if (count > 0) store?.setItem(key(taskId), String(count));
    else store?.removeItem(key(taskId));
  } catch {
    // No notice is better than a broken page.
  }
}

export function missingPhotos(taskId: number, store: Store | null = local()): number {
  try {
    const n = Number(store?.getItem(key(taskId)));
    return Number.isInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
