export type EntryKind = "EXPENSE" | "INVESTMENT" | "INCOME";

export interface Category {
  id: string;
  kind: EntryKind;
  name: string;
  isActive: boolean;
  isSystem: boolean;
  sortOrder: number;
}

export interface DeathReason {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PaymentMethod {
  value: "CASH" | "BANK" | "WALLET" | "OTHER";
  label: string;
}

export interface SettingsLists {
  categories: Category[];
  deathReasons: DeathReason[];
  paymentMethods: PaymentMethod[];
}
