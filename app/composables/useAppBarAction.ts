import { shallowRef, type InjectionKey } from 'vue';

export type AppBarIcon = 'plus' | 'document' | 'edit';

/** Icon paths (24x24, stroke) shared by <AppBarAction> and the layouts' app bar. */
export const APP_BAR_ICONS: Record<AppBarIcon, string> = {
  plus: 'M12 5v14m7-7H5',
  document: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  edit: 'M16.86 4.49l1.69-1.69a1.88 1.88 0 112.65 2.65L10.58 16.07a4.5 4.5 0 01-1.9 1.13L6 18l.8-2.68a4.5 4.5 0 011.13-1.9l8.93-8.93zm0 0L19.5 7.13M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10',
};

/** A page's main action (e.g. "+ Request leave"), shown as an icon on the right of the phone app bar. */
export interface AppBarActionDef {
  label: string;
  icon?: AppBarIcon;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * Provided by layouts that have a phone app bar (parent, teacher). A page's <AppBarAction>
 * registers itself here; layouts without it (admin) keep the action as a normal button.
 */
export const APP_BAR_ACTION: InjectionKey<ReturnType<typeof createAppBarActionSlot>> = Symbol('appBarAction');

export function createAppBarActionSlot() {
  return shallowRef<AppBarActionDef | null>(null);
}
